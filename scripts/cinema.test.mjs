import test from 'node:test'
import assert from 'node:assert/strict'
import Fastify from 'fastify'
import {registerAnime} from '../src/web/animeRoutes.js'
import {registerCinema} from '../src/web/cinemaRoutes.js'
import {createShop} from '../src/core/shop.js'

test('NomiCinema opens public group links and private signed links',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  registerAnime(app)
  const html=await app.inject('/cinema')
  assert.match(html.body,/data-app="cinema"/)
  assert.match(html.body,/NomiCinema/)
  assert.match(html.body,/Cari film atau serial/)
  assert.equal((await app.inject('/cinema/hls.mjs')).statusCode,200)
  const shop=createShop({getPublicUrl:()=> 'https://example.org',issueCinema:async()=> 'private'})
  for(const remoteJid of ['1@g.us','2@s.whatsapp.net']){
    let btn
    await shop.openAnime({sendMessage:async(_,body)=>{btn=body.nativeFlow[0]}},{key:{remoteJid}},()=>true,false,true)
    assert.equal(btn.text,'Buka NomiCinema')
    assert.equal(btn.url,'https://example.org/cinema'+(remoteJid.endsWith('@g.us')?'':'#login=private'))
  }
})

test('Filmbox catalog, episode navigation, subtitles, cache and daily quota',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  const subject={detailPath:'series-test',subjectId:'8677252561323314312',title:'Series',subjectType:2}
  const calls=[]
  await registerCinema(app,{key:'test-only',request:async(url,init)=>{
    assert.equal(init.headers['x-api-key'],'test-only')
    const u=new URL(url),name=u.pathname.split('/').pop()
    calls.push(name)
    let data={items:[subject]}
    if(name==='home'){
      const group={section_id:'123',section_title:'K-Drama',items:[subject]}
      data={hero_banners:[{...subject,cover_url:'https://example.org/banner.webp',rating:'6.8'}],
        content_sections:[group,group,{section_id:'9',section_title:'Promo',items:[{title:'Join'}]}]}
    }
    if(name==='search'){
      assert.equal(init.method,'POST')
      assert.equal(JSON.parse(init.body).keyword,'Series')
      assert.equal(JSON.parse(init.body).subjectType,'2')
    }
    if(name==='details')data={subject,resource:{seasons:[{se:1,maxEp:2},{se:2,maxEp:1}]}}
    if(name==='getplay'){
      assert.equal(u.searchParams.get('subjectId'),subject.subjectId)
      assert.equal(u.searchParams.get('ep'),'2')
      data={streams:[{url:'https://example.org/play.m3u8'}],subtitles:[{lan:'id',url:'https://example.org/id.srt'}]}
    }
    if(u.searchParams.get('page')==='2')return Response.json({},{status:429})
    return Response.json({data})
  }})
  const get=p=>app.inject('/cinema/api?path='+p)
  const [home]=await Promise.all([get('home'),get('all'),get('home')])
  const {featured,sections}=home.json().data
  assert.equal(featured[0].poster,'https://example.org/banner.webp')
  assert.equal(featured[0].rating,6.8)
  assert.equal(sections.length,1)
  assert.equal(sections[0].items.length,1)
  assert.equal((await get('search&q=Series')).json().data[0].slug,'series-test')
  assert.equal((await get('detail/series-test')).json().data.episodes.length,3)
  assert.equal((await get('episode/series-test-s1e5')).statusCode,404)
  const {data}= (await get('episode/series-test-s1e2')).json()
  assert.equal(data.sources[0].type,'hls')
  assert.equal(data.tracks[0].id,true)
  assert.equal(data.prev_episode,'series-test-s1e1')
  assert.equal(data.next_episode,'series-test-s2e1')
  assert.equal((await get('all&page=2')).statusCode,429)
  assert.equal((await get('movie')).statusCode,429)
  assert.equal((await get('home')).statusCode,200)
  assert.deepEqual(calls,['home','trending','search','details','getplay','trending'])
})

test('Cinema movie search, single film playback and missing credentials',async t=>{
  const app=Fastify()
  const empty=Fastify()
  t.after(()=>Promise.all([app.close(),empty.close()]))
  await registerCinema(empty,{key:''})
  assert.equal((await empty.inject('/cinema/api?path=home')).statusCode,503)
  const movie={title:'Test',subjectId:'98',subjectType:1,detailPath:'film-test'}
  await registerCinema(app,{key:'test',request:async(url,init)=>{
    const u=new URL(url)
    if(u.pathname.endsWith('/search')){
      assert.equal(JSON.parse(init.body).subjectType,'1')
      return Response.json({data:{items:[movie]}})
    }
    if(u.pathname.endsWith('/details'))return Response.json({data:{subject:movie}})
    assert.equal(u.searchParams.get('se'),'0')
    assert.equal(u.searchParams.get('ep'),'0')
    return Response.json({data:{streams:[{url:'https://example.org/movie.mp4'}]}})
  }})
  const get=async path=>(await app.inject('/cinema/api?path='+path)).json().data
  const [card]=await get('search-movie&q=Test')
  const detail=await get('detail/'+card.slug)
  const video=await get('episode/'+detail.episodes[0].slug)
  assert.equal(video.sources[0].type,'mp4')
  assert.equal(video.next_episode,undefined)
})

test('Indocast uses its MP4 proxy and Indonesian captions for real Filmbox fields',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  const url='https://example.org/movie.mp4'
  const proxy='https://indocast.site/api/proxy?url=movie'
  const subtitle='https://indocast.site/api/proxy?url=sub'
  await registerCinema(app,{key:'test',request:async (path,options)=>{
    if(path===proxy){
      assert.deepEqual(options.headers,{Range:'bytes=5-1048580'})
      return new Response('mp4',{status:206,headers:{'content-type':'video/mp4','content-range':'bytes 5-7/8'}})
    }
    return Response.json({data:path.includes('/details?')?
    {title:'Serial',subjectType:2,subjectId:'123',seasons_list:[{season:1,total_episodes:2,episodes:[1,3]}]}:
    {format:'MP4',vid_url:url,vid_url_proxy:proxy,quality:720,hls:[{url,url_proxy:proxy,resolutions:'720'}],
      subtitles:[{lang:'ar',url:'https://example.org/ar.srt'},{lang:'in_id',url_proxy:subtitle}]}})
  }})
  const {data}= (await app.inject('/cinema/api?path=episode/test-s1e1')).json()
  const video=data.sources[0]
  assert.match(video.url,/^\/cinema\/media\/[a-f0-9]{40}$/)
  assert.equal(video.backup,proxy)
  assert.equal(data.sources.length,1)
  const response=await app.inject({url:video.url,headers:{range:'bytes=5-'}})
  assert.equal(response.statusCode,206)
  assert.equal(response.body,'mp4')
  assert.equal((await app.inject({url:video.url,headers:{range:'bytes=5-2'}})).statusCode,416)
  assert.equal(data.tracks[0].url,subtitle)
  assert.equal(data.next_episode,'test-s1e3')
})
