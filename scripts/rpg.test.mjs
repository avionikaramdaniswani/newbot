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
  const rolls=[.5,.5,.1,.9,.1]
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

test('Private RPG session enters Infinite and resumes a turn without resetting',async t=>{
  const {default:Fastify}=await import('fastify')
  const {registerRpg}=await import('../src/web/rpgRoutes.js')
  const app=Fastify()
  t.after(()=>app.close())
  const db={collection(){
    let row
    return {
      async createIndex(){},
      async insertOne(doc){row=doc},
      async findOne(q){return q._id===row?._id?structuredClone(row):null},
      async updateOne(q,change){
        if(change.$set.nicknameKey==='taken')throw Object.assign(Error(),{code:11000,keyPattern:{nicknameKey:1}})
        if(change.$set.profile)Object.assign(row,structuredClone(change.$set))
        else if(row.state.version===q['state.version'])Object.assign(row,structuredClone(change.$set))
        else return {modifiedCount:0}
        return {modifiedCount:1}
      }
    }
  }}
  const issue=await registerRpg(app,db)
  const token=await issue('test@lid')
  async function call(action,version,fields={},code=200){
    const res=await app.inject({method:'POST',url:'/rpg/action',headers:{authorization:'Bearer '+token},payload:{action,version,...fields}})
    assert.equal(res.statusCode,code)
    return res.json()
  }
  assert.equal((await app.inject({method:'POST',url:'/rpg/action',payload:{action:'enter'}})).statusCode,401)
  assert.deepEqual(await call('enter'),{register:true})
  await call('register',null,{nickname:'a!',avatar:2},400)
  await call('register',null,{nickname:'Valid',avatar:5},400)
  const first=await call('register',null,{nickname:'Player_1',avatar:3})
  assert.equal(first.profile.nickname,'Player_1')
  assert.equal(first.profile.avatar,3)
  await call('profile',null,{nickname:'TaKen',avatar:0},409)
  const updated=await call('profile',null,{nickname:'Player_2',avatar:0})
  assert.equal(updated.playerId,first.profile.playerId)
  assert.equal(first.wave,1)
  const hit=await call('turn',first.version)
  const resumed=await call('enter')
  assert.equal(resumed.profile.nickname,'Player_2')
  assert.equal(resumed.cursor,1)
  assert.deepEqual(resumed.mobs,hit.mobs)
  assert.equal(resumed.version,hit.version)
  const chapter=await call('tower',resumed.version)
  assert.equal(chapter.wave,0)
  assert.equal((await call('enter')).wave,1)
  const {default:sharp}=await import('sharp')
  const unique=new Set()
  const {heroes}=await import('../src/web/rpg/heroes.js')
  const ur=heroes.filter(h=>h.tier==='UR')
  assert.deepEqual(ur.map(h=>[h.name,h.role,h.element]),[
    ['Amara','Healer','Cahaya'],['Lumi','Fighter','Cahaya'],['Sylva','Archer','Angin'],['Raigor','Mage','Petir'],
    ['Neris','Tank','Air']
  ])
  const manifest=(await app.inject('/rpg/hd/animations.json')).json()
  const compact=(await app.inject('/rpg/hd/Compact/index.json')).json()
  assert.equal(Object.keys(manifest.heroes).length,9)
  for(const hero of heroes.filter(h=>h.pack)){
    if(hero.pack){
      const sheet=await app.inject('/rpg/hd/Compact/'+hero.name+'.webp')
      assert.equal(sheet.statusCode,200)
      assert.equal(sheet.headers['content-type'],'image/webp')
      assert.equal(Object.values(compact.heroes[hero.name]).reduce((n,c)=>n+c.count,0),208)
    }
    const {battle,detail}=manifest.heroes[hero.name]
    async function checkImage(path,w,h){
      const response=await app.inject('/rpg/hd/'+path)
      assert.equal(response.statusCode,200,path)
      const png=response.rawPayload
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[w,h])
    }
    await checkImage(detail.hero,768,768)
    await checkImage(detail.portrait,1024,1024)
    assert.equal(Object.keys(battle).length,9)
    assert.equal(Object.values(battle).reduce((sum,c)=>sum+c.count,0),208)
    for(const clip of Object.values(battle)){
      const atlas=(await app.inject('/rpg/hd/'+clip.asset)).json()
      const names=new Set()
      for(const page of atlas.textures){
        await checkImage(clip.asset.slice(0,clip.asset.lastIndexOf('/')+1)+page.image,page.size.w,page.size.h)
        for(const f of page.frames){
          assert.equal(f.rotated,false)
          assert.equal(f.sourceSize.w,512)
          names.add(f.filename)
        }
      }
      for(let i=0;i<clip.count;i++)assert.ok(names.has(clip.framePrefix+String(i).padStart(clip.zeroPad,'0')))
    }
  }
  for(let i=5;i<36;i++){
    const response=await app.inject('/rpg/figure/'+i+'.webp')
    assert.equal(response.statusCode,200,'sprite '+i)
    const info=await sharp(response.rawPayload).metadata()
    assert.ok(info.hasAlpha&&info.height===224&&info.width>75,'sprite '+i)
    unique.add(response.rawPayload.toString('base64'))
  }
  assert.equal(unique.size,31)
  assert.equal((await app.inject('/rpg/figure/36.webp')).statusCode,404)
  for(const name of ['actors','party','items']){
    const response=await app.inject('/rpg/'+name+'.webp')
    assert.equal(response.statusCode,200)
    assert.equal(response.headers['content-type'],'image/webp')
    assert.ok(response.rawPayload.length<500000)
  }
})

test('Attack motion cycles use all three styles without consecutive repeats',async()=>{
  const {nextMotion}=await import('../src/web/rpg/combat.js')
  for(const random of [()=>0,()=>.99,Math.random]){
    const unit={}
    const moves=Array.from({length:60},()=>nextMotion(unit,random))
    for(let i=0;i<moves.length;i+=3)assert.equal(new Set(moves.slice(i,i+3)).size,3)
    assert.ok(moves.every((m,i)=>m!==moves[i-1]))
  }
})

test('Kael atlas fits all poses with transparent padding and matching loops',async()=>{
  const {pixels,clips}=await import('../src/web/rpg/kael.js')
  for(const [clip,n] of Object.entries(clips)){
    for(let i=0;i<n;i++){
      const frame=pixels(clip,i)
      assert.equal(frame.length,112*104*4)
      assert.ok(frame.some(x=>x))
      const edge=frame.some((v,j)=>v&&j%4===3&&([0,111].includes(Math.floor(j/4)%112)||j<448||j>=frame.length-448))
      assert.equal(edge,false,clip+i)
    }
  }
})

test('Hero gallery matches the party and uses 36 distinct portrait slots',async()=>{
  const {heroes,tiers}=await import('../src/web/rpg/heroes.js')
  const {names}=await import('../src/web/rpg/game.js')
  assert.deepEqual(names,['Bram','Zuri','Ivo','Veya','Amara'])
  assert.deepEqual(heroes.slice(0,5).map(h=>h.name),names)
  assert.deepEqual(heroes.slice(0,3).map(h=>h.tier),['R','R','R'])
  assert.equal(heroes.length,36)
  assert.equal(new Set(heroes.map(h=>h.name)).size,36)
  assert.equal(new Set(heroes.map(h=>h.sheet+h.tile)).size,36)
  assert.deepEqual(Object.keys(tiers).map(t=>heroes.filter(h=>h.tier===t).length),[8,8,7,6,5,2])
  assert.deepEqual(['Fighter','Tank','Archer','Mage','Healer','Assassin'].map(r=>heroes.filter(h=>h.role===r).length),[7,7,5,7,5,5])
  assert.ok(heroes.every(h=>h.lore&&h.title&&h.element))
})

import {bonus,team,resonance,official,resolve} from '../src/web/rpg/skills.js'
import {stats} from '../src/web/rpg/game.js'
test('Resonance counts unlocked slots, never HP or stacked pairs',()=>{
  const s=fresh()
  assert.equal(bonus(s).power,0)
  s.best=30
  step(s,'tower')
  s.party[0].hp=0
  assert.equal(bonus(s).name,'Harmony')
  assert.equal(team(s).length,5)
  s.bag.push({id:99,power:20})
  s.gear[1]=99
  assert.equal(stats(s).defense,21)
  assert.equal(s.party[1].max,108)
  assert.equal(resonance(['Air','Air','Es','Es']).power,5)
  for(let n=2;n<=5;n++)assert.equal(resonance(Array(n).fill('Air')).power,5*(n-1))
})
test('Formation swaps wait for the next wave, reject duplicates, and keep MP by name',()=>{
  const s=fresh()
  s.best=30
  step(s,'tower')
  assert.equal(step(s,'formation',Array(5).fill('Bram')),false)
  assert.equal(step(s,'formation',['Eira',...s.lineup.slice(1)]),false)
  const next=['Lumi','Bram','Sylva','Raigor','Amara']
  assert.ok(step(s,'formation',next))
  assert.equal(s.lineup[0],'Bram')
  s.mobs[0].hp=1
  s.mobs[1].hp=0
  s.party[0].energy=80
  step(s,'turn')
  assert.deepEqual(s.lineup,next)
  assert.equal(s.party[1].energy,100)
  assert.equal(s.party[0].energy,0)
  assert.equal(bonus(s).name,'Affinity')
  assert.equal(s.party[0].max,105)
})
test('All official heroes have a basic and an automatic ultimate',()=>{
  for(const h of official){
    const s=fresh()
    s.best=30
    s.lineup=[h.name,...official.map(a=>a.name).filter(n=>n!==h.name).slice(0,4)]
    step(s,'tower')
    for(const m of s.mobs)m.hp=m.max=10000
    const go=()=>{s.cursor=0;return resolve(s,stats(s),()=>.9)}
    const basic=go()
    assert.equal(basic.ult,false)
    assert.equal(s.party[0].energy,20)
    s.party[0].energy=100
    const ult=go()
    assert.equal(ult.ult,true)
    assert.equal(s.party[0].energy,0)
    assert.ok(ult.hits.every(h=>Number.isFinite(h.amount)))
    if(h.name==='Sylva')assert.equal(ult.hits.length,8)
    if(h.name==='Lumi')assert.equal(basic.hits.length,2)
    if(h.name==='Bram')assert.ok(s.party.every(a=>a.shield>0))
    if(h.name==='Neris')assert.ok(s.mobs.every(m=>m.weak===2))
  }
})
test('Burn can win on an enemy turn, freeze skips and incoming attacks grant MP',()=>{
  const s=fresh()
  s.cursor=5
  step(s,'turn')
  assert.equal(s.party[0].energy,5)
  s.cursor=5
  s.mobs[0].skip=true
  assert.equal(step(s,'turn').kind,'skip')
  assert.equal(s.party[0].energy,5)
  s.cursor=5
  Object.assign(s.mobs[0],{burn:1,hp:1,fire:10})
  s.mobs[1].hp=0
  assert.equal(step(s,'turn').win,true)
})
test('Legacy save migration preserves damage and Amara revives one fallen ally',()=>{
  const s=fresh()
  s.best=30
  step(s,'tower')
  delete s.lineup
  s.party[0].hp=0
  s.party[2].hp=0
  migrate(s)
  s.cursor=4
  s.party[4].energy=100
  step(s,'turn')
  assert.equal(s.party[0].hp,Math.round(s.party[0].max*.35))
  assert.equal(s.party[2].hp,0)
})
