import {test} from 'node:test'
import assert from 'node:assert/strict'
import Fastify from 'fastify'
import {fresh,act,tick,valid,level} from '../src/web/mart/engine.js'
import {registerMart} from '../src/web/martRoutes.js'
import {createShop} from '../src/core/shop.js'

test('stock, checkout, wages and automated sales',()=>{
 const s=fresh()
 tick(s)
 act(s,{type:'pay'})
 tick(s)
 assert.equal(s.cash,503500)
 assert.equal(s.sales,1)
 act(s,{type:'buy',i:0,n:10})
 assert.equal(s.cash,483500)
 act(s,{type:'fill',i:1})
 for(let i=0;i<6;i++)tick(s)
 assert.equal(s.items[1].n,12)
 assert.equal(s.stock[0],6)
 assert.throws(()=>act(s,{type:'hire',i:0}))
 for(let i=0;i<100&&level(s)<2;i++){
  if(s.people.some(c=>c.ready)&&!s.task)act(s,{type:'pay'})
  tick(s)
 }
 act(s,{type:'hire',i:0})
 while(s.day===1)tick(s)
 assert.equal(s.yesterday.expense,11500)
 assert.ok(s.sales>10)
})
test('placement protects access and prices are server controlled',()=>{
 const s=fresh()
 assert.equal(valid(s,-1,81),false)
 assert.equal(valid(s,-1,68),false)
 assert.throws(()=>act(s,{type:'price',i:0,n:10000000}))
 assert.throws(()=>act(s,{type:'buy',i:1,n:-5}))
 act(s,{type:'place',kind:2,p:0,i:-1})
 assert.equal(s.cash,320000)
 assert.equal(s.items.at(-1).i,7)
})
test('group command delivers personal WebView privately',async()=>{
 const sent=[]
 const shop=createShop({getPublicUrl:()=>'https://example.org',issueMart:async()=> 'private'})
 await shop.open({sendMessage:async(...args)=>sent.push(args)},{key:{remoteJid:'123@g.us',participant:'123@s.whatsapp.net'}},()=>true,false,false,false,true)
 assert.equal(sent[0][0],'123@s.whatsapp.net')
 assert.equal(sent[0][1].nativeFlow[0].url,'https://example.org/mart#private')
 assert.ok(!JSON.stringify(sent.slice(1)).includes('#private'))
})
test('authenticated game persists and rejects stale writes',async t=>{
 const app=Fastify()
 t.after(()=>app.close())
 const issue=await registerMart(app,{collection(){
  const rows=new Map()
  return {createIndex(){},insertOne(doc){rows.set(doc._id,doc)},findOne(q){return structuredClone(rows.get(q._id))},
   updateOne(q,u){
    if(u.$setOnInsert){rows.set(q._id,u.$setOnInsert);return}
    const row=rows.get(q._id)
    if(row.rev!==q.rev)return {matchedCount:0}
    Object.assign(row,u.$set);row.rev++;return {matchedCount:1}
   }}
 }})
 const key=await issue('test')
 const post=(authorization,payload={})=>app.inject({method:'POST',url:'/mart/state',headers:{authorization},payload})
 assert.equal((await post('invalid')).statusCode,401)
 const {rev}= (await post(key)).json()
 const payload={rev,action:{type:'buy',i:0,n:5}}
 assert.equal((await post(key,payload)).json().state.cash,490000)
 assert.equal((await post(key,payload)).statusCode,409)
 assert.equal((await post(await issue('test'))).json().state.stock[0],5)
})

test('Mart HTML refreshes and all relative assets share the versioned directory',async t=>{
 const app=Fastify()
 t.after(()=>app.close())
 await registerMart(app,{collection:()=>({createIndex(){}})})
 const page=await app.inject('/mart')
 assert.equal(page.headers['cache-control'],'no-store')
 const base=page.body.match(/src="(\/mart\/[a-f0-9]{16}\/)main\.js"/)[1]
 assert.ok(page.body.includes(base+'style.css'))
 for(const file of ['main.js','engine.js','art.js','pixi.js','style.css','pixel.woff2']){
  const asset=await app.inject(base+file)
  assert.equal(asset.statusCode,200)
  assert.match(asset.headers['cache-control'],/immutable/)
 }
})
