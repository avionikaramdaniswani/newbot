import test from 'node:test'
import assert from 'node:assert/strict'
import Fastify from 'fastify'
import {registerAnime} from '../src/web/animeRoutes.js'
import {createShop} from '../src/core/shop.js'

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
})
