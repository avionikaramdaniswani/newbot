import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,step,stats} from '../src/web/rpg/game.js'
import {createShop} from '../src/core/shop.js'

test('Five encounters, unique rewards, boss loot and a harder replay',()=>{
  let s=fresh()
  for(let floor=0;floor<5;floor++){
    assert.equal(s.floor,floor)
    assert.ok(step(s,'start'))
    while(s.phase==='fight'){
      if(s.hp<60 && s.potions)step(s,'heal')
      step(s,s.cd?'hit':'skill')
    }
    assert.equal(s.phase,'chest')
    s=JSON.parse(JSON.stringify(s))
    assert.ok(step(s,'open',null,()=>0.9))
    assert.equal(step(s,'open'),false)
    if(floor===4)assert.ok(s.bag.at(-1).rank>=2)
    step(s,'equip',s.serial)
    assert.equal(step(s,'sell',s.serial),false)
    assert.ok(step(s,'upgrade',1))
    step(s,'next')
  }
  assert.equal(s.run,2)
  assert.ok(stats(s).enemy>50)
})
test('Defeat, cooldown, retry and inventory limits',()=>{
  const s=fresh()
  s.floor=4
  step(s,'start')
  step(s,'skill')
  assert.equal(step(s,'skill'),false)
  while(s.phase==='fight')step(s,'hit')
  assert.equal(s.phase,'dead')
  assert.ok(step(s,'start'))
  assert.equal(s.hp,100)
  assert.equal(step(s,'upgrade',1),false)
  s.phase='chest'
  for(let id=2;id<=32;id++)s.bag.push({...s.bag[0],id})
  assert.equal(step(s,'open'),false)
})
test('Group request keeps RPG access private',async()=>{
  const shop=createShop({getPublicUrl:()=> 'https://example.com',issueRpg:()=> 'private'})
  const sent=[]
  await shop.open({sendMessage:(to,data)=>sent.push({to,data})},{key:{remoteJid:'room@g.us',participant:'1@lid',participantAlt:'2@s.whatsapp.net'}},()=>true,false,false,true)
  assert.equal(sent[0].to,'2@s.whatsapp.net')
  assert.equal(sent[0].data.nativeFlow[0].url,'https://example.com/rpg#private')
  assert.ok(!JSON.stringify(sent[1]).includes('private'))
})
