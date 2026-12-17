import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import Fastify from 'fastify'
import {registerAnime} from '../src/web/animeRoutes.js'
import {registerDrama} from '../src/web/dramaRoutes.js'
import {createShop} from '../src/core/shop.js'

test('SeaDrama shares only guest links in groups',async()=>{
  const shop=createShop({getPublicUrl:()=> 'https://example.org',issueDrama:async()=> 'private'})
  for(const remoteJid of ['1@g.us','2@s.whatsapp.net']){
    let btn
    await shop.openAnime({sendMessage:async(_,body)=>{btn=body.nativeFlow[0]}},{key:{remoteJid}},()=>true,true)
    assert.equal(btn.text,'Buka SeaDrama')
    assert.equal(btn.url,'https://example.org/drama'+(remoteJid.endsWith('@g.us')?'':'#login=private'))
  }
})

test('Drama catalog, detail and player stop at locked episodes',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  registerAnime(app)
  let streams=0
  const book={id:'123',title:'Kisah Baru',episodes:3}
  registerDrama(app,async url=>{
    assert.equal(url.searchParams.get('locale'),'in')
    if(url.pathname.endsWith('/home'))return Response.json({success:true,featured:[book],sections:[{items:[book]}]})
    if(url.pathname.endsWith('/stream')){
      streams++
      return Response.json({success:true,bookId:'123',chapterId:url.searchParams.get('chapter'),video_url:'https://cdn.dramaboxdb.com/v.mp4'})
    }
    return Response.json({success:true,book,episodes:[0,1,2].map(index=>({id:String(index+4),index,unlock:index<2,price:0}))})
  },'')
  assert.match((await app.inject('/drama')).body,/data-app="drama"/)
  assert.doesNotMatch((await app.inject('/anime')).body,/SeaDrama/)
  const get=path=>app.inject('/drama/api?path=episode/123-'+path)
  assert.equal((await get(6)).statusCode,403)
  assert.equal(streams,0)
  assert.equal((await get(4)).json().data.next_episode,'123-5')
  assert.equal((await get(5)).json().data.next_episode,null)
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8')
  const ui=vm.runInNewContext(code.split("$('form button').innerHTML")[0]+code.slice(code.indexOf("function partyBox"),code.indexOf("function drawParty"))+
    '\nlibrary.progress=[];controller=new AbortController();({home,detail,watch})',{
    URL,URLSearchParams,AbortController,location:{hostname:'example.org'},
    document:{documentElement:{dataset:{app:'drama'}},querySelector:()=>({addEventListener(){}})},
    fetch:async path=>{const res=await app.inject(path);return {ok:res.statusCode===200,json:async()=>res.json()}},
    party:null,episode:null,auth:'',localStorage:{setItem(){}}
  })
  assert.match(await ui.home(),/Kisah Baru/)
  assert.match(await ui.detail('123'),/1 terkunci/)
  assert.match(await ui.watch('123-5'),/id="screen"/)
  assert.equal(streams,3)
})

test('Melolo isolates numeric bookmarks, preserves long IDs and restricts playback',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  const id='7715313434430016565'
  const calls=[]
  registerDrama(app,async(url,opts)=>{
    calls.push(url.href)
    if(url.hostname!=='apishort.com'){
      assert.equal(opts.headers['X-API-Key'],undefined)
      return Response.json({success:true,book:{id:'123',title:'Arsip'},episodes:[]})
    }
    assert.equal(opts.headers['X-API-Key'],'test-only')
    assert.equal(opts.redirect,'error')
    const book={id,name:'Cinta',episodes:4}
    if(url.pathname.endsWith('/home')||url.pathname.endsWith('/search'))return Response.json({code:0,data:[book]})
    if(url.pathname.endsWith('/detail/'+id))return Response.json({code:0,...book,videos:[1,2,3,4].map(episode=>({episode}))})
    assert.equal(url.searchParams.get('id'),id)
    const ep=Number(url.searchParams.get('ep'))
    return Response.json({code:200,episodeNumber:ep,locked:ep===3,qualityList:[
      {url:'https://example.org/video.mp4'},
      {url:'https://v19-ml.melolostatic.com/file.mp4',label:'720p',kid:'ab'.repeat(16),key:'cd'.repeat(16)}
    ]})
  },'test-only')
  const get=p=>app.inject('/drama/api?path='+p)
  assert.equal((await get('home')).json().data.featured[0].slug,'ml-'+id)
  assert.equal((await get('search&q=cinta')).json().data[0].title,'Cinta')
  assert.equal((await get('detail/123')).json().data.title,'Arsip')
  assert.equal((await get('detail/ml-'+id)).json().data.episodes.length,4)
  const watch='episode/ml-'+id+'-'
  const ep=await get(watch+'2')
  assert.ok(!ep.body.includes('test-only'))
  const {sources,next_episode}=ep.json().data
  assert.equal(sources.length,1)
  assert.equal(sources[0].quality,'720p')
  assert.match(sources[0].url,/^\/drama\/media\/[a-f0-9]{40}$/)
  assert.ok(!ep.body.includes('melolostatic')&&!ep.body.includes('cd'.repeat(16)))
  assert.equal((await app.inject({url:sources[0].url,headers:{'sec-fetch-site':'cross-site'}})).statusCode,403)
  assert.equal(next_episode,'ml-'+id+'-3')
  assert.equal((await get(watch+'3')).statusCode,403)
  assert.equal((await get(watch+'4')).json().data.next_episode,null)
  assert.equal((await get(watch+'5')).statusCode,404)
  assert.equal(calls.filter(x=>x.includes('/detail/'+id)).length,1)
})

test('Melolo temporary player accepts seeks and rejects unknown media',async t=>{
  const {registerMeloloMedia}=await import('../src/web/meloloMedia.js')
  const {execFileSync}=await import('node:child_process')
  const {default:ffmpeg}=await import('@ffmpeg-installer/ffmpeg')
  const sample=execFileSync(ffmpeg.path,['-loglevel','error','-f','lavfi','-i','color=red:s=96x96:d=1',
    '-c:v','mpeg4','-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1'],{windowsHide:true})
  const app=Fastify()
  t.after(()=>app.close())
  let requests=0
  const issue=registerMeloloMedia(app,async()=>{requests++;return new Response(sample)})
  assert.equal((await app.inject('/drama/media/unknown')).statusCode,404)
  const url=issue({url:'https://v19-ml.melolostatic.com/test.mp4'})
  const seek=range=>app.inject({url,headers:{range}})
  const first=await seek('bytes=0-63')
  assert.equal(first.statusCode,206)
  assert.equal(first.rawPayload.length,64)
  assert.equal(first.rawPayload.toString('ascii',4,8),'ftyp')
  assert.equal((await seek('bytes=-32')).rawPayload.length,32)
  assert.equal((await seek('bytes=999999-')).statusCode,416)
  assert.equal(requests,1)
})

test('SeaDrama skips limited keys, respects Retry-After and restores priority',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  const calls=[]
  const start=Date.UTC(2026,11,17,23,58)
  let now=start
  t.mock.method(Date,'now',()=>now)
  registerDrama(app,async(url,opts)=>{
    const key=opts.headers['X-API-Key']
    calls.push(key)
    if(key==='first'&&now===start)return new Response(null,{status:429,headers:{'Retry-After':'60'}})
    if(key==='second')return new Response(null,{status:429})
    return Response.json({code:0,data:[]})
  },[' first ','second','third'])
  const search=q=>app.inject('/drama/api?path=search&q='+q)
  assert.equal((await search('a')).statusCode,200)
  await search('b')
  now+=60000
  await search('c')
  assert.deepEqual(calls,['first','second','third','third','first'])
})

test('SeaDrama caps at three, stops on exhaustion and retries after UTC midnight',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  const calls=[]
  let now=Date.UTC(2026,11,17,23,59,50)
  t.mock.method(Date,'now',()=>now)
  registerDrama(app,async(url,opts)=>{
    calls.push(opts.headers['X-API-Key'])
    return new Response(null,{status:429})
  },['a',' a ',null,'b','c','d'])
  const home=()=>app.inject('/drama/api?path=home')
  const res=await home()
  assert.equal(res.statusCode,429)
  assert.equal(res.headers['retry-after'],'10')
  await home()
  assert.deepEqual(calls,['a','b','c'])
  now+=10000
  await home()
  assert.deepEqual(calls,['a','b','c','a','b','c'])
})

test('SeaDrama keeps the same key on server and connection errors',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  const calls=[]
  registerDrama(app,async(url,opts)=>{
    calls.push(opts.headers['X-API-Key'])
    if(calls.length===1)throw Error('timeout')
    return new Response(null,{status:503})
  },['a','b'])
  for(let i=0;i<2;i++)assert.equal((await app.inject('/drama/api?path=home')).statusCode,502)
  assert.deepEqual(calls,['a','a'])
})
