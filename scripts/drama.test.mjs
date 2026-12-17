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
  })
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
