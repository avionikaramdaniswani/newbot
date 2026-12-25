import {test} from 'node:test'
import assert from 'node:assert/strict'
import Fastify from 'fastify'
import {fresh,act,tick,valid,level,goods,products,categories,rack,fixtures,limit,capacity,total,migrate,department,licensed,tierOf,feeFor} from '../src/web/mart/engine.js'
import {registerMart} from '../src/web/martRoutes.js'
import {createShop} from '../src/core/shop.js'

test('stock, checkout, wages and automated sales',()=>{
 const s=fresh()
 tick(s)
 act(s,{type:'pay'})
 tick(s)
 assert.equal(s.cash,505000)
 assert.equal(s.sales,1)
 act(s,{type:'buy',i:8,n:10})
 assert.equal(s.cash,473000)
 act(s,{type:'fill',i:1})
 for(let i=0;i<6;i++)tick(s)
 assert.equal(s.items[1].slots[0].n,8)
 assert.equal(s.stock[8],8)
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
 assert.throws(()=>act(s,{type:'place',kind:2,p:0,i:-1}))
 s.sales=1444;s.cash=2500000;act(s,{type:'permit',i:2,n:1})
 act(s,{type:'place',kind:2,p:0,i:-1})
 assert.equal(s.cash,250000)
 assert.equal(s.items.at(-1).slots[0].i,7)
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
 const payload={rev,action:{type:'buy',i:1,n:5}}
 assert.equal((await post(key,payload)).json().state.cash,487500)
 assert.equal((await post(key,payload)).statusCode,409)
 assert.equal((await post(await issue('test'))).json().state.stock[1],5)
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

test('all products use their own fixture and exact capacity across three grades',()=>{
 assert.equal(goods.length,271)
 assert.equal(categories.length,15)
 for(const kind of categories){
  const ids=products(kind),s=fresh()
  assert.equal(ids.length,kind===5?19:18)
  const min=4*(department(kind)[2]-1)**2
  if(min){
   s.sales=min-1
   assert.throws(()=>act(s,{type:'buy',i:ids[0],n:5}))
   assert.throws(()=>act(s,{type:'place',i:-1,p:0,kind}))
  }
  s.cash=200000000;s.sales=min
  if(kind!==0)act(s,{type:'permit',i:kind,n:1})
  act(s,{type:'place',i:-1,p:0,kind})
  const a=s.items[3]
  for(let slot=0;slot<3;slot++){
   act(s,{type:'assign',i:3,n:ids[slot],slot})
   act(s,{type:'buy',i:ids[slot],n:10})
  }
  for(let grade=1;grade<=3;grade++){
   if(grade>1)act(s,{type:'upgrade',i:3})
   assert.equal(capacity(a),fixtures[kind][2]*(1+(grade-1)/2))
   assert.equal(a.slots.reduce((sum,_,j)=>sum+limit(a,j),0),capacity(a))
  }
  assert.throws(()=>act(s,{type:'upgrade',i:3}))
  assert.throws(()=>act(s,{type:'assign',i:3,n:kind===0?0:1}))
  s.items[1].slots[0].n=8;s.staff[1]=true;s.t=9;tick(s)
  assert.ok(a.slots.every(b=>b.n>0))
  const amount=total(a)
  act(s,{type:'assign',i:3,n:null,slot:1})
  assert.equal(s.stock[ids[1]],10)
  assert.ok(total(a)<amount)
 }
})
test('migration preserves inventory, old prices and positions without duplicating stock',()=>{
 const s=fresh()
 delete s.schema
 s.items=[{kind:4,p:68},{kind:0,p:33,n:12,i:0,turn:true},{kind:2,p:19,n:28,i:7}]
 s.stock=Array(8).fill(5);s.prices=[4000];s.average=[]
 migrate(s)
 assert.equal(s.stock.length,271)
 assert.equal(s.prices[0],4000)
 assert.deepEqual(s.items.map(total),[0,12,28])
 assert.equal(s.items[1].turn,true)
 assert.equal(s.items[1].kind,1)
 assert.equal(s.items[2].grade,2)
 const copy=structuredClone(s)
 migrate(s)
 assert.deepEqual(s,copy)
})
test('customer purchases the remaining product from the last section',()=>{
 const s=fresh()
 s.items[1]=rack(0,33)
 s.items[1].slots[2]={i:9,n:3}
 tick(s)
 assert.equal(s.items[1].slots[2].n,2)
 assert.equal(s.people[1].pay,s.prices[9])
})

test('all 90 licenses require sequential payment and unlock exactly their products',()=>{
 const s=fresh()
 assert.equal(new Set(categories.flatMap(products)).size,goods.length)
 assert.equal(goods.filter((_,j)=>licensed(s,j)).length,3)
 assert.throws(()=>act(s,{type:'permit',i:1,n:1}))
 assert.throws(()=>act(s,{type:'assign',i:1,n:4}))
 s.sales=40000;s.cash=1e11
 for(const i of categories){
  for(let n=1;n<=6;n++){
   const group=products(i).filter(j=>tierOf(j)===n)
   assert.ok([3,4].includes(group.length))
   if(i===0&&n===1)continue
   const before=s.cash
   assert.throws(()=>act(s,{type:'permit',i,n:n+1}))
   assert.throws(()=>act(s,{type:'buy',i:group[0],n:5}))
   act(s,{type:'permit',i,n})
   assert.throws(()=>act(s,{type:'permit',i,n}))
   assert.equal(s.cash,before-feeFor(i,n))
   assert.ok(group.every(j=>licensed(s,j)))
  }
 }
 assert.equal(goods.every((_,j)=>licensed(s,j)),true)
})
test('no funds and no license cannot be bypassed by staff',()=>{
 const s=fresh()
 s.cash=1000;s.sales=100
 assert.throws(()=>act(s,{type:'permit',i:5,n:1}))
 assert.equal(s.cash,1000)
 s.cash=500000;s.staff[2]=true;s.t=9
 s.items[1].slots[0]={i:4,n:0}
 tick(s)
 assert.equal(s.stock[4],0)
})
test('v2 mixed freezer and old product access survive migration',()=>{
 const s=fresh()
 s.schema=2;delete s.permits;s.sales=4*24**2
 s.items.push(rack(9,0,44,5))
 migrate(s)
 assert.ok(goods.slice(0,60).every((_,i)=>licensed(s,i)))
 assert.ok(s.items[3].legacySeafood)
 assert.equal(total(s.items[3]),5)
 assert.equal(s.cash,500000)
})
