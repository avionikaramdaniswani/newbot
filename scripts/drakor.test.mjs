import test from 'node:test'
import assert from 'node:assert/strict'
import Fastify from 'fastify'
import {registerAnime} from '../src/web/animeRoutes.js'
import {registerCinema} from '../src/web/cinemaRoutes.js'
import {createShop} from '../src/core/shop.js'
test('MutionK opens securely, handles empty DrakorID and plays available episodes',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  registerAnime(app)
  const shop=createShop({getPublicUrl:()=> 'https://example.org',issueDrakor:async()=> 'secret'})
  for(const remoteJid of ['1@g.us','2@s.whatsapp.net']){
    let button
    await shop.openAnime({sendMessage:async(_,msg)=>{button=msg.nativeFlow[0]}},{key:{remoteJid}},()=>true,'drakor')
    assert.equal(button.url,'https://example.org/drakor'+(remoteJid.endsWith('@g.us')?'':'#login=secret'))
    assert.equal(button.text,'Buka MutionK')
  }
  await registerCinema(app,{key:'demo',request:async(url,opts)=>{
    let data={items:[]}
    if(url.endsWith('/trending'))data={hari_ini:[{id:'example-2026',title:'Example'}]}
    if(url.endsWith('/home'))data={content_sections:[{section_id:'123',section_title:'K-Drama Terbaru',items:[{title:'Hello',detailPath:'hello',subjectType:2}]}]}
    if(url.includes('slug=valid'))data={title:'Test',episodes:[2,1]}
    if(url.endsWith('/play')){
      assert.deepEqual(JSON.parse(opts.body),{id:'valid',episode:'1',quality:'720'})
      data={url:'https://example.org/video.mp4'}
    }
    return Response.json({data})
  }})
  assert.match((await app.inject('/app')).body,/href="\/drakor"/)
  assert.match((await app.inject('/drakor')).body,/MutionK/)
  const get=async p=>(await app.inject('/drakor/api?path='+p)).json().data
  assert.equal((await get('home')).sections.length,2)
  assert.equal((await get('search&q=Hello'))[0].slug,'hello')
  assert.equal((await get('detail/dk_example-2026')).unavailable,true)
  assert.equal((await get('episode/dk_valid_ep1')).next_episode,'dk_valid_ep2')
})
test('MutionK home separates ongoing and latest from Filmbox even when DrakorID returns empty',async t=>{
  for(const populated of [true,false]){
    const app=Fastify()
    t.after(()=>app.close())
    const requests=[]
    await registerCinema(app,{key:'demo',request:async url=>{
      requests.push(url)
      const name=new URL(url).pathname.split('/').pop()
      if(name==='home')return Response.json({data:{content_sections:[{section_id:'123',section_title:'K-Drama Terbaru',items:[{title:'Film',detailPath:'film',subjectType:2}]}]}})
      if(name==='trending')return Response.json({data:{hari_ini:[]}})
      return Response.json({data:{items:populated?[{url:'https://drakorid.to/nonton/'+name+'/',title:name}]:[]}})
    }})
    const get=async path=>(await app.inject('/drakor/api?path='+path)).json().data
    const home=await get('home')
    assert.equal(home.drakorEmpty,!populated)
    assert.deepEqual(home.sections.map(g=>g.id),populated?['ongoing','terbaru','123']:['123'])
    for(const id of ['ongoing','terbaru']){
      assert.ok(requests.some(url=>url.endsWith('/'+id+'?page=1')))
      assert.deepEqual((await get(id)).map(x=>x.slug),populated?['dk_'+id]:[])
    }
    assert.equal(requests.length,5)
  }
})

test('MutionK retries empty trending, restores the last valid snapshot after a restart',async t=>{
  let saved,calls=0
  const store={createIndex:async()=>{},findOne:async({_id})=>_id==='drakorid:trending'?saved:null,
    updateOne:async({_id},update)=>{if(_id==='drakorid:trending')saved=update.$set}}
  for(const offline of [false,true]){
    const app=Fastify()
    t.after(()=>app.close())
    await registerCinema(app,{db:{collection:()=>store},key:'demo',request:async url=>{
      if(!url.endsWith('/trending'))return Response.json({data:{items:[]}})
      if(offline)return Response.json({},{status:503})
      const rows=++calls===1?[]:[{id:'abc-2026',title:'ABC'}]
      return Response.json({data:{hari_ini:rows}})
    }})
    const result=(await app.inject('/drakor/api?path=home')).json()
    assert.equal(result.data.featured[0].title,'ABC')
    assert.equal(result.stale,offline)
    saved.fresh=0
  }
  assert.equal(calls,2)
})
