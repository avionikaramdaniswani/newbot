import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,step,migrate} from '../src/web/rpg/game.js'
import {createShop} from '../src/core/shop.js'

test('Living allies act before enemies, preserving order across reloads',()=>{
  let s=fresh()
  s.best=30
  step(s,'tower')
  s.party[2].hp=0
  s.mobs[0].hp=999
  const order=[]
  for(let i=0;i<7;i++){
    s=migrate(JSON.parse(JSON.stringify(s)))
    order.push(step(s,'turn').from)
  }
  assert.deepEqual(order,[0,1,3,4,5,6,0])
})
test('Healer prioritizes HP ratio, automatic ultimate consumes energy',()=>{
  const s=fresh()
  s.best=30
  step(s,'tower')
  s.cursor=4
  s.party[4].energy=100
  s.party[0].hp=55
  s.party[1].hp=51
  const e=step(s,'turn')
  assert.equal(e.to,0)
  assert.ok(e.heal&&e.ult)
  assert.equal(s.party[4].energy,0)
})
test('Victory skips remaining actions, auto-loots and unlocks a hero',()=>{
  const s=fresh()
  s.stage=4
  s.mobs[0].hp=1
  s.mobs[1].hp=0
  assert.ok(step(s,'turn',null,()=>0).win)
  assert.equal(s.stage,5)
  assert.ok(s.party[2].hp)
  assert.equal(s.cursor,0)
  assert.equal(s.bag.length,2)
  assert.ok(step(s,'equip',2))
  assert.ok(step(s,'upgrade',2))
  assert.equal(step(s,'sell',2),false)
})
test('Tower records cleared waves and returns to campaign after defeat',()=>{
  const s=fresh()
  step(s,'tower')
  s.mobs[0].hp=1
  s.mobs[1].hp=0
  step(s,'turn')
  assert.equal(s.record,1)
  s.party[0].hp=1
  s.party[1].hp=0
  s.cursor=5
  step(s,'turn')
  assert.equal(s.wave,0)
  assert.equal(s.stage,1)
  assert.equal(s.record,1)
})
test('Old save keeps gear and resolves pending chest once',()=>{
  const s=fresh()
  delete s.party
  s.phase='chest'
  migrate(migrate(s))
  assert.equal(s.bag.length,2)
  assert.equal(s.gear[0],1)
  assert.equal(s.stage,2)
})
test('Group request keeps RPG access private',async()=>{
  const shop=createShop({getPublicUrl:()=> 'https://example.com',issueRpg:()=> 'private'})
  const sent=[]
  await shop.open({sendMessage:(to,data)=>sent.push({to,data})},{key:{remoteJid:'room@g.us',participant:'1@lid',participantAlt:'2@s.whatsapp.net'}},()=>true,false,false,true)
  assert.equal(sent[0].to,'2@s.whatsapp.net')
  assert.equal(sent[0].data.nativeFlow[0].url,'https://example.com/rpg#private')
  assert.ok(!JSON.stringify(sent[1]).includes('private'))
})
test('Auto sell respects rank and does not interrupt the next stage',()=>{
  const s=fresh()
  step(s,'filter',0)
  s.mobs[0].hp=1
  s.mobs[1].hp=0
  const rolls=[.5,.1,.9,.1]
  const e=step(s,'turn',null,()=>rolls.shift())
  assert.equal(e.item.sold,true)
  assert.equal(s.bag.length,1)
  assert.equal(s.stage,2)
})
test('Campaign defeat returns to previous stage and keeps unlocked heroes',()=>{
  const s=fresh()
  s.stage=s.best=5
  s.party[0].hp=1
  s.party[1].hp=0
  s.cursor=5
  step(s,'turn')
  assert.equal(s.stage,4)
  assert.ok(s.party[2].hp)
})
