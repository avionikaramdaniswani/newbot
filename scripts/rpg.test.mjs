import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,step,migrate,accountTarget,lockedAt,levelQuote,floorInfo,cost} from '../src/web/rpg/game.js'
import {createShop} from '../src/core/shop.js'

function full(){
  const s=fresh()
  for(const {name} of official)s.heroes[name]??=structuredClone(s.heroes.Bram)
  s.activeCount=5
  for(const [i,n] of s.lineup.entries())s.party[i].hp=s.party[i].max=stats(s,n).max
  return s
}
test('Living allies act before enemies, preserving order across reloads',()=>{
  let s=full()
  s.party[2].hp=0
  s.mobs[0].hp=999
  const order=[]
  for(let i=0;i<7;i++){
    s=migrate(JSON.parse(JSON.stringify(s)))
    order.push(step(s,'turn',null,()=>.9).from)
  }
  assert.deepEqual(order,[0,1,3,4,5,6,0])
})
test('Healer prioritizes HP ratio, automatic ultimate consumes energy',()=>{
  const s=full()
  s.cursor=4
  s.party[4].energy=100
  s.party[0].hp=55
  s.party[1].hp=51
  const e=step(s,'turn')
  assert.equal(e.to,0)
  assert.ok(e.heal&&e.ult)
  assert.equal(s.party[4].energy,0)
})
function clear(s){
  s.cursor=0
  s.mobs.forEach((m,i)=>{m.hp=i?0:1;m.def=0})
  return step(s,'turn',null,()=>.99)
}
test('Level quotes use independent prices and match bulk deductions',()=>{
  const s=fresh()
  Object.assign(s,{gold:100000,exp:100000})
  const one=levelQuote(s,'Bram',1)
  assert.deepEqual([one.needGold,one.need],[112,41])
  const bulk=levelQuote(s,'Bram',10)
  assert.ok(step(s,'level',{name:'Bram',count:10}))
  assert.deepEqual([s.gold,s.exp],[100000-bulk.gold,100000-bulk.exp])
  assert.equal(cost({rank:0,plus:0}),51)
})
test('Every 25th floor pays its bonus once, including bosses',()=>{
  for(const n of [25,50,75,100]){
    const s=fresh(),base=50+4*n+.7*n**1.42
    const expected=n===100?2.05:n===50?1.7:1
    const gold=Math.round(Math.round(base*expected)*(n%50===0?1.2:1))
    s.wave=n
    assert.equal(clear(s).gold,gold+2*Math.round(base))
    s.wave=n
    assert.equal(clear(s).gold,gold)
    assert.equal(s.gold,2*gold+2*Math.round(base))
  }
  assert.equal(floorInfo(24).firstGold,0)
})
test('Veya and scroll awarded only once, repeats grant farming rewards',()=>{
  const s=fresh()
  assert.deepEqual(Object.keys(s.heroes),['Bram','Zuri','Ivo'])
  s.wave=10
  assert.equal(clear(s).win,true)
  assert.equal(s.scrolls,1)
  assert.equal(s.activeCount,4)
  assert.ok(s.heroes.Veya)
  const gold=s.gold
  s.wave=10
  clear(s)
  assert.equal(s.gold,2*gold)
  assert.equal(s.scrolls,1)
})
test('Checkpoint is earned by defeating guardian; recovery steps 35 every three losses',()=>{
  const s=fresh()
  function lose(){
    s.party.forEach((a,i)=>a.hp=i?0:1)
    s.cursor=5
    s.mobs[0].atk=99999
    step(s,'turn')
    return s.wave
  }
  s.wave=100;s.record=99
  assert.equal(lose(),1)
  s.wave=200
  clear(s)
  assert.equal(s.losses,0)
  assert.deepEqual(Array.from({length:9},lose),[200,200,165,165,165,130,130,130,95])
  assert.equal(s.record,200)
  clear(s)
  assert.equal(s.losses,9)
  s.wave=201
  clear(s)
  assert.equal(s.losses,0)
  s.wave=10000
  clear(s)
  assert.equal(s.wave,10001)
})
test('Existing player keeps gear, level, record and active lineup on migration',()=>{
  const s={wave:105,record:104,best:30,level:21,gold:100,gear:[1,null,null,null],bag:[{type:0,id:1,power:10}],lineup:['Bram','Zuri','Ivo','Veya','Lumi']}
  migrate(s)
  assert.equal(s.heroes.Lumi.level,21)
  assert.equal(s.heroes.Zuri.gear[0],1)
  assert.deepEqual([s.wave,s.record,s.gold],[105,104,100])
  assert.deepEqual(migrate(structuredClone(s)),s)
})
test('Group request keeps RPG access private',async()=>{
  const shop=createShop({getPublicUrl:()=> 'https://example.com',issueRpg:()=> 'private'})
  const sent=[]
  await shop.open({sendMessage:(to,data)=>sent.push({to,data})},{key:{remoteJid:'room@g.us',participant:'1@lid',participantAlt:'2@s.whatsapp.net'}},()=>true,false,false,true)
  assert.equal(sent[0].to,'2@s.whatsapp.net')
  assert.equal(sent[0].data.nativeFlow[0].url,'https://example.com/rpg#private')
  assert.ok(!JSON.stringify(sent[1]).includes('private'))
})
test('Hero progression, item exclusivity and forge pity are server enforced',()=>{
  const s=fresh()
  assert.equal(step(s,'level',{name:'Bram',count:1}),false)
  Object.assign(s,{level:8,gold:1e10,exp:1e10,stones:99,crystals:10,books:20})
  assert.ok(step(s,'level',{name:'Bram',count:400}))
  assert.equal(s.heroes.Bram.level,100)
  assert.equal(s.heroes.Ivo.level,1)
  assert.ok(step(s,'skill',{name:'Bram',skill:2}))
  assert.equal(s.heroes.Bram.skills[2],2)
  assert.equal(step(s,'ascend',{name:'Bram'}),false)
  s.heroes.Bram.dupes=1
  migrate(s)
  assert.ok(step(s,'ascend',{name:'Bram',materials:['Bram#1']}))
  assert.equal(step(s,'equip',{name:'Bram',item:1}),false)
  assert.equal(step(s,'sell',1),false)
  assert.ok(step(s,'unequip',{name:'Zuri',item:1}))
  assert.ok(step(s,'equip',{name:'Bram',item:1}))
  s.bag[0].rank=5
  s.gold=1e10
  s.bag[0].plus=25
  for(let i=0;i<5;i++)assert.equal(step(s,'upgrade',1,()=>.999).forged,false)
  assert.equal(step(s,'upgrade',1,()=>.999).forged,true)
  assert.equal(s.bag[0].plus,26)
})
test('Summon consumes scrolls, awards duplicates and guarantees a UR by pull 50',()=>{
  const s=fresh()
  assert.equal(step(s,'summon',1),false)
  s.level=2;s.scrolls=50
  for(let i=0;i<5;i++)step(s,'summon',10,()=>.99)
  assert.equal(s.pity,0)
  assert.equal(s.scrolls,0)
  assert.equal(Object.keys(s.heroes).length,53)
  assert.equal(Object.keys(s.heroes).filter(k=>k.startsWith('Lio#')).length,48)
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
  assert.equal((await call('enter')).wave,1)
  const {default:sharp}=await import('sharp')
  const {equipment}=await import('../src/web/rpg/game.js')
  const {catalog}=await import('../src/web/rpg/gearCatalog.js')
  const gearNames=new Set()
  for(const set of Object.keys(catalog)){
    for(let type=0;type<6;type++){
      const {name,url}=equipment({set,type})
      const icon=await app.inject(url)
      assert.equal(icon.statusCode,200,url)
      assert.equal(icon.headers['content-type'],'image/webp')
      const {width,height,hasAlpha}=await sharp(icon.rawPayload).metadata()
      assert.deepEqual([width,height,hasAlpha],[192,192,true])
      gearNames.add(name)
    }
  }
  assert.equal(gearNames.size,90)
  assert.deepEqual(equipment({id:1,type:0}),equipment({id:1,type:0,plus:15}))
  const unique=new Set()
  const {heroes}=await import('../src/web/rpg/heroes.js')
  const ur=heroes.filter(h=>h.tier==='UR')
  assert.deepEqual(ur.map(h=>[h.name,h.role,h.element]),[
    ['Amara','Healer','Cahaya'],['Lumi','Fighter','Cahaya'],['Sylva','Archer','Angin'],['Raigor','Mage','Petir'],
    ['Neris','Tank','Air'],['Elysia','Mage','Cahaya'],
    ['Valen','Fighter','Kegelapan'],['Tsukiyo','Assassin','Es'],['Aureon','Archer','Cahaya']
  ])
  const manifest=(await app.inject('/rpg/hd/animations.json')).json()
  const compact=(await app.inject('/rpg/hd/Compact/index.json')).json()
  assert.equal(Object.keys(manifest.heroes).length,38)
  for(const hero of heroes.filter(h=>h.pack)){
    if(hero.pack){
      const sheet=await app.inject('/rpg/hd/Compact/'+hero.name+'.webp')
      assert.equal(sheet.statusCode,200)
      assert.equal(sheet.headers['content-type'],'image/webp')
      assert.equal(Object.values(compact.heroes[hero.name]).reduce((n,c)=>n+c.count,0),208)
    }
    if(['Amara','Lumi','Neris','Raigor','Sylva'].includes(hero.name)){
      const pose=await app.inject('/rpg/hd/Detail/'+hero.name+'/battle.webp?v=art42')
      assert.equal(pose.statusCode,200)
      const {width,height,hasAlpha}=await sharp(pose.rawPayload).metadata()
      assert.deepEqual([width,height,hasAlpha],[512,512,true])
    }
    const {battle,detail}=manifest.heroes[hero.name]
    async function checkImage(path,w,h){
      const response=await app.inject('/rpg/hd/'+path)
      assert.equal(response.statusCode,200,path)
      const png=response.rawPayload
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[w,h])
    }
    const thumbnail=await app.inject('/rpg/hd/Detail/'+hero.name+'/portrait-384.webp')
    assert.equal(thumbnail.statusCode,200,hero.name)
    assert.equal((await sharp(thumbnail.rawPayload).metadata()).width,384)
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

test('Hero gallery matches the party and uses 38 official heroes',async()=>{
  const {heroes,tiers}=await import('../src/web/rpg/heroes.js')
  const {names}=await import('../src/web/rpg/game.js')
  assert.deepEqual(names,['Bram','Zuri','Ivo','Veya','Amara'])
  assert.deepEqual(heroes.slice(0,5).map(h=>h.name),names)
  assert.deepEqual(heroes.slice(0,3).map(h=>h.tier),['R','R','R'])
  assert.equal(heroes.length,64)
  assert.equal(new Set(heroes.map(h=>h.name)).size,64)
  assert.equal(new Set(heroes.slice(0,36).map(h=>h.sheet+h.tile)).size,36)
  assert.deepEqual(Object.keys(tiers).map(t=>official.filter(h=>h.tier===t).length),[0,8,10,11,9,0])
  assert.deepEqual(['Fighter','Tank','Archer','Mage','Healer','Assassin'].map(r=>heroes.filter(h=>h.role===r).length),[12,11,10,12,8,11])
  assert.ok(heroes.every(h=>h.lore&&h.title&&h.element))
})

import {bonus,team,resonance,official,resolve} from '../src/web/rpg/skills.js'
import {stats} from '../src/web/rpg/game.js'
test('Resonance counts unlocked slots, never HP or stacked pairs',()=>{
  assert.equal(bonus(fresh()).power,0)
  const s=full()
  s.party[0].hp=0
  assert.equal(bonus(s).name,'Harmony')
  assert.equal(team(s).length,5)
  assert.equal(stats(s,'Zuri').max,108)
  assert.equal(resonance(['Air','Air','Es','Es']).power,5)
  for(let n=2;n<=5;n++)assert.equal(resonance(Array(n).fill('Air')).power,5*(n-1))
})
test('Formation swaps wait for the next wave, reject duplicates, and keep MP by name',()=>{
  const s=full()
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
  assert.equal(s.party[0].max,173) // Lumi, 165 base HP with 5% Affinity
})
test('All official heroes have a basic and an automatic ultimate',()=>{
  for(const h of official){
    const s=full()
    s.lineup=[h.name,...official.map(a=>a.name).filter(n=>n!==h.name).slice(0,4)]

    for(const m of s.mobs)m.hp=m.max=10000
    const go=()=>{s.cursor=0;return resolve(s,stats(s),()=>.9)}
    const basic=go()
    assert.ok(basic.hits.length&&basic.hits.every(x=>Number.isFinite(x.amount)),h.name)
    assert.equal(basic.ult,false)
    assert.equal(s.party[0].energy,20)
    s.party[0].energy=100
    const ult=go()
    assert.equal(ult.ult,true)
    assert.equal(s.party[0].energy,0)
    assert.ok(ult.hits.length&&ult.hits.every(h=>Number.isFinite(h.amount)))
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
  const s=full()
  delete s.heroes
  s.best=30
  migrate(s)
  s.party[0].hp=0
  s.party[2].hp=0
  migrate(s)
  s.cursor=4
  s.party[4].energy=100
  step(s,'turn')
  assert.equal(s.party[0].hp,Math.round(s.party[0].max*.35))
  assert.equal(s.party[2].hp,0)
})
test('Boss scroll, repeat Gems and mixed summon pricing',()=>{
  const s=fresh()
  s.wave=10
  s.mobs.forEach(m=>{m.hp=1;m.def=0})
  s.mobs.length=1
  const e=step(s,'turn',null,()=>0)
  assert.equal(e.scroll,0)
  assert.equal(s.boostItems[0],1)
  assert.equal(s.gems,3)
  s.wave=10
  assert.equal(clear(s).gems,1)
  s.level=2;s.gems=1350;s.scrolls=2
  assert.equal(step(s,'summon',10),false)
  assert.equal(step(s,'summon',{count:10,gems:1350}),false)
  assert.equal(step(s,'summon',{count:10,gems:1080}).pulls.length,10)
  assert.deepEqual([s.scrolls,s.gems],[0,270])
  assert.ok(step(s,'summon',{count:1,gems:150}))
  assert.equal(step(s,'summon',{count:1,gems:150}),false)
})
test('Buffs extend by duration, skip offline gaps, expire and never multiply first-clear bonuses',()=>{
  const s=fresh()
  s.boostItems=[2,1,0,0,0,1]
  const use=i=>step(s,'useScroll',i,Math.random,1000)
  assert.ok(use(0));assert.ok(use(0));assert.ok(use(5))
  assert.equal(use(1),false)
  assert.equal(use(6),false)
  assert.equal(s.buffs[0].ms,3600000)
  s.wave=25
  const e=clear(s),f=floorInfo(25)
  assert.equal(e.gold,Math.floor(f.gold*110/100)+f.firstGold)
  assert.equal(e.exp,Math.floor(f.exp*135/100))
  assert.equal(s.buffs[1].ms,1800000)
  s.buffs[0].ms=500
  step(s,'turn',null,()=>.99,s.lastTurnAt+1000)
  assert.equal(s.buffs[0],null)
  assert.equal(s.buffs[1].ms,1799000)
})
test('Existing tower save gets new wallet without resetting progress',()=>{
  const s=fresh()
  delete s.gems;delete s.boostItems;delete s.buffs
  s.scrolls=7;s.record=123
  migrate(s)
  assert.deepEqual([s.gems,s.scrolls,s.record,s.boostItems.length],[0,7,123,6])
})

test('Haven Pass counts replay wins, rejects repeats and resets Monday at midnight WIB',()=>{
  const s=fresh(),monday=Date.parse('2026-12-07T00:00:00+07:00')
  const act=(action,id,time=monday-1)=>step(s,action,id,()=>.99,time)
  s.record=100
  for(let i=0;i<25;i++){
    s.cursor=0
    s.mobs.forEach((m,j)=>{m.hp=j?0:1;m.def=0})
    const turn=act('turn')
    if(turn.kind==='shield'){
      assert.equal(s.pass.wins,i)
      assert.equal(act('turn').win,true)
    }else assert.equal(turn.win,true)
  }
  assert.equal(s.pass.wins,25)
  const claim={week:s.pass.week,index:0},before=s.stones
  assert.equal(act('claimPass',{...claim,index:1}),false)
  assert.deepEqual(act('claimPass',claim),{claimed:0})
  assert.equal(act('claimPass',claim),false)
  assert.equal(s.stones,before+5)
  act('turn',null,monday)
  assert.equal(s.pass.week,claim.week+1)
  assert.deepEqual(s.pass.claimed,[])
  assert.equal(act('claimPass',claim,monday),false)
})
test('Haven merchant uses the same consumables as boss drops',()=>{
  const s=fresh()
  s.level=6;s.gems=50
  assert.equal(step(s,'buyScroll',6),false)
  assert.deepEqual(step(s,'buyScroll',5),{bought:5})
  assert.equal(s.gems,0)
  assert.equal(step(s,'buyScroll',5),false)
  assert.ok(step(s,'useScroll',5))
  assert.equal(s.buffs[1].tier,2)
})
test('Account advances through replay wins without consuming hero EXP',()=>{
  const s=fresh()
  s.record=300
  for(let wins=1;wins<=175;wins++){
    s.party[0].energy=0
    const e=clear(s)
    assert.equal(e.win,true)
    for(const [action,goal] of Object.entries({summon:10,claimPass:25,upgrade:45,skill:70,buyScroll:100,ascend:175})){
      assert.equal(!lockedAt(s,action),wins>=goal)
    }
  }
  assert.equal(s.level,8)
  assert.equal(s.heroes.Bram.level,1)
  assert.equal(s.xp,0)
  assert.ok(s.exp>0)
})
test('Feature locks are enforced before spending and old players retain access',()=>{
  const s=fresh()
  Object.assign(s,{stones:5,gold:9000,books:20,crystals:20,gems:300,scrolls:10})
  s.heroes.Bram.dupes=10
  const before=structuredClone(s)
  for(const [action,id] of [['summon',1],['buyScroll',1],['upgrade',1],['skill',{name:'Bram',skill:1}],['ascend',{name:'Bram'}]])assert.equal(step(s,action,id),false)
  assert.deepEqual(s,before)
  delete s.previousAccess
  s.level=2;s.xp=50
  migrate(s);migrate(s)
  assert.equal(accountTarget(s),150)
  assert.equal(s.xp,75)
  assert.ok(step(s,'ascend',{name:'Bram',materials:['Bram#1']}))
})

test('EXP scrolls boost both rewards on replayed bosses and carry fractional XP through level-up',()=>{
  for(const [tier,percent] of [110,120,135].entries()){
    const s=fresh()
    s.record=100;s.wave=10;s.xp=95
    s.boostItems[3+tier]=1
    assert.ok(step(s,'useScroll',3+tier))
    const e=clear(s)
    assert.equal(e.accountXP,percent/10)
    assert.equal(s.level,2)
    assert.equal(s.xp,percent/10-5)
    assert.equal(s.exp,Math.floor(floorInfo(10).exp*percent/100))
    assert.equal(e.gold,floorInfo(10).gold)
    s.buffs[1].ms=1
    s.lastTurnAt=Date.now()-1000
    assert.equal(clear(s).accountXP,10)
    assert.equal(s.xp,percent/10+5)
  }
})

test('Limited rotation and 50/50 persist across periods without consuming standard pity',async()=>{
  const {bannerAt,regular}=await import('../src/web/rpg/game.js')
  const s=fresh(), first=Date.parse('2026-12-14T00:00:00+07:00')
  Object.assign(s,{level:2,scrolls:10,limitedScrolls:1,gems:180,pity:49,limitedPity:69})
  const a=bannerAt(first),b=bannerAt(a.end)
  assert.deepEqual([a.name,b.name,bannerAt(b.end).name],['Lumi','Raigor','Amara'])
  assert.deepEqual(regular.filter(h=>h.tier==='UR').map(h=>h.name).sort(),['Neris','Sylva','Valen'])
  const pull=(banner,gems,time,roll)=>step(s,'summon',{count:1,banner,gems},roll,time)
  const miss=pull(a.id,0,first,()=>.95)
  assert.ok(['Neris','Sylva','Valen'].includes(miss.pulls[0].name))
  assert.deepEqual([s.pity,s.limitedPity,s.guaranteed,s.scrolls,s.limitedScrolls],[49,0,true,10,0])
  assert.equal(pull(a.id,180,a.end,()=>0),false)
  assert.equal(s.gems,180)
  assert.ok(step(s,'summon',1,()=>.99))
  assert.equal(s.guaranteed,true)
  assert.equal(pull(b.id,180,a.end,()=>0).pulls[0].name,'Raigor')
  assert.equal(s.guaranteed,false)
  assert.equal(s.gems,0)
})
test('Limited ten pull validates its own currency and pass awards a ticket once',async()=>{
  const {bannerAt}=await import('../src/web/rpg/game.js')
  const s=fresh(), now=Date.now()
  step(s,'turn',null,()=>.9,now)
  s.level=3;s.pass.wins=250;s.gems=1458;s.scrolls=10
  const claim={index:9,week:s.pass.week}
  assert.ok(step(s,'claimPass',claim,()=>0,now))
  assert.equal(step(s,'claimPass',claim,()=>0,now),false)
  assert.equal(s.limitedScrolls,1)
  const banner=bannerAt(now)
  const pull=gems=>step(s,'summon',{count:10,banner:banner.id,gems},()=>0,now)
  assert.equal(pull(0),false)
  const e=pull(1458)
  assert.equal(e.pulls.length,10)
  assert.ok(e.pulls.every(p=>p.name===banner.name))
  assert.deepEqual([s.limitedScrolls,s.gems,s.scrolls],[0,0,13])
})

test('New roster has SR pulls in both banners and Elysia only in Astral Reverie',async()=>{
  const {bannerAt,regular}=await import('../src/web/rpg/game.js')
  const {skills}=await import('../src/web/rpg/skills.js')
  assert.equal(regular.length,32)
  for(const h of official)assert.equal(skills[h.name].length,3,h.name)
  const now=Date.parse('2027-01-25T00:00:00+07:00')
  const b=bannerAt(now)
  assert.equal(b.name,'Elysia')
  const moon=bannerAt(b.end),sun=bannerAt(moon.end)
  assert.deepEqual([moon.name,sun.name,bannerAt(sun.end).name],['Tsukiyo','Aureon','Lumi'])
  assert.ok(!regular.some(h=>[moon.name,sun.name].includes(h.name)))
  assert.ok(!regular.some(h=>h.name==='Elysia'))
  const s=fresh()
  Object.assign(s,{level:2,scrolls:1,limitedScrolls:2})
  for(const id of [1,{count:1,banner:b.id}]){
    const name=step(s,'summon',id,()=>.3,now).pulls[0].name
    assert.equal(official.find(h=>h.name===name).tier,'SR')
  }
  assert.equal(step(s,'summon',{count:1,banner:b.id},()=>0,now).pulls[0].name,'Elysia')
})

test('Karakter separates owned heroes and sorts the complete index independently',async()=>{
  const {heroes,galleryIds}=await import('../src/web/rpg/heroes.js')
  const owned={Niko:{level:10},Valen:{level:1},Tessa:{level:20}}
  const list=opts=>galleryIds(owned,opts).map(i=>heroes[i])
  assert.deepEqual(list().map(h=>h.name),['Valen','Tessa','Niko'])
  const index=list({index:true})
  assert.equal(index.length,38)
  assert.deepEqual([...new Set(index.map(h=>h.tier))],['R','SR','SSR','UR'])
  assert.deepEqual([...new Set(list({index:true,descending:true}).map(h=>h.tier))],['UR','SSR','SR','R'])
  assert.deepEqual(list({index:true,tier:'R',role:'Assassin'}).map(h=>h.name),index.filter(h=>h.tier==='R'&&h.role==='Assassin').map(h=>h.name))
})

test('Individual stats, tier progression and training prices remain independent',()=>{
  const s=fresh()
  s.bag=[]
  s.activeCount=0
  const prices={R:1,SR:1.12,SSR:1.25,UR:1.45}
  const profiles=new Set()
  let previous=0
  for(const tier of Object.keys(prices)){
    const group=official.filter(h=>h.tier===tier)
    let total=0
    for(const {name} of group){
      const h=s.heroes[name]={...s.heroes.Bram,skills:[1,1,1],level:50}
      const p=stats(s,name)
      profiles.add([p.max,p.attack,p.defense,p.critical,p.multiplier].join('/'))
      total+=p.cp
      const cost=Math.ceil(prices[tier]*(15+20*50**1.9))
      const quote=levelQuote(s,name,1)
      assert.equal(quote.needGold,Math.ceil(cost*32/10))
      assert.equal(quote.need,Math.ceil(cost*115/100))
      for(const key of ['level','stars']){
        h[key]++
        assert.ok(stats(s,name).cp>p.cp)
        h[key]--
      }
      for(let i=0;i<3;i++){
        h.skills[i]++
        assert.ok(stats(s,name).cp>p.cp)
        h.skills[i]--
      }
    }
    assert.ok(total/group.length>previous)
    previous=total/group.length
  }
  assert.equal(profiles.size,official.length)
  s.heroes.Lumi.level=s.heroes.Valen.level=1
  const lumi=stats(s,'Lumi'),valen=stats(s,'Valen')
  assert.deepEqual([lumi.max,lumi.attack,lumi.defense,lumi.critical,lumi.multiplier],[165,32,4,.25,1.75])
  assert.deepEqual([valen.max,valen.attack,valen.defense,valen.critical,valen.multiplier],[195,29,6,.12,1.6])
  assert.ok(stats(s,'Kaizen').cp>lumi.cp)
})
test('Tower pressure increases gradually after the introductory floors',()=>{
  for(const n of [1,10,25,100,500,1000,10000]){
    const f=floorInfo(n)
    const hp=58*(2+.175*n+.00085*n*n)*(f.boss?3.6+.32*f.kindIndex:1)
    const atk=(8+.69*n+.0024*n*n)*(f.boss?2+.08*f.kindIndex:1)
    if(n<=25)assert.deepEqual([f.hp,f.atk],[Math.ceil(hp),Math.ceil(atk)])
    else {
      assert.ok(f.hp>hp&&f.hp<=Math.ceil(1.18*hp))
      assert.ok(f.atk>atk&&f.atk<=Math.ceil(1.12*atk))
    }
  }
})

test('Expansion costs 50 more each time and full summons cannot spend currency or pity',async()=>{
  const {slotCost,space}=await import('../src/web/rpg/game.js')
  const s=fresh()
  Object.assign(s,{level:8,gems:40000,scrolls:50})
  s.heroes.Zuri.dupes=99
  migrate(s);migrate(s)
  assert.equal(space(s),0)
  assert.equal(s.overflow.Zuri,2)
  const before=structuredClone(s)
  assert.equal(step(s,'summon',1),false)
  assert.equal(step(s,'expand',0),false)
  assert.deepEqual(s,before)
  for(let i=1;i<=35;i++){
    assert.equal(slotCost(s),50*i)
    assert.ok(step(s,'expand',50*i))
    assert.equal(s.capacity,100+20*i)
  }
  assert.equal(s.gems,8500)
  assert.equal(space(s),698)
  assert.equal(step(s,'expand',1800),false)
  s.heroes.Bram.dupes=697
  migrate(s)
  assert.equal(space(s),1)
  assert.equal(step(s,'summon',10),false)
  assert.equal(s.scrolls,50)
  assert.ok(step(s,'summon',1))
  assert.equal(space(s),0)
})
test('Duplicate cards train independently, only one fights and scheduled cards are protected',()=>{
  const s=fresh()
  Object.assign(s,{level:8,exp:10000,gold:10000,books:10})
  s.heroes.Zuri.dupes=3
  migrate(s)
  const copy='Zuri#1'
  assert.ok(step(s,'level',{name:copy,count:1}))
  assert.ok(step(s,'skill',{name:copy,skill:0}))
  assert.equal(s.heroes.Zuri.level,1)
  assert.equal(s.heroes.Zuri.skills[0],1)
  assert.equal(s.heroes[copy].gear[0],null)
  assert.equal(step(s,'formation',[copy,...s.lineup.slice(1)]),false)
  const next=[...s.lineup]
  next[1]=copy
  assert.ok(step(s,'formation',next))
  assert.equal(step(s,'dismantle',[copy]),false)
  s.mobs[0].hp=1;s.mobs[1].hp=0
  step(s,'turn')
  assert.equal(s.selected.Zuri,copy)
  assert.equal(stats(s).Zuri.max,stats(s,copy).max)
  assert.equal(step(s,'dismantle',['Zuri']),false)
  assert.ok(step(s,'lockCard',{name:'Zuri#2',locked:true}))
  assert.equal(step(s,'dismantle',['Zuri#2','Zuri#3']),false)
  assert.ok(step(s,'lockCard',{name:'Zuri#2',locked:false}))
  assert.equal(step(s,'dismantle',['Zuri#3','Zuri#3']),false)
  assert.equal(step(s,'dismantle',['Zuri#2','Zuri#3']).crystals,2)
})
test('Mixed ascension requires matching hero, tier and stars. Naked max CP uses six stars',async()=>{
  const {maxCP,limits}=await import('../src/web/rpg/game.js')
  const s=fresh()
  s.level=8;s.crystals=40
  s.heroes.Bram.dupes=4
  s.heroes.Ivo.dupes=1
  migrate(s)
  const up=materials=>step(s,'ascend',{name:'Bram',materials})
  assert.equal(up(['Ivo#5']),false)
  assert.ok(up(['Bram#1']))
  assert.equal(up(['Bram#2','Ivo#5']),false)
  s.heroes['Ivo#5'].stars=2
  assert.ok(up(['Bram#2','Ivo#5']))
  assert.equal(s.heroes.Bram.stars,3)
  assert.equal(s.crystals,37)
  for(const {name} of official){
    const [,level,stars]=limits(name)
    assert.equal(stars,6)
    s.activeCount=0
    s.heroes[name]={level,stars,skills:[10,10,10],gear:Array(6).fill(null)}
    assert.equal(maxCP(name),stats(s,name).cp)
  }
})

test('Six-star ascension uses tier-specific crystal costs before consuming any cards',async()=>{
  const {ascensionCost}=await import('../src/web/rpg/game.js')
  assert.deepEqual(['Zuri','Renzo','Kaizen','Lumi'].map(n=>ascensionCost(n,5)),[8,10,12,16])
  const s=fresh()
  s.level=8
  s.heroes.Lumi={...structuredClone(s.heroes.Bram),stars:5,dupes:8}
  migrate(s)
  const id={name:'Lumi',materials:Object.keys(s.heroes).filter(k=>k.startsWith('Lumi#'))}
  s.crystals=15
  assert.equal(step(s,'ascend',id),false)
  s.crystals=16
  assert.ok(step(s,'ascend',id))
  assert.equal(s.crystals,0)
  assert.equal(s.heroes.Lumi.stars,6)
})

test('Painted UR battle poses skip legacy atlases and animate without swapping texture',async()=>{
  const {idle,prepareClip}=await import('../src/web/rpg/combat.js')
  for(const pack of ['Amara','Lumi','Neris','Raigor','Sylva']){
    const sprite={setPosition(x,y){this.y=y;return this},setAngle(a){this.angle=a}}
    const unit={pack,sprite,node:{visible:true},clips:{idle:{fps:15,count:24}}}
    for(const clip of ['idle','attack_1','ultimate','hit','victory'])assert.equal(prepareClip(unit,clip),undefined)
    idle([unit],400)
    assert.ok(sprite.y<0&&Number.isFinite(sprite.angle))
  }
})

import {sets,makeGear,mainStats,gearStats,maxPlus,bonuses as setEffects,subValue,migrateGear} from '../src/web/rpg/gear.js'
test('All 90 items support six rarities, distinct rolls, scaling and cumulative set bonuses',()=>{
  assert.equal(sets.length,15)
  for(const set of sets){
    const pieces=[]
    for(let slot=0;slot<6;slot++){
      for(let rank=0;rank<6;rank++){
        const i=makeGear(slot+1,slot,set,rank,100,()=>.5)
        assert.equal(maxPlus(i),5*(rank+1))
        assert.equal(new Set(i.subs.map(x=>x.key)).size,rank)
        assert.ok(i.subs.every(x=>!(x.key in mainStats(i))))
        const high=makeGear(slot+1,slot,set,rank,1000,()=>.5)
        for(const [k,v] of Object.entries(mainStats(i)))assert.ok(mainStats(high)[k]>v)
        if(!rank)pieces.push(i)
      }
      if(slot%2){
        const group=gearStats(pieces)
        for(const [k,v] of Object.entries(setEffects[set][(slot-1)/2]))assert.ok(group[k]>=v,set+' '+k)
      }
    }
  }
  const split=['blood-reaper','blood-reaper','ocean-guardian','ocean-guardian','arcane-eclipse','arcane-eclipse']
  const g=gearStats(split.map((set,i)=>makeGear(i+1,i,set,0,100,()=>0)))
  assert.equal(g.mp,10)
  assert.ok(g.hp>=10&&g.atk>=8)
  assert.equal(g.drain,0)
})
test('Forge milestones and paid rerolls preserve boosts, reject invalid requests and stop at cap',()=>{
  const s=fresh()
  Object.assign(s,{level:8,gold:1e10,stones:100})
  const item=s.bag[0]=makeGear(1,0,sets[0],1,50,()=>0)
  for(let j=0;j<5;j++)assert.ok(step(s,'upgrade',1,()=>0).forged)
  const old=item.subs[0]
  assert.equal(old.ups,1)
  assert.ok(subValue(old)>old.base)
  assert.equal(step(s,'reroll',{item:1,index:1}),false)
  const gold=s.gold
  assert.ok(step(s,'reroll',{item:1,index:0},()=>0))
  assert.equal(s.gold,gold-cost(item))
  assert.notEqual(item.subs[0].key,old.key)
  assert.equal(item.subs[0].ups,1)
  for(let j=5;j<10;j++)assert.ok(step(s,'upgrade',1,()=>0).forged)
  assert.equal(step(s,'upgrade',1),false)
  s.gold=0
  assert.equal(step(s,'reroll',{item:1,index:0}),false)
})
test('Legacy gear preserves upgrades, base power, owners and safe sell filters exactly once',()=>{
  const s=fresh()
  delete s.gearVersion
  s.sellRank=6
  s.bag=[{id:1,type:0,rank:0,plus:26,power:65,base:20},{id:2,type:2,rank:9,plus:0,power:1000}]
  migrateGear(s,()=>.3)
  assert.equal(s.sellRank,4)
  assert.equal(s.heroes.Zuri.gear[0],1)
  assert.equal(s.bag[0].power,65)
  assert.equal(s.bag[0].subs.reduce((n,x)=>n+x.ups,0),5)
  assert.ok(s.bag.every(i=>i.rank===5&&i.floor>=1))
  const snapshot=structuredClone(s)
  migrate(s)
  assert.deepEqual(s,snapshot)
})
test('Battle applies gear caps, healing, lifesteal, boss damage and MP resistance',()=>{
  const s=fresh()
  const item=s.bag[0]
  item.subs=['crit','critDmg','drain','reduction','mp','boss','resist','pierce'].map(key=>({key,base:500,ups:0}))
  const p=stats(s),g=p.Zuri.gear
  assert.deepEqual([p.Zuri.critical,p.Zuri.multiplier,g.drain,g.reduction,g.mp,g.boss,g.resist,g.pierce],[.85,3.5,35,40,50,80,60,50])
  s.party[1].hp=5
  s.cursor=1
  Object.assign(s.mobs[0],{hp:10000,max:10000,art:7})
  const hit=resolve(s,p,()=>.99)
  assert.equal(hit.amount,Math.round(p.Zuri.attack*1.1*1.8))
  assert.equal(s.party[1].hp,5+Math.round(hit.amount*.35))
  assert.equal(s.party[1].energy,30)
  s.wave=100
  s.party[0].hp=0
  s.cursor=5
  resolve(s,p,()=>.1)
  assert.equal(s.party[1].energy,37)
})

test('Each forge step improves the percentage main stat, including early rings',()=>{
  for(let type=0;type<6;type++)for(let rank=0;rank<6;rank++){
    const item=makeGear(1,type,sets[0],rank,1,()=>0)
    let previous=mainStats(item)
    while(item.plus<maxPlus(item)){
      item.plus++
      const next=mainStats(item)
      for(const key of Object.keys(next))if(!key.startsWith('flat'))assert.ok(next[key]>previous[key])
      previous=next
    }
  }
})

test('Independent gear slots, protected items and atomic sale',()=>{
  const s=fresh()
  s.gems=100000
  const cap=s.capacity
  for(let j=1;j<=35;j++)assert.ok(step(s,'expandGear',50*j))
  assert.equal(s.gearCapacity,800)
  assert.equal(s.capacity,cap)
  assert.equal(step(s,'expandGear',1800),false)
  const a=makeGear(1,0,sets[0],1,50,()=>0)
  const b=makeGear(2,1,sets[0],1,50,()=>0)
  for(const h of Object.values(s.heroes))h.gear.fill(null)
  s.bag=[a,b]
  const batch={ids:[1,2],mode:'recycle',reward:4}
  assert.ok(step(s,'lockGear',{item:1,locked:true}))
  assert.equal(step(s,'sell',1),false)
  assert.equal(step(s,'bulkGear',batch),false)
  assert.ok(step(s,'lockGear',{item:1,locked:false}))
  s.heroes.Bram.gear[0]=1
  assert.equal(step(s,'bulkGear',batch),false)
  s.heroes.Bram.gear[0]=null
  assert.equal(step(s,'bulkGear',{...batch,reward:5}),false)
  assert.equal(s.bag.length,2)
  const before=s.stones
  assert.ok(step(s,'bulkGear',batch))
  assert.equal(s.stones,before+4)
  assert.equal(s.bag.length,0)
})

import {inventoryUI} from '../src/web/rpg/inventory.js'
test('Inventory renders every equipment detail and returns to the scrolled grid',()=>{
  const s=fresh(),scroll={scrollTop:0}
  const root={querySelector:()=>scroll}
  const ui=inventoryUI({root,state:()=>s,portrait:n=>n,rankColor:()=> 'gold',gearPaths:Array(6).fill('M0 0')})
  const click=inv=>ui.click({target:{closest:()=>({dataset:{inv}})}})
  for(const set of sets)for(let rank=0;rank<6;rank++){
    s.bag=Array.from({length:6},(_,slot)=>makeGear(slot+1,slot,set,rank,100,()=>.5))
    ui.open()
    assert.doesNotMatch(root.innerHTML,/undefined|NaN/)
    scroll.scrollTop=72
    for(const i of s.bag){
      click('item:'+i.id)
      assert.match(root.innerHTML,/Stat utama/)
      assert.doesNotMatch(root.innerHTML,/undefined|NaN/)
      click('back')
      assert.equal(scroll.scrollTop,72)
    }
  }
})
