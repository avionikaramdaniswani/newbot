import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createShop} from '../src/core/shop.js'

const code=readFileSync(new URL('../src/web/tycoon/play.js',import.meta.url),'utf8')
  .split('\n').slice(1).join('\n').split('start().catch')[0]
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
test('Blueprint keeps the strongest parts and migrates only once',()=>simulate(`
  state.pcs.push([3,0,2,0],[1,4,0,1])
  migrateFleet()
  migrateFleet()
  assert.deepEqual(state.blueprint,[3,4,2,1])
  assert.equal(state.units,3)
  assert.equal(production(0),15)
  assert.equal(production(1),9)
  assert.equal(production(2),6)
  assert.equal(production(3),21)
  assert.equal(purchase('add'),false)
`))
test('Buying a PC before or after upgrading costs the same',()=>simulate(`
  migrateFleet()
  assert.equal(newPcCost(),800)
  assert.ok(!purchase('install'))
  assert.equal(state.blueprint[0],0)
  state.cash=890
  assert.ok(purchase('install'))
  assert.equal(newPcCost(),845)
  assert.ok(purchase('add'))
  assert.equal(state.cash,0)
  assert.equal(production(0),4)
  assert.equal(offer().cost,2*costAt(0,1))
`))
test('Blueprint respects all chapter caps and charges every unit',()=>simulate(`
  migrateFleet()
  state.units=3
  step=100
  for(let room=0;room<14;room++){
    state.room=room
    state.tier=room?milestones[room-1][1]-1:0
    assert.equal(cap(),room===13?99:room*7+6)
    for(component=0;component<4;component++){
      const plan=offer()
      state.cash=plan.cost
      assert.ok(purchase('install'))
      assert.equal(state.blueprint[component],cap())
      assert.equal(state.cash,0)
      assert.equal(purchase('install'),false)
    }
  }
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
  migrateFleet()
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
  state.resources.fill(1e13)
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
  assert.ok(!jobAction(0,false))
  state.resources.fill(5000)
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
  migrateFleet()
  state.staff=0
  state.products=products.map(()=>0)
  state.cash=1000000
  assert.ok(invest(false,0))
  assert.equal(production(0),1.2)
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
