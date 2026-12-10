import test from 'node:test'
import assert from 'node:assert/strict'
import Fastify from 'fastify'
import {createMlCheckout} from '../src/web/mlCheckout.js'
import {registerShopRoutes} from '../src/web/shopRoutes.js'

for (const scenario of ['sandbox success','live-mode mock refund','timeout with accepted order']) test(scenario,async t=>{
  const sandbox = scenario !== 'live-mode mock refund'
  const timeout = scenario.startsWith('timeout')
  const app=Fastify()
  t.after(()=>app.close())
  const phone='62800000000', variant='Mobile Legends', account='123 (456)'
  const token='a'.repeat(36)
  const records=new Map()
  const config={margin:10,voucher:'HEMAT',discount:50}
  const profile={saldo:2000}
  let calls=0, response
  const db={collection(name){
    return {
      async findOne(q){
        if(name==='settings')return q._id==='melo_ml_pricing'?config:{baseline:['SKU']}
        if(name==='profile_aliases')return {lid:'test'}
        const item=records.get(q._id)
        if(!item || (q.phone && q.phone!==item.phone) || (q.status && !q.status.$in.includes(item.status)))return null
        return structuredClone(item)
      },
      async insertOne(data){records.set(data._id,structuredClone(data))},
      async updateOne(q,update){
        const item=name==='profiles'?profile:records.get(q._id)
        Object.assign(item,update.$set)
        for(const [k,v] of Object.entries(update.$inc||{}))item[k]+=v
        return {modifiedCount:1,matchedCount:1}
      },
      async findOneAndUpdate(q){return this.findOne(q)}
    }
  }}
  records.set('nickname:'+token,{variant,account,region:'ID',nickname:'Tester',expires:new Date(Date.now()+60000)})
  const provider={configured:true,sandbox,services:async()=>[{game:variant,name:'5 Diamonds',code:'SKU',price:1000,status:'active',simple:true,region:'ID'}],
    balance:async()=>({h2h_balance:5000}),
    order:async(sku,id,zone,ref,max)=>{
      calls++
      assert.equal(ref.length,64)
      assert.deepEqual([sku,id,zone,max],['SKU','123','456',1000])
      response={id:'abc',sku_code:sku,buyer_trx_id:ref,is_sandbox:sandbox,status:'processing'}
      if (timeout) throw new Error('timeout')
      return response
    },
    status:async ref=>{assert.equal(ref,response.buyer_trx_id);return {...response,status:sandbox?'success':'failed'}}
  }
  const ml=createMlCheckout({startSession:()=>({withTransaction:fn=>fn(),endSession:()=>{}})},db,{},provider)
  registerShopRoutes(app,async()=>[],{identity:async key=>key,orders:db.collection('orders'),quota:async()=>true,profile:async()=>profile},undefined,null,ml)
  const req=(url,payload,user=phone)=>app.inject({method:payload?'POST':'GET',url,payload,headers:{host:'example.org',origin:'https://example.org',cookie:'shop_session='+user+'; shop_nickname='+token}})
  const selection=await req('/shop?game=ml&variant=Mobile%20Legends')
  assert.match(selection.body,/class="checkout-bar"/)
  const draft=await req('/shop/order',{game:'ml',account,variant,pack:'SKU:1100'})
  const url=draft.headers.location
  assert.match(url,/^\/shop\/checkout/)
  const id=url.split('=')[1]
  assert.match((await req(url)).body,/Rp1.100/)
  assert.match((await req('/shop/voucher',{id,voucher:'BAD'})).headers.location,/ml_voucher/)
  await req('/shop/voucher',{id,voucher:'hemat'})
  assert.match((await req(url)).body,/Rp1.050/)
  assert.match((await req('/shop/buy',{id,version:'1'})).headers.location,/ml_changed/)
  assert.equal(calls,0)
  assert.equal(profile.saldo,2000)
  config.discount=60
  assert.match((await req('/shop/buy',{id,version:'2'})).headers.location,/ml_changed/)
  assert.equal(profile.saldo,2000)
  config.discount=50
  const buy=()=>req('/shop/buy',{id,version:'2'})
  const receipt=(await buy()).headers.location
  assert.match(receipt,/^\/shop\/receipt/)
  assert.match((await req(receipt)).body,timeout?/Simulasi berhasil/:/Sedang diproses/)
  assert.equal((await req(receipt,undefined,'other')).statusCode,404)
  assert.equal((await buy()).headers.location,receipt)
  assert.equal(calls,1)
  assert.equal(profile.saldo,sandbox?2000:950)
  const key=ml.orderId(phone,id)
  await ml.refresh(key)
  await ml.refresh(key)
  assert.match((await req(receipt)).body,sandbox?/Simulasi berhasil/:/Saldo dikembalikan/)
  assert.equal(profile.saldo,2000)
})
