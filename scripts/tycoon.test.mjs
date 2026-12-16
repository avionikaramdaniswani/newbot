import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createShop} from '../src/core/shop.js'

const code=readFileSync(new URL('../src/web/tycoon/metrics.js',import.meta.url),'utf8').split('export {')[0].replace('export function','function')+readFileSync(new URL('../src/web/tycoon/play.js',import.meta.url),'utf8')
  .split('\n').slice(2).join('\n').split('start().catch')[0]
function simulate(actions){
  runInNewContext(code+`
    state={pcs:[[0,0,0,0]],cash:0,room:0,tier:0,rig:0,resources:[0,0,0,0]}
    ${actions}`,{assert,document:{querySelector:()=>({open:true})},location:{hash:''},sessionStorage:{getItem(){}}})
}
test('All eight releases require every stat and cash, preserve stats and ignore PC power',()=>simulate(`
  for(const target of targets){
    state.cash=target[4]-1
    state.resources=target.slice(0,4)
    assert.ok(!act('release'))
    state.cash++
    for(let i=0;i<4;i++){
      state.resources[i]--
      assert.ok(!act('release'))
      state.resources[i]++
    }
    assert.ok(act('release'))
    assert.equal(state.cash,0)
    assert.deepEqual(state.resources,target.slice(0,4))
  }
  assert.equal(state.tier,8)
  assert.ok(!act('release'))
`))
test('Old fleets become one PC, credit extra units once and keep released models',()=>simulate(`
  state.pcs.push([3,0,2,0],[1,4,0,1])
  singlePC(state)
  assert.deepEqual(state.blueprint,[124,149,100,75])
  const after=JSON.stringify(state)
  singlePC(state)
  assert.equal(JSON.stringify(state),after)
  assert.ok(!('units' in state || 'pcs' in state))
  state={room:13,tier:8,units:64,pcVersion:2,blueprint:[99,99,99,99],resources:[0,0,0,0]}
  singlePC(state)
  assert.deepEqual(state.blueprint,[2799,2799,2799,2799])
  assert.equal(score(0),80)
`))
test('Batch upgrades cost exactly the sum of individual levels',()=>simulate(`
  singlePC(state)
  step=100
  assert.ok(!purchase())
  assert.equal(state.blueprint[0],0)
  state.cash=Array.from({length:100},(_,r)=>costAt(0,r)).reduce((a,b)=>a+b)
  assert.ok(purchase())
  assert.equal(state.cash,0)
  assert.equal(state.blueprint[0],100)
  assert.equal(production(1),1)
`))
test('All four components grow at every level across 14 chapters',()=>simulate(`
  singlePC(state)
  step=Infinity
  for(let room=0;room<14;room++){
    state.room=room
    state.tier=room?milestones[room-1][1]-1:0
    assert.equal(cap(),(room+1)*200-1)
    for(component=0;component<4;component++){
      const plan=offer()
      assert.ok(Number.isSafeInteger(plan.cost))
      state.cash=plan.cost
      assert.ok(purchase())
      assert.equal(state.blueprint[component],cap())
      assert.equal(state.cash,0)
      assert.equal(purchase(),false)
      assert.ok(!partName(component,cap()).includes('Infinity'))
    }
  }
  for(let i=1;i<=maxRank;i++) assert.ok(output(i)>output(i-1))
`))
test('Group command keeps the session private even on button failure',async()=>{
  const sent=[]
  const player='123@s.whatsapp.net'
  const shop=createShop({getPublicUrl:()=>'https://example.org',issueTycoon:id=>{
    assert.equal(id,player)
    return 'private-token'
  }})
  await shop.open({async sendMessage(to,body){
    if(body.nativeFlow) throw Error()
    sent.push([to,body.text])
  }},{key:{remoteJid:'group@g.us',participant:'12@lid',participantAlt:player}},()=>true,false,true)
  assert.equal(sent[0][0],player)
  assert.match(sent[0][1],/#private-token/)
  assert.equal(sent[1][0],'group@g.us')
  assert.doesNotMatch(sent[1][1],/private-token/)
})
test('Products respect unlocks, stats, cash, server capacity and level 50',()=>simulate(`
  singlePC(state)
  state.products=products.map(()=>0)
  state.skills=[0,0,0,0]
  state.server=1
  state.staff=0
  productIndex=0
  state.cash=120
  assert.ok(!develop())
  state.resources[0]=100
  const before=rate()
  assert.ok(develop())
  assert.equal(state.cash,0)
  assert.ok(rate()>before)
  assert.ok(!develop())
  state.resources.fill(1e14)
  state.cash=1e16
  productIndex=1
  assert.ok(!develop())
  state.tier=8
  for(productIndex=0;productIndex<products.length;productIndex++){
    while(state.products[productIndex]<50) assert.ok(develop())
    assert.ok(!develop())
  }
  assert.equal(users(),100)
  assert.equal(average([0,1,2,3]),100)
  assert.ok(economy().items.every(p=>p.revenue>0))
`))
test('Contracts enforce eligibility, concurrency, timer, persistence and one payout',()=>simulate(`
  initProjects()
  assert.ok(!jobAction(1,false))
  state.resources.fill(1500000)
  assert.ok(jobAction(0,false))
  assert.ok(!jobAction(1,false))
  assert.ok(!jobAction(0,true))
  state=JSON.parse(JSON.stringify(state))
  initProjects()
  state.jobs[0].end=Date.now()
  assert.ok(jobAction(0,true))
  assert.equal(state.cash,100)
  assert.equal(state.reputation,10)
  assert.ok(!jobAction(0,true))
  assert.equal(contract(2).tier,1)
  state.tier=1
  assert.ok(contract(2).ready)
  state.reputation=100
  assert.equal(jobLimit(),2)
  state.reputation=500
  assert.equal(jobLimit(),3)
`))
test('Research, marketing and evolution affect the correct production channels',()=>simulate(`
  initProjects()
  singlePC(state)
  state.staff=0
  state.products=products.map(()=>0)
  state.cash=1000000
  assert.ok(invest(false,0))
  assert.equal(production(0),1.05)
  assert.equal(production(3),1)
  assert.ok(!invest(false,0))
  assert.ok(!invest(true,0))
  state.products[0]=1
  const before=productInfo(0).demand
  for(let i=0;i<5;i++) assert.ok(invest(true,0))
  assert.ok(productInfo(0).demand>before)
  assert.ok(!invest(true,0))
  state.tier=8
  assert.equal(robotBonus(),21)
  assert.ok(act('research'))
  assert.ok(!act('research'))
  assert.equal(state.resources[1],21)
`))
import {officeSnapshot} from '../src/web/tycoonBoard.js'
import {registerTycoon} from '../src/web/tycoonRoutes.js'
import Fastify from 'fastify'

test('Global rankings authenticate, calculate scores and exclude private save fields',async t=>{
  const app=Fastify()
  t.after(()=>app.close())
  const state={name:'Studio',skills:[0,0,0,0],resources:[10,10,10,10],products:Array(11).fill(0),
    marketing:Array(11).fill(0),tech:[0,0,0,0],blueprint:[0,0,0,0],staff:0,server:1,
    rig:0,units:1,tier:0,room:0,reputation:0,cash:100,token:'secret',value:99999999}
  const office=officeSnapshot(state)
  assert.ok(office.value>0 && office.value!==state.value)
  assert.equal(officeSnapshot({...state,room:100}),null)
  const saved={_id:'private@s.whatsapp.net',version:1,state}
  const collection={
    createIndex(){},findOne(){return {player:saved._id}},
    updateOne(_,update){saved.office=update.$set.office},
    find(query){
      if(query.officeVersion) return [saved]
      assert.deepEqual(query,{'office.value':{$gte:0}})
      return {sort(){return this},limit(n){assert.equal(n,100);return this},toArray(){return [saved]}}
    }
  }
  await registerTycoon(app,{collection:()=>collection})
  const req={method:'POST',url:'/aitycoon/save',payload:{board:'value'}}
  assert.equal((await app.inject(req)).statusCode,401)
  const res=await app.inject({...req,headers:{authorization:'Bearer '+'a'.repeat(64)}})
  assert.equal(res.statusCode,200)
  assert.deepEqual(res.json().entries,[{...office,rank:1,self:true}])
  assert.doesNotMatch(res.body,/secret|cash|whatsapp|token|resources|_id/)
})
test('Research caps at +50% and first contract is available immediately',()=>simulate(`
  singlePC(state)
  initProjects()
  state.tech.fill(10)
  assert.equal(production(0),1.5)
  assert.ok(jobAction(0,false))
`))
test('Training migration keeps partial progress and runs once',()=>simulate(`
  state.resources=oldTargets[2].slice(0,4).map((n,i)=>(n+oldTargets[3][i])/2)
  migrateTraining(state)
  migrateTraining(state)
  assert.deepEqual(state.resources,targets[2].slice(0,4).map((n,i)=>(n+targets[3][i])/2))
`))
test('Offline credit stops at eight hours and robot boost stays below 50 percent',()=>simulate(`
  singlePC(state)
  initProjects()
  state.skills=[0,0,0,0]
  state.products=products.map(()=>0)
  state.staff=30
  state.server=1
  state.time=Date.now()-12*3600000
  settle()
  assert.equal(state.resources[0],28800)
  assert.ok(robotBonus()/robotCooldown()<.5)
`))
test('Ten-minute management cycle reaches the last chapter in 12 to 16 days',()=>simulate(`
  state={room:0,tier:0,rig:0,skills:[0,0,0,0],resources:[10,10,10,10],staff:0,
    server:1,cash:250,blueprint:[0,0,0,0],products:products.map(()=>0)}
  initProjects()
  let minutes=0
  while(state.room<13 && minutes<16*1440){
    minutes+=10
    state.cash+=rate()*600
    state.resources=state.resources.map((n,i)=>n+production(i)*(600+robotBonus()))
    if(state.tier<8 && requirements('release').every(([,v,min])=>v>=min)) act('release')
    const [,,server,staff]=milestones[state.room]
    for(const [key,goal] of [['staff',staff],['server',server]]){
      if(state[key]<goal && state.cash>=price(key)) act(key)
    }
    if(state.cash>=price('room') && requirements('room').every(([,v,min])=>v>=min)) act('room')
    for(let i=0;i<4;i++) if(techCost(i)<state.cash*.25) invest(false,i)
    for(productIndex=0;productIndex<products.length;productIndex++){
      const p=productInfo(productIndex)
      if(p.ready && p.cost<state.cash*.08) develop()
    }
    for(step of [100,10,1]) for(component=0;component<4;component++){
      if(offer().cost<=state.cash*.45) purchase()
    }
  }
  assert.equal(state.room,13)
  assert.equal(state.tier,8)
  assert.ok(minutes>=12*1440)
`))
