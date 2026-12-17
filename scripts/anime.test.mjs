import test from 'node:test'
import assert from 'node:assert/strict'
import Fastify from 'fastify'
import {registerAnime} from '../src/web/animeRoutes.js'
import {createShop} from '../src/core/shop.js'

test('MUTION hub connects all services and only signs private launch links',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  registerAnime(app)
  const home=await app.inject('/app')
  assert.equal(home.statusCode,200)
  for(const path of ['/anime','/drama','/cinema']){
    assert.ok(home.body.includes('href="'+path+'"'))
    assert.match((await app.inject(path)).body,/href="\/app"/)
  }
  for(const path of ['/app/hub.css','/app/hub.js'])assert.equal((await app.inject(path)).statusCode,200)
  const shop=createShop({getPublicUrl:()=>'https://example.org',issueAnime:async()=> 'a'.repeat(64)})
  for(const remoteJid of ['group@g.us','person@s.whatsapp.net']){
    let button
    await shop.openAnime({sendMessage:async(_,msg)=>{button=msg.nativeFlow[0]}},{key:{remoteJid}},()=>true,'app')
    assert.equal(button.text,'Buka MUTION')
    assert.equal(button.url,'https://example.org/app'+(remoteJid.endsWith('@g.us')?'':'#login='+'a'.repeat(64)))
  }
})

test('Anime WebView in direct and group chats keeps a plain URL fallback',async()=>{
  const shop=createShop({getPublicUrl:()=>'https://example.org'})
  for(const remoteJid of ['group@g.us','person@s.whatsapp.net']){
    const sent=[]
    await shop.openAnime({async sendMessage(to,body){
      assert.equal(to,remoteJid)
      sent.push(body)
      if(body.nativeFlow)throw Error()
    }},{key:{remoteJid}},()=>true)
    assert.equal(sent[0].nativeFlow[0].url,'https://example.org/anime')
    assert.equal(sent[0].nativeFlow[0].useWebview,true)
    assert.ok(sent[1].text.includes('https://example.org/anime'))
  }
})
test('Anime serves the app, restricts upstream paths and caches catalogue only',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  const calls=[]
  registerAnime(app,async url=>{
    calls.push(url)
    if(url.pathname.endsWith('movie'))return {ok:false}
    return {ok:true,json:async()=>({status:'success',data:[{slug:'abc'}],pagination:{has_next:true}})}
  })
  for(const path of ['/anime','/anime/style.css','/anime/app.js'])assert.equal((await app.inject(path)).statusCode,200)
  const page=await app.inject('/anime')
  for(const frame of ['luna','koi','bloom']){
    const image=await app.inject('/anime/frames/'+frame+'.svg')
    assert.match(image.headers['content-type'],/image\/svg\+xml/)
    assert.match(image.body,/prefers-reduced-motion/)
    assert.match(image.body,/@keyframes/)
  }
  assert.equal(page.headers['cache-control'],'no-store')
  const assets=page.body.match(/\/anime\/[a-f0-9]{16}\/(?:app\.js|style\.css)/g)
  assert.equal(assets.length,2)
  for(const path of assets){
    const asset=await app.inject(path)
    assert.equal(asset.statusCode,200)
    assert.match(asset.headers['cache-control'],/immutable/)
    if(path.endsWith('.js')){
      assert.match(asset.body,/Periksa kode 4 karakter/)
      assert.doesNotMatch(asset.body,/Periksa kode 8 karakter/)
    }
  }
  for(const path of ['../','https://example.org','episode/../abc','search','home&path=home','detail/abc?page=3']){
    const r=await app.inject({url:'/anime/api',query:{path}})
    assert.equal(r.statusCode,400)
  }
  assert.equal(calls.length,0)
  for(let i=0;i<2;i++){
    const r=await app.inject({url:'/anime/api',query:{path:'search',page:'2',q:'A & B'}})
    assert.equal(r.json().pagination.has_next,true)
    assert.equal(calls[0].searchParams.get('q'),'A & B')
    assert.equal(calls[0].searchParams.get('page'),'2')
    assert.equal(calls[0].hostname,'www.sankavollerei.web.id')
  }
  assert.equal(calls.length,1)
  await app.inject('/anime/api?path=episode/abc')
  await app.inject('/anime/api?path=episode/abc')
  assert.equal(calls.length,3)
  assert.equal((await app.inject('/anime/api?path=movie')).statusCode,502)
})
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

test('Animekompi episode routes, genre choices, safety and mirror deduplication',async()=>{
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8').split("$('form button').innerHTML")[0]
  const mock={genres:[{name:'Comedy',value:'comedy'}],'genre/comedy':[{slug:'one',title:'<test>'}]}
  const api=runInNewContext(code+'\ncontroller=new AbortController();({explore,sources,routeOf,episodes})',{
    URL,URLSearchParams,AbortController,location:{hostname:'example.org'},
    document:{querySelector:()=>({addEventListener(){}})},
    fetch:async path=>({ok:true,json:async()=>({data:mock[new URL(path,'https://example.org').searchParams.get('path')]})})
  })
  const html=await api.explore(new URLSearchParams('genre=comedy'))
  assert.match(html,/value="comedy" selected/)
  assert.match(html,/&lt;test&gt;/)
  assert.equal(api.routeOf({slug:'ep',anime_slug:'show'}),'#detail?id=show')
  assert.match(api.episodes([{number:3,slug:'ep'}],'ep'),/#watch\?id=ep/)
  const url='https://player.example.org/video'
  const list=api.sources({mirrors:[{url},{url:'javascript:alert(1)'},{url:'https://example.org/admin'}],default_iframe:url})
  assert.equal(list.length,1)
  assert.equal(list[0].url,url)
  const synced=api.sources({mirrors:[{url},{url:'https://pixeldrain.com/u/abcd1234'}]})
  assert.equal(synced[0].url,'https://pixeldrain.com/api/file/abcd1234')
  assert.equal(synced[0].native,true)
})
import {registerAnimeSocial} from '../src/web/animeSocial.js'

test('Private profile links stay out of group replies',async()=>{
  const bot=createShop({getPublicUrl:()=>'https://example.org',issueAnime:async()=> 'a'.repeat(64)})
  const links=[]
  const socket={sendMessage:async(_,body)=>links.push(body.nativeFlow[0].url)}
  for(const remoteJid of ['group@g.us','123@s.whatsapp.net']){
    await bot.openAnime(socket,{key:{remoteJid}},()=>true)
  }
  assert.equal(links[0],'https://example.org/anime')
  assert.equal(links[1],'https://example.org/anime#login='+'a'.repeat(64))
})

test('Party invitation grants chat and viewing but never playback control',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  let record
  const table={
    async createIndex(){},
    async insertOne(row){record=row},
    find(filter){
      assert.equal(filter.listed,true)
      return {sort(){return this},limit(){return this},async toArray(){return record?.listed?[record]:[]}}
    },
    async updateOne(filter,update){
      for(const key of Object.keys(update.$unset))delete record.members[key.split('.')[1]]
    },
    async deleteOne(filter){
      if(record.host===filter.host)record=null
    },
    async findOneAndUpdate(filter,update){
      if(record?._id!==filter._id||filter.host&&record.host!==filter.host)return null
      for(const [key,cond] of Object.entries(filter)){
        if(key.startsWith('members.')&&cond.$exists!==undefined&&!!record.members[key.split('.')[1]]!==cond.$exists)return null
      }
      for(const [key,value] of Object.entries(update.$set)){
        const [,uid,prop]=key.split('.')
        if(uid)(record.members[uid]??={})[prop]=value
        else record[key]=value
      }
      if(update.$push)record.chat.push(...update.$push.chat.$each)
      return record
    }
  }
  await registerAnimeSocial(app,{collection:()=>table})
  const host='a'.repeat(48),guest='b'.repeat(48)
  const post=(device,action,fields={})=>app.inject({method:'POST',url:'/anime/party',
    payload:{action,device,room:record?._id,...fields}})
  const {room}=(await post(host,'create',{episode:'show-1'})).json()
  assert.match(room,/^[A-Z0-9]{4}$/)
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8')
  const location={}
  const input={value:room.toLowerCase()}
  const join=runInNewContext(code.slice(code.indexOf('const link='),code.indexOf('const arr='))+
    code.slice(code.indexOf('function joinRoom'),code.indexOf('async function watch'))+'\njoinRoom',
    {location,URLSearchParams,$:()=>input,toast:assert.fail})
  join({preventDefault(){}})
  assert.equal(location.hash,'#party?room='+room)
  assert.equal((await post(guest,'poll',{room:'bad'})).statusCode,400)
  assert.equal((await post(guest,'poll',{room:(room[0]==='A'?'B':'A')+room.slice(1)})).statusCode,404)
  const owner=await post(host,'poll',{name:'Host'})
  assert.equal(owner.json().host,true)
  assert.deepEqual((await app.inject('/anime/rooms')).json(),[])
  const other=await post(guest,'poll',{name:'Guest'})
  assert.equal(other.json().host,false)
  assert.equal(other.json().people.length,2)
  assert.ok(!other.body.includes(record.host))
  assert.equal(other.json().chat.at(-1).kind,'join')
  assert.equal(other.json().chat.at(-1).name,'Guest')
  assert.equal((await post(guest,'poll')).json().chat.length,2)
  await post(host,'sync',{episode:'show-1',position:7,playing:true})
  const playing=(await post(guest,'poll')).json()
  assert.ok(playing.playing&&playing.position>=7)
  assert.equal((await post(guest,'sync',{episode:'show-2',position:2})).statusCode,404)
  assert.equal(record.episode,'show-1')
  await post(host,'sync',{episode:'show-2',position:22,playing:false})
  const msg=(await post(guest,'chat',{text:'Hai'})).json()
  assert.equal(msg.episode,'show-2')
  assert.equal(msg.position,22)
  assert.equal(msg.chat.at(-1).text,'Hai')
  await post(guest,'leave')
  assert.equal((await post(host,'poll')).json().people.length,1)
  assert.equal((await post(guest,'poll')).json().chat.filter(m=>m.kind==='join').length,3)
  await post(host,'end')
  assert.equal((await post(guest,'poll',{room})).statusCode,404)
  const listed=(await post(host,'create',{episode:'show-2',listed:true,title:'Anime'})).json()
  await post(host,'poll',{name:'Host'})
  assert.deepEqual((await app.inject('/anime/rooms')).json(),[{room:listed.room,title:'Anime',host:'Host',count:1}])
  await post(host,'leave')
  assert.deepEqual((await app.inject('/anime/rooms')).json(),[])
  assert.equal((await app.inject({method:'POST',url:'/anime/profile',payload:{}})).statusCode,401)
})

test('Smart player resumes, seeks both ways, saves on pause and respects auto-next',()=>{
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8')
  const video={duration:120,currentTime:0,getBoundingClientRect:()=>({left:0,width:300,bottom:200})}
  const library={progress:[{id:'ep',at:45,seconds:45}]}
  const next=[]
  runInNewContext(code.slice(code.indexOf('function mark('),code.indexOf('function flush('))+'\nsmartPlayer()',{
    library,resumeKey:'',clock:String,episode:{id:'ep',next:'ep2',genres:[]},party:null,
    $:s=>s==='#screen video'?video:{},save(){},toast(){},sendPlayback(){},goEpisode:id=>next.push(id)
  })
  video.onloadedmetadata()
  assert.equal(video.currentTime,45)
  for(const [clientX,time] of [[260,55],[50,45]]){
    for(let i=0;i<2;i++)video.onpointerup({clientX,clientY:50})
    assert.equal(video.currentTime,time)
  }
  video.currentTime=83
  video.onpause()
  assert.equal(library.progress[0].at,83)
  video.onended()
  assert.equal(library.progress[0].done,true)
  assert.equal(library.progress[0].at,0)
  assert.deepEqual(next,['ep2'])
  library.auto=false
  video.onended()
  assert.equal(next.length,1)
})

test('Party player separates chat and host controls from solo viewing',async()=>{
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8')
  const context={URL,URLSearchParams,AbortController,location:{hostname:'example.org'},
    document:{querySelector:()=>({addEventListener(){}})},
    fetch:async()=>({ok:true,json:async()=>({data:{anime_slug:'show',title:'Episode 2',
      default_iframe:'https://player.example.org/embed',episode_list:[{slug:'ep3',number:3}]}})}),
    party:null,episode:null,auth:'',localStorage:{setItem(){}}}
  const ui=runInNewContext(code.split("$('form button').innerHTML")[0]+
    code.slice(code.indexOf('function partyBox'),code.indexOf('function drawParty'))+
    '\ncontroller=new AbortController();({watch,joinPanel,collection,toggleList})',context)
  assert.match(ui.joinPanel(),/id="join"/)
  const solo=await ui.watch('ep2')
  assert.match(solo,/data-create/)
  assert.doesNotMatch(solo,/Ganti server|buka pemutar/i)
  assert.match(solo,/data-list="liked"/)
  assert.match(solo,/data-list="saved"/)
  assert.ok(ui.toggleList('saved'))
  assert.ok(ui.toggleList('liked'))
  const saved=new URLSearchParams('tab=saved'),liked=new URLSearchParams('tab=liked')
  assert.match(ui.collection(saved),/#detail\?id=show/)
  assert.match(ui.collection(liked),/#detail\?id=show/)
  assert.equal(ui.toggleList('saved'),false)
  assert.doesNotMatch(ui.collection(saved),/#detail\?id=show/)
  assert.match(ui.collection(liked),/#detail\?id=show/)
  context.party={room:'AB12',host:false}
  const html=await ui.watch('ep2')
  assert.match(html,/id="chat"/)
  assert.match(html,/AB12/)
  assert.doesNotMatch(html,/Detail anime|data-create|ep3/)
  context.party.host=true
  assert.match(await ui.watch('ep2'),/ep3/)
})

test('Public profile is opt-in, exposes only favorites and count, and can be revoked',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  const player='private-number'
  const row={_id:player,version:1,data:{name:'Lily',saved:[{title:'Example',slug:'example',poster:'private-url'}],
    recent:[{title:'private-show'}],progress:[{done:true,at:123},{done:false}],queries:['private-query']}}
  const profiles={
    async createIndex(){},
    async findOne(filter){return filter._id===player||filter.publicId===row.publicId?row:null},
    async findOneAndUpdate(filter,update){assert.equal(filter._id,player);Object.assign(row,update.$set);return row},
    async updateOne(filter,update){
      assert.equal(filter._id,player)
      if(update.$set)Object.assign(row,update.$set)
      else{assert.ok(update.$unset);delete row.publicId}
    }
  }
  const sessions={async createIndex(){},async findOne(){return {player}}}
  await registerAnimeSocial(app,{collection:name=>name==='anime_profiles'?profiles:sessions})
  const publish=(value,headers={authorization:'Bearer '+'a'.repeat(64)})=>app.inject({
    method:'POST',url:'/anime/profile',payload:{publish:value},headers})
  assert.equal((await publish(true,{})).statusCode,401)
  assert.equal(row.publicId,undefined)
  const enabled=(await publish(true)).json()
  assert.equal(enabled.discover,true)
  assert.equal(enabled.activity,true)
  const id=enabled.publicId
  assert.match(id,/^[a-f0-9]{32}$/)
  const read=()=>app.inject({url:'/anime/public/'+id})
  assert.deepEqual((await read()).json(),{name:'Lily',saved:[{title:'Example',slug:'example'}],done:1})
  const look={name:'Ava',bio:'Suka anime',frame:'rose',avatar:'data:image/jpeg;base64,/9j/2Q==',banner:''}
  const edit=fields=>app.inject({method:'POST',url:'/anime/profile',headers:{authorization:'Bearer '+'a'.repeat(64)},payload:{look:fields}})
  assert.equal((await edit({...look,avatar:'https://example.org/tracker'})).statusCode,400)
  assert.equal((await edit(look)).statusCode,200)
  assert.deepEqual((await read()).json().look,look)
  assert.equal((await read()).json().name,'Ava')
  for(const frame of ['luna','koi','bloom']){
    assert.equal((await edit({...look,frame})).statusCode,200)
    assert.equal((await read()).json().look.frame,frame)
  }
  assert.equal((await edit({...look,frame:'../not-a-frame'})).statusCode,400)
  row.activity=false
  await publish(false)
  assert.equal((await read()).statusCode,404)
  assert.equal((await publish(true)).json().activity,false)
})

test('Progress uses real duration and Wrapped excludes undated and unfinished episodes',()=>{
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8')
  const library={progress:[{id:'a',at:42,duration:120},{id:'b',done:true},
    {id:'c',done:true,month:'2026-11',show:'Old'},{id:'d',done:true,month:'2026-12',show:'New',genres:['Drama']}]}
  const ui=runInNewContext(code.slice(code.indexOf('function playbackBadge'),code.indexOf('function cards'))+
    code.slice(code.indexOf('function monthly'),code.indexOf('function wrappedCard'))+
    '\n({monthly,playbackBadge})',{activeProgress:()=>true,brand:'Mutionime',library,clock:String,arr:x=>x||[]})
  assert.match(ui.playbackBadge('a'),/max="120" value="42"/)
  assert.match(ui.playbackBadge('b'),/Selesai/)
  delete library.progress[0].duration
  assert.doesNotMatch(ui.playbackBadge('a'),/<progress/)
  const summary=ui.monthly('2026-12')
  assert.equal(summary.count,1)
  assert.equal(summary.genre,'Drama')
  assert.equal(summary.show,'New')
  assert.doesNotMatch(summary.text,/Old/)
})

test('Party guests follow play, seek, pause, muted autoplay and tap fallback',async()=>{
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8')
  const party={host:false,playing:true,position:14}
  const unlock={hidden:true}
  let policy='allowed'
  const v={readyState:3,paused:true,currentTime:0,dataset:{},muted:false,
    async play(){
      if(policy==='blocked'||policy==='muted'&&!this.muted)throw Object.assign(Error(),{name:'NotAllowedError'})
      this.paused=false
    },
    pause(){this.paused=true}}
  const follow=runInNewContext(code.slice(code.indexOf('function followHost'),code.indexOf('function partyBox'))+'\nfollowHost',
    {party,$:q=>q==='#unlock'?unlock:v,toast(){}})
  const tick=async()=>{follow(v,party);await new Promise(resolve=>setImmediate(resolve))}
  await tick()
  assert.equal(v.currentTime,14)
  assert.equal(v.paused,false)
  party.position=80
  party.playing=false
  await tick()
  assert.equal(v.currentTime,80)
  assert.equal(v.paused,true)
  policy='muted'
  party.playing=true
  await tick()
  assert.ok(v.muted&&!v.paused)
  policy='blocked'
  v.pause()
  await tick()
  assert.equal(unlock.hidden,false)
  policy='allowed'
  unlock.onclick()
  assert.ok(!v.paused&&!v.muted&&unlock.hidden)
})

test('Closing the player at 11:00 restores the same episode before the profile upload completes',()=>{
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8')
  const store=new Map()
  const open=key=>{
    const video={currentTime:0,duration:1440,paused:true,dataset:{}}
    const library={progress:[],recent:[]}
    const ctx={activeProgress:()=>true,library,resumeKey:key,episode:{id:'ep11',genres:[]},party:null,clock:String,slug:String,
      localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
      $:s=>s==='#screen video'?video:{},save(){},toast(){},sendPlayback(){}}
    const api=runInNewContext(code.slice(code.indexOf('function restoreCheckpoint'),code.indexOf('async function loadProfile'))+
      code.slice(code.indexOf('function mark('),code.indexOf("document.addEventListener('visibilitychange'",code.indexOf('function flush(')))+
      '\nrestoreCheckpoint();smartPlayer();({flush})',ctx)
    video.onloadedmetadata()
    return {library,video,...api}
  }
  const first=open('account1')
  first.library.recent.push({slug:'series',resume:'ep11'})
  first.video.currentTime=660
  first.flush()
  assert.equal(open('account2').video.currentTime,0)
  const reopened=open('account1')
  assert.equal(reopened.video.currentTime,660)
  assert.equal(reopened.library.recent[0].resume,'ep11')
})

test('Only episode-listed MP4s can stream and seek through the backup route',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  const url='/anime/media/abc123'
  let attempts=0
  registerAnime(app,async(target,options)=>{
    if(target instanceof URL)return Response.json({data:{mirrors:[{url:'https://pixeldrain.com/u/abc123'}]}})
    attempts++
    assert.equal(target,'https://pixeldrain.com/api/file/abc123')
    assert.equal(options.headers.Range,'bytes=11-13')
    return new Response('abc',{status:206,headers:{'Content-Range':'bytes 11-13/100',
      'Content-Type':attempts===1?'video/mp4':'video/matroska','Accept-Ranges':'bytes'}})
  })
  assert.equal((await app.inject(url)).statusCode,404)
  await app.inject('/anime/api?path=episode/xyz')
  assert.equal((await app.inject({url,headers:{range:'bytes=1-2,3-4'}})).statusCode,416)
  const get=()=>app.inject({url,headers:{range:'bytes=11-13'}})
  const result=await get()
  assert.equal(result.statusCode,206)
  assert.equal(result.headers['content-range'],'bytes 11-13/100')
  assert.equal(result.body,'abc')
  assert.equal((await get()).statusCode,502)
  assert.equal(attempts,2)
})

test('Host buffering stops the shared clock and failure does not broadcast zero',()=>{
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8')
  const video={readyState:3,currentTime:660,dataset:{},paused:false}
  const state=runInNewContext(code.slice(code.indexOf('function playbackState'),code.indexOf('function sendPlayback'))+'\nplaybackState',
    {$:()=>video,episode:{id:'ep'}})
  assert.equal(state().playing,true)
  video.dataset.waiting='1'
  assert.equal(state().playing,false)
  assert.equal(state().position,660)
  video.error={code:4}
  assert.equal(state().position,null)
})

test('Network failure or timeout retries same-origin before iframe fallback',()=>{
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8')
  for(const mode of ['error','timeout']){
    let video,timer
    const screen={set innerHTML(html){video={html,readyState:0,networkState:2}}}
    const play=runInNewContext(code.slice(code.indexOf('function play(i,'),code.indexOf('function collection('))+'\nplay',{
      auth:'',servers:[{native:true,url:'https://example.org/a.mp4',backup:'/anime/media/abc'}],
      document:{querySelectorAll:()=>[]},esc:String,party:null,setTimeout:fn=>{timer=fn},
      flush(){},smartPlayer(){},trackViewing(){},reportViewing(){},$:q=>q==='#screen'?screen:q==='#screen video'?video:{}
    })
    play(0)
    if(mode==='error')video.onerror()
    else timer()
    assert.match(video.html,/src="\/anime\/media\/abc"/)
  }
})

test('Continue, recent and catalog cards open detail, only episode selection opens the player',async()=>{
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8').split("$('form button').innerHTML")[0]
  const ui=runInNewContext(code+'\ncontroller=new AbortController();({routeOf,detail,shortcuts,menu,durationLabel})',{
    URL,URLSearchParams,AbortController,location:{hostname:'example.org'},
    document:{querySelector:()=>({addEventListener(){}})},
    fetch:async()=>({ok:true,json:async()=>({data:{slug:'show',title:'Show',episodes:[{slug:'ep2',num:2}]}})})
  })
  assert.equal(ui.routeOf({slug:'show',resume:'ep2'}),'#detail?id=show')
  const html=await ui.detail('show')
  assert.doesNotMatch(html,/<video|<iframe|id="screen"|Mulai nonton/)
  assert.equal(html.match(/#watch/g).length,1)
  assert.match(html,/#watch\?id=ep2/)
  assert.ok(!ui.menu.schedule)
  assert.match(ui.shortcuts(),/#schedule/)
  assert.match(ui.shortcuts(),/#leaderboard/)
  assert.equal(ui.durationLabel(90061),'1 hari 1 jam 1 menit 1 detik')
})

test('Viewing time excludes seeking, buffering and hidden tabs and stops on cleanup',()=>{
  let now=0
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8')
  const document=new EventTarget(),video=new EventTarget()
  Object.assign(video,{readyState:4,currentTime:0,playbackRate:1})
  const track=runInNewContext(code.slice(code.indexOf('function trackViewing'),code.indexOf('function play(i,'))+'\ntrackViewing',
    {document,window:new EventTarget(),AbortController,performance:{now:()=>now}})
  const totals=[]
  const stop=track(video,ms=>totals.push(ms))
  const fire=type=>video.dispatchEvent(new Event(type))
  const advance=()=>{now+=1000;video.currentTime++;fire('timeupdate')}
  fire('playing')
  advance()
  video.seeking=true;video.currentTime=660;fire('seeking')
  video.seeking=false;fire('seeked')
  advance()
  fire('waiting');advance()
  fire('playing');advance()
  document.hidden=true;document.dispatchEvent(new Event('visibilitychange'))
  advance()
  stop()
  fire('playing');advance()
  assert.equal(totals.reduce((a,b)=>a+b,0),3000)
})

test('Leaderboard exposes duration and public names without account identifiers',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  const table={
    async createIndex(){},
    find(filter){
      assert.equal(filter.watchMs.$gte,1000)
      return {sort(order){assert.equal(order.watchMs,-1);return this},limit(n){assert.equal(n,50);return this},
        async toArray(){return [{_id:'secret',watchMs:90061999,look:{name:'Hidden'}},
          {_id:'other',publicId:'private-link',watchMs:2000,look:{name:'Lily'}}]}}
    }
  }
  await registerAnimeSocial(app,{collection:()=>table})
  const res=await app.inject({method:'POST',url:'/anime/leaderboard',payload:{}})
  assert.deepEqual(res.json(),[{name:'Penonton privat',seconds:90061,mine:false},{name:'Lily',seconds:2,mine:false}])
  assert.equal((await app.inject({method:'POST',url:'/anime/time',payload:{ms:1000}})).statusCode,401)
})

test('Profile counts only active seconds after seeking to 12:00, including at double speed',async()=>{
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8')
  const document=new EventTarget(),video=new EventTarget()
  Object.assign(video,{readyState:4,currentTime:0,playbackRate:1})
  let now=0
  const library={progress:[{seconds:1440,done:true}]}
  const counter={}
  const ctx={library,auth:'',document,window:new EventTarget(),AbortController,performance:{now:()=>now},
    save(){},$:q=>q==='#watchTime'?counter:null,post:async()=>({watchMs:65000})}
  const api=runInNewContext(code.slice(code.indexOf('function durationLabel'),code.indexOf('async function leaderboard'))+
    code.slice(code.indexOf('let accountWatchMs'),code.indexOf('function play(i,'))+
    '\n({watchLabel,reportViewing,trackViewing})',ctx)
  const stop=api.trackViewing(video,api.reportViewing)
  const fire=name=>video.dispatchEvent(new Event(name))
  assert.equal(api.watchLabel(),'0 detik')
  fire('playing')
  now=1000;video.currentTime=1;fire('timeupdate')
  video.seeking=true;video.currentTime=720;fire('seeking')
  video.seeking=false;fire('seeked')
  assert.equal(api.watchLabel(),'1 detik')
  video.playbackRate=2;fire('ratechange')
  now=3000;video.currentTime=724;fire('timeupdate')
  video.paused=true;fire('pause')
  now+=60000;fire('timeupdate')
  stop()
  assert.equal(api.watchLabel(),'3 detik')
  ctx.auth='signed-in'
  assert.equal(api.watchLabel(),'0 detik')
  api.reportViewing(1000)
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(counter.textContent,'1 menit 5 detik')
})

test('Ten active seconds reach the leaderboard before opening it, and levels use completed minutes',async()=>{
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8')
  const document=new EventTarget(),video=new EventTarget()
  Object.assign(video,{readyState:4,currentTime:0,playbackRate:1})
  let now=0,server=0
  const calls=[]
  const api=runInNewContext(code.slice(code.indexOf('function durationLabel'),code.indexOf('async function schedule'))+
    code.slice(code.indexOf('let accountWatchMs'),code.indexOf('function play(i,'))+
    code.slice(code.indexOf('function levelOf'),code.indexOf('function followButton'))+
    '\n({levelOf,leaderboard,reportViewing,trackViewing})',{
    document,window:new EventTarget(),AbortController,performance:{now:()=>now},auth:'yes',back:'',esc:String,icon:()=>'', $:()=>null,
    post:async(path,body)=>{
      if(path==='time'){calls.push(body.ms);server+=body.ms;return {watchMs:server}}
      assert.equal(path,'leaderboard')
      return [{seconds:Math.floor(server/1000),name:'Test',mine:true}]
    }
  })
  const stop=api.trackViewing(video,api.reportViewing)
  video.dispatchEvent(new Event('playing'))
  for(let i=0;i<40;i++){
    now+=250;video.currentTime+=0.25;video.dispatchEvent(new Event('timeupdate'))
  }
  stop()
  assert.match(await api.leaderboard(),/10 detik/)
  assert.equal(calls[1],1500)
  assert.deepEqual([0,29,30,89,90].map(api.levelOf),[1,1,2,2,3])
})

test('Follow, activity privacy, comments, replies and likes across two sessions',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  const id='1'.repeat(32)
  const profiles=[{_id:'anna',publicId:id,look:{name:'Anna'},nowPlaying:{title:'Test',series:'anime',at:Date.now()}},{_id:'bob'}]
  const comments=[],edges=[]
  const matches=(row,q)=>Object.entries(q).every(([k,v])=>{
    if(v?.$exists!==undefined)return (k in row)===v.$exists
    if(v?.$gt)return row[k]>v.$gt
    if(v?.$in)return v.$in.includes(row[k])
    if(v?.$ne)return row[k]!==v.$ne
    return row[k]===v
  })
  const table=rows=>({
    async createIndex(){},
    async findOne(q){return rows.find(r=>matches(r,q))},
    find(q){return {sort(){return this},limit(){return this},async toArray(){return rows.filter(r=>matches(r,q))}}},
    async insertOne(r){rows.push(r)},
    async countDocuments(q){return rows.filter(r=>matches(r,q)).length},
    async deleteOne(q){const i=rows.findIndex(r=>matches(r,q));if(i>=0)rows.splice(i,1)},
    async updateOne(q,update){
      const row=await this.findOne(q)
      if(!row&&update.$setOnInsert)rows.push(q)
      if(row&&update.$set)Object.assign(row,update.$set)
      if(update.$addToSet)row.likes=[...new Set([...row.likes,update.$addToSet.likes])]
      if(update.$pull)row.likes=row.likes.filter(v=>v!==update.$pull.likes)
      return {matchedCount:row?1:0}
    }
  })
  let player='bob'
  const tables={anime_profiles:table(profiles),anime_comments:table(comments),anime_follows:table(edges),
    anime_rooms:table([]),anime_sessions:{async createIndex(){},async findOne(){return {player}}}}
  await registerAnimeSocial(app,{collection:k=>tables[k]})
  const post=(path,payload)=>app.inject({method:'POST',url:'/anime/'+path,headers:{authorization:'Bearer '+'c'.repeat(64)},payload})
  const social=async(action,props={})=>(await post('community',{action,...props})).json()
  const comment=async(action,props={})=>post('comments',{action,episode:'ep1',...props})
  assert.equal((await social('follow',{id,on:true})).following,true)
  assert.equal((await social('list')).following[0].watch,null)
  player='anna'
  assert.equal((await post('community',{action:'follow',id,on:true})).statusCode,400)
  await social('settings',{id:'activity',on:true})
  assert.equal((await social('list')).followers,1)
  await comment('write',{text:'Secret',spoiler:true})
  const root=comments[0]._id
  player='bob'
  assert.equal((await social('list')).following[0].watch.title,'Test')
  await social('follow',{id,on:false})
  assert.equal((await social('list')).following.length,0)
  await comment('write',{parent:root,text:'Reply'})
  await comment('like',{id:root,on:true})
  await comment('like',{id:root,on:true})
  await comment('delete',{id:root})
  const rows=(await comment('list')).json()
  assert.equal(rows[0].likes,1)
  assert.equal(rows[1].spoiler,true)
  assert.equal(rows[1].parent,root)
  assert.equal(rows[0].profile,undefined)
  assert.equal(rows[0].author,undefined)
  player='anna'
  await comment('delete',{id:root})
  assert.equal(comments.length,1)
})

test('Mutionime shows history while loading and keeps a snapshot when the catalog fails',async()=>{
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8').split("$('form button').innerHTML")[0]
  const storage=new Map()
  const calls=[]
  const ui=runInNewContext(code+'\ncontroller=new AbortController();library.progress=[];library.recent=[{slug:"old",title:"Riwayat lokal"}];({home,animeShell})',{
    URL,URLSearchParams,AbortController,AbortSignal,setTimeout,clearTimeout,location:{hostname:'example.org'},
    document:{querySelector:()=>({addEventListener(){}})},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    fetch:async path=>{
      const route=new URL(path,'https://example.org').searchParams.get('path')
      calls.push(route)
      return {ok:route==='terbaru'&&calls.length===2,json:async()=>({data:[{slug:'abc',title:'Katalog cadangan'}]})}
    }
  })
  assert.match(ui.animeShell(),/Riwayat lokal/)
  assert.match(ui.animeShell(),/Mution Party/)
  assert.match(await ui.home(),/Katalog cadangan/)
  assert.deepEqual(calls,['home','terbaru'])
  await assert.rejects(ui.home())
  assert.match(ui.animeShell(),/Katalog cadangan/)
  assert.match(ui.animeShell(),/Riwayat lokal/)
})

test('Mutionime serves cached lists while refreshing and backs off after upstream failure',async t=>{
  let now=Date.now(),calls=0
  t.mock.method(Date,'now',()=>now)
  const app=Fastify()
  t.after(()=>app.close())
  registerAnime(app,async()=>{
    if(++calls===1)return Response.json({data:[{slug:'abc'}]})
    throw Error('timeout')
  })
  const read=async()=>app.inject('/anime/api?path=home')
  assert.equal((await read()).json().data[0].slug,'abc')
  now+=181000
  assert.equal((await read()).json().stale,true)
  assert.equal((await read()).json().stale,true)
  assert.equal(calls,2)
  now+=86400000
  assert.equal((await read()).statusCode,502)
})

test('Profile links open separate Wrapped and Settings pages and honor saved choices',()=>{
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8')
  const library={progress:[]},preferences={activity:true,discover:true}
  const ui=runInNewContext(code.slice(code.indexOf('function profile()'),code.indexOf('function mark('))+
    '\n({profile,settingsPage,profilePage})',{
      library,preferences,auth:'test',accountWatchMs:0,activeProgress:()=>true,portrait:()=>'',appearance:()=>({}),
      levelBox:()=>'',watchLabel:()=>'',accountPanel:()=>'',publicPanel:()=>'',icon:()=>'',publicId:''
    })
  const profile=ui.profile()
  assert.match(profile,/href="#wrapped"/)
  assert.match(profile,/href="#settings"/)
  assert.doesNotMatch(profile,/class="wrapped"|data-pref|<details/)
  assert.equal(ui.settingsPage().match(/ checked/g).length,3)
  library.auto=false
  preferences.activity=false
  const settings=ui.settingsPage()
  assert.match(settings,/href="#profile"/)
  assert.equal(settings.match(/ checked/g).length,1)
  assert.match(settings,/data-pref="discover" checked/)
})
