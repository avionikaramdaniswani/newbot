import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import Fastify from 'fastify'
import {registerAnime} from '../src/web/animeRoutes.js'
import {registerDrama} from '../src/web/dramaRoutes.js'
import {createShop} from '../src/core/shop.js'

test('MuDrama shares only guest links in groups',async()=>{
  const shop=createShop({getPublicUrl:()=> 'https://example.org',issueDrama:async()=> 'private'})
  for(const remoteJid of ['1@g.us','2@s.whatsapp.net']){
    let btn
    await shop.openAnime({sendMessage:async(_,body)=>{btn=body.nativeFlow[0]}},{key:{remoteJid}},()=>true,'drama')
    assert.equal(btn.text,'Buka MuDrama')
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
    if(url.pathname.endsWith('/home'))return Response.json({code:0,data:[book]})
    if(url.pathname.endsWith('/video')){
      streams++
      return Response.json({code:200,locked:false,episodeNumber:Number(url.searchParams.get('ep')),videoUrl:'https://v1.melolostatic.com/v.mp4'})
    }
    return Response.json({code:0,...book,videos:[1,2,3].map(episode=>({episode,locked:episode===3}))})
  },'test-only')
  assert.match((await app.inject('/drama')).body,/data-app="drama"/)
  for(const [path,name] of [['/anime','Mutionime'],['/drama','MuDrama'],['/cinema','Mutionema']]){
    const html=(await app.inject(path)).body
    assert.ok(html.includes('<title>'+name+'</title>'))
    assert.ok(html.includes('<em>Mu</em>'+name.slice(2)+'</a>'))
    assert.ok(html.includes('Sponsored by NoMercy'))
  }
  assert.match((await app.inject('/anime/mution.svg')).headers['content-type'],/image\/svg\+xml/)
  const get=path=>app.inject('/drama/api?path=episode/ml-123-'+path)
  assert.equal((await get(3)).statusCode,403)
  assert.equal(streams,0)
  assert.equal((await get(1)).json().data.next_episode,'ml-123-2')
  assert.equal((await get(2)).json().data.next_episode,null)
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8')
  const ui=vm.runInNewContext(code.split("$('form button').innerHTML")[0]+code.slice(code.indexOf("function partyBox"),code.indexOf("function drawParty"))+
    '\nlibrary.progress=[];controller=new AbortController();({home,detail,watch,collection,library})',{
    URL,URLSearchParams,AbortController,location:{hostname:'example.org'},
    document:{documentElement:{dataset:{app:'drama'}},querySelector:()=>({addEventListener(){}})},
    fetch:async path=>{const res=await app.inject(path);return {ok:res.statusCode===200,json:async()=>res.json()}},
    party:null,episode:null,auth:'',localStorage:{setItem(){}}
  })
  ui.library.recent=[{slug:'123',title:'Arsip Lama',resume:'123-5'}]
  assert.doesNotMatch(await ui.home(),/Arsip Lama/)
  assert.doesNotMatch(ui.collection(new URLSearchParams('tab=recent')),/Arsip Lama|Hapus riwayat/)
  assert.equal(ui.library.recent.length,1)
  assert.match(await ui.home(),/Kisah Baru/)
  assert.match(await ui.detail('ml-123'),/1 terkunci/)
  assert.match(await ui.watch('ml-123-2'),/id="screen"/)
  assert.match(ui.collection(new URLSearchParams('tab=recent')),/Kisah Baru/)
  assert.doesNotMatch(ui.collection(new URLSearchParams('tab=recent')),/Arsip Lama/)
  assert.equal(streams,2)
})

test('Melolo isolates numeric bookmarks, preserves long IDs and restricts playback',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  const id='7715313434430016565'
  const calls=[]
  registerDrama(app,async(url,opts)=>{
    calls.push(url.href)
    assert.equal(url.hostname,'apishort.com')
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
  assert.equal((await get('detail/123')).statusCode,410)
  assert.equal((await get('episode/123-5')).statusCode,410)
  assert.equal(calls.length,2)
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

test('MuDrama skips limited keys, respects Retry-After and restores priority',async t=>{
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

test('MuDrama caps at three, stops on exhaustion and retries after UTC midnight',async t=>{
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

test('MuDrama keeps the same key on server and connection errors',async t=>{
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

test('DramaBox cleanup removes only legacy records in local and synced profiles',async()=>{
  const {cleanDramaData}=await import('../src/web/dramaCleanup.js')
  const rows=[{slug:'123'},{slug:'ml-123'}]
  const old={saved:rows,liked:rows,recent:rows,progress:[{id:'123-4'},{id:'ml-123-4'}],guestWatchMs:70000}
  const storage=new Map([['sea-drama-v1',JSON.stringify(old)],['sea-anime-v1',JSON.stringify(old)],
    ['sea-drama-resume-old',JSON.stringify({record:old.progress[0]})],
    ['sea-drama-resume-new',JSON.stringify({record:old.progress[1]})]])
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8')
  const run=()=>vm.runInNewContext(code.slice(code.indexOf('const storageKey='),code.indexOf('let timer')),{
    drama:true,subject:'drama',arr:x=>x||[],
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),length:storage.size,
      key:i=>[...storage.keys()][i],removeItem:k=>storage.delete(k)}
  })
  run()
  run()
  assert.equal(storage.has('sea-drama-resume-old'),false)
  assert.equal(storage.has('sea-drama-resume-new'),true)
  assert.deepEqual(JSON.parse(storage.get('sea-anime-v1')),old)
  cleanDramaData(old)
  assert.deepEqual(old.recent,[{slug:'ml-123'}])
  assert.deepEqual(old.progress,[{id:'ml-123-4'}])
  assert.equal(old.guestWatchMs,70000)
  assert.deepEqual(JSON.parse(storage.get('sea-drama-v1')),old)
})

test('Missing APIShort credentials never reactivate DramaBox',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  let calls=0
  registerDrama(app,async()=>{calls++},[])
  assert.equal((await app.inject('/drama/api?path=home')).statusCode,503)
  assert.equal((await app.inject('/drama/api?path=episode/123-4')).statusCode,410)
  assert.equal(calls,0)
})

test('MuDrama group visitors rank anonymously per device and cannot access account data',async t=>{
  const {registerAnimeSocial}=await import('../src/web/animeSocial.js')
  const app=Fastify()
  t.after(()=>app.close())
  let player
  const table={
    async createIndex(){},
    async findOneAndUpdate({_id}){
      player=_id
      return {watchMs:1500}
    },
    find(){return {sort(){return this},limit(){return this},async toArray(){return [{_id:player,watchMs:1500}]}}}
  }
  await registerAnimeSocial(app,{collection:()=>table},'drama')
  const post=(path,key,payload={})=>app.inject({method:'POST',url:'/drama/'+path,headers:{'x-drama-viewer':key},payload})
  const one='a'.repeat(64),two='b'.repeat(64)
  assert.equal((await post('time','invalid',{ms:1500})).statusCode,401)
  assert.equal((await post('time',one,{ms:1500})).statusCode,200)
  assert.match(player,/^guest:[a-f0-9]{64}$/)
  assert.ok(!player.includes(one))
  assert.deepEqual((await post('leaderboard',one)).json(),[{name:'Penonton tamu',seconds:1,mine:true}])
  assert.equal((await post('leaderboard',two)).json()[0].mine,false)
  assert.equal((await post('profile',one)).statusCode,401)
})

test('Group player sends only new viewing time and no private title or local history',async()=>{
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8')
  const calls=[],library={guestWatchMs:900000}
  const run=vm.runInNewContext(code.slice(code.indexOf('let accountWatchMs'),code.indexOf('function trackViewing'))+
    '\nasync ms=>{reportViewing(ms,{series:"ml-123",title:"Hidden"});await timeSync}',{
    library,guestViewer:'a'.repeat(64),auth:'',save(){},post:async(path,body)=>{
      calls.push([path,body.ms,body.viewing])
      return {watchMs:body.ms}
    }
  })
  await run(0)
  await run(1500)
  assert.deepEqual(calls,[['time',0,null],['time',1500,null]])
  assert.equal(library.guestWatchMs,901500)
})
