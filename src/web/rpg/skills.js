import {heroes} from './heroes.js?v=tower2'

export const official=heroes.filter(h=>h.pack)
export const roster=Object.fromEntries(official.map(h=>[h.name,h]))
export const names=official.slice(0,5).map(h=>h.name)
export const base={Tank:[1.45,.8],Fighter:[1,1.25],Archer:[.85,1.1],Mage:[.8,1.3],Healer:[.9,.9]}
export const skills={
  Bram:[['Shield Bash','90% ATK. Peluang 30% memancing target selama 2 giliran.'],['Iron Body','Damage masuk berkurang 15%.'],['Fortress of Earth','Semua rekan mendapat perisai 20% HP maks. Bram dan pengurangan damage 20% selama 2 giliran.']],
  Zuri:[['Flame Slash','110% ATK. Peluang 35% membakar target selama 2 giliran, 25% ATK per giliran.'],['Burning Spirit','Damage serangan naik 25% pada target terbakar.'],['Crimson Inferno','280% ATK pada musuh terdepan dan 140% pada lawan lainnya.']],
  Ivo:[['Ice Arrow','100% ATK dan 1 lapis Frost.'],['Frost Arrow','3 lapis Frost membekukan lawan selama 1 giliran.'],['Frozen Barrage','220% ATK ke semua lawan. Peluang Freeze 60% per target.']],
  Veya:[['Shadow Strike','120% ATK ke musuh dengan HP terendah.'],['Soul Harvest','Setiap eliminasi memberi 15 MP dan 5% ATK hingga 5 lapis dalam satu pertempuran.'],['Eternal Eclipse','380% ATK ke semua lawan. Eksekusi jika HP tersisa di bawah 20%, kecuali bos.']],
  Lumi:[['Radiant Blade','Dua tebasan, masing-masing 60% ATK.'],['Solar Blessing','Peluang kritis +20%. Setiap kritis memberi 10 MP.'],['Dawn of Eternity','500% ATK pada target utama dan 200% ke lainnya. Jika target utama gugur, lanjutkan satu serangan dasar.']],
  Neris:[['Shell Strike','90% ATK dan perisai diri 5% HP maks.'],['Ocean Heart','Pulihkan 5% HP maks. saat giliran dimulai.'],['Leviathan Wave','250% ATK ke semua musuh, turunkan ATK mereka 30% selama 2 giliran dan pulihkan 20% HP maks. sendiri.']],
  Sylva:[['Wind Piercer','110% ATK, abaikan 20% DEF target.'],['Eagle Eye','Serangan beruntun ke target sama mendapat +8% damage per lapis, maks. 5.'],['Thousand Feathers','8 panah acak, masing-masing 85% ATK.']],
  Raigor:[['Chain Lightning','100% ATK dan pantulan 60% ke musuh kedua.'],['Static Charge','Setiap 3 serangan, semua lawan menerima petir 80% ATK.'],['Wrath of Thunder','420% ATK ke seluruh musuh. Peluang Stun 40% per target.']],
  Amara:[['Lotus Bloom','Pulihkan 100% ATK ke rekan dengan persentase HP terendah. Serang jika semua sehat.'],['Sacred Lotus','Target penyembuhan memulihkan 5% HP maks. selama 2 giliran.'],['Miracle of Life','Pulihkan tim sebesar 250% ATK. Bangkitkan satu rekan dengan 35% HP maks.']]
}
export const bonuses=[
  ['Affinity',2,5,0],['Unity',3,10,0],['Dominion',4,15,0],['Monarchy',5,20,0],['Harmony',5,8,5]
]
export function resonance(elements){
  const unique=[...new Set(elements)]
  const element=unique.sort((a,b)=>elements.filter(x=>x===b).length-elements.filter(x=>x===a).length)[0]
  const count=elements.filter(x=>x===element).length
  const [name,,power,defense]=bonuses[unique.length===5?4:count-2]||['',0,0,0]
  return {name,power,defense,element:count>1?element:null}
}
export function team(s){
  return s.lineup.slice(0,s.activeCount)
}
export function bonus(s){return resonance(team(s).map(n=>roster[n].element))}
export function resolve(s,p,random){
  const all=[...s.party,...s.mobs]
  while(!all[s.cursor]?.hp)s.cursor=(s.cursor+1)%all.length
  const from=s.cursor
  s.cursor=(from+1)%all.length
  const a=all[from],name=s.lineup[from],ult=from<5&&a.energy>=100
  const living=()=>s.mobs.filter(m=>m.hp)
  const allies=()=>s.party.filter(h=>h.hp)
  const hits=[]
  const skill=name?s.heroes[name].skills:[1,1,1]
  const passive=1+.06*(skill[1]-1)
  const scale=1+.08*(skill[ult?2:0]-1)
  const strength=n=>1+.06*(s.heroes[n].skills[1]-1)
  function record(target,amount,kind,crit=false){
    hits.push({to:all.indexOf(target),amount,kind,crit,remaining:target.hp})
  }
  function result(main=hits[0]){
    return {from,ult,hits,...main,heal:['heal','shield','revive'].includes(main.kind)}
  }
  function heal(t,n,lotus=false){
    const amount=Math.min(t.max-t.hp,Math.round(n))
    t.hp+=amount
    if(lotus){t.regen=2;t.regenRate=.05*passive}
    record(t,amount,'heal')
  }
  function shield(t,n){
    t.shield=Math.max(t.shield||0,Math.round(n))
    record(t,t.shield,'shield')
  }
  if(from>=5){
    if(a.burn){
      a.burn--
      const damage=Math.min(a.hp,a.fire)
      a.hp-=damage
      record(a,damage,'burn')
      if(!a.hp)return result()
    }
    if(a.skip){
      a.skip=false
      record(a,0,'skip')
      return result(hits.at(-1))
    }
    const t=a.taunt&&s.party[a.bait]?.hp?s.party[a.bait]:allies()[0]
    if(a.taunt)a.taunt--
    const victim=s.lineup[all.indexOf(t)]
    const critical=random()<(a.crit||0)
    const raw=Math.max(2,a.atk*(a.weak?.7:1)*(critical?1.5:1)-p[victim].defense)
    if(a.weak)a.weak--
    const dmg=Math.round(raw*(victim==='Bram'?1-.15*strength(victim):1)*(t.guard?.8:1))
    const absorbed=Math.min(t.shield||0,dmg)
    t.shield=(t.shield||0)-absorbed
    const amount=Math.min(t.hp,dmg-absorbed)
    t.hp-=amount
    t.energy=Math.min(100,t.energy+5)
    record(t,amount,'damage',critical)
    return result(hits.at(-1))
  }
  if(a.guard&&!--a.guard)a.shield=0
  if(a.regen){a.regen--;heal(a,(a.regenRate||.05)*a.max)}
  if(name==='Neris')heal(a,.05*passive*a.max)
  const first=hits.length
  a.energy=ult?0:Math.min(100,a.energy+20)
  const atk=p[name].attack*scale*(1+(a.souls||0)*.05*passive)
  const enemies=living(),front=enemies[0]
  function strike(t,mult){
    if(!t?.hp)return
    const crit=random()<p[name].critical
    if(crit&&name==='Lumi')a.energy=Math.min(100,a.energy+10)
    if(name==='Zuri'&&t.burn)mult*=1+.25*passive
    if(name==='Sylva'){
      const id=all.indexOf(t)
      a.focus=a.last===id?Math.min(5,(a.focus||0)+1):0
      a.last=id
      mult*=1+a.focus*.08*passive
    }
    const def=(t.def||0)*(name==='Sylva'&&!ult?.8:1)
    let amount=Math.min(t.hp,Math.max(1,Math.round(atk*mult*(crit?p[name].multiplier:1)-def)))
    if(name==='Veya'&&ult&&t.art!==7&&t.hp-amount<t.max*.2)amount=t.hp
    t.hp-=amount
    if(!t.hp&&name==='Veya'){
      a.souls=Math.min(5,(a.souls||0)+1)
      a.energy=Math.min(100,a.energy+15)
    }
    record(t,amount,'damage',crit)
  }
  function freeze(t,chance){
    if(random()<chance*(1-(t.resist||0)))t.skip=true
  }
  switch(name){
    case 'Bram':
      if(ult)for(const h of allies()){shield(h,.2*scale*a.max);h.guard=2}
      else {strike(front,.9);if(random()<.3){front.bait=from;front.taunt=2}}
      break
    case 'Zuri':
      if(ult)enemies.forEach((t,i)=>strike(t,i?1.4:2.8))
      else {strike(front,1.1);if(random()<.35){front.burn=2;front.fire=Math.round(atk*.25)}}
      break
    case 'Ivo':
      if(ult)for(const t of enemies){strike(t,2.2);freeze(t,.6)}
      else {
        strike(front,1)
        front.frost=(front.frost||0)+1
        if(skill[1]>1&&random()<.04*(skill[1]-1))front.frost++
        if(front.frost>=3){front.frost=0;freeze(front,1)}
      }
      break
    case 'Veya':
      if(ult)enemies.forEach(t=>strike(t,3.8))
      else strike(enemies.sort((x,y)=>x.hp-y.hp)[0],1.2)
      break
    case 'Lumi':
      if(ult)enemies.forEach((t,i)=>strike(t,i?2:5))
      if(!ult||!front.hp){const t=living()[0];strike(t,.6);strike(t,.6)}
      break
    case 'Neris':
      if(ult){for(const t of enemies){strike(t,2.5);t.weak=2}heal(a,.2*a.max)}
      else {strike(front,.9);shield(a,.05*a.max)}
      break
    case 'Sylva':
      if(ult)for(let i=0;i<8&&living().length;i++){
        const targets=living()
        strike(targets[Math.floor(random()*targets.length)],.85)
      }
      else strike(front,1.1)
      break
    case 'Raigor':
      if(ult)for(const t of enemies){strike(t,4.2);freeze(t,.4)}
      else {strike(front,1);strike(enemies[1],.6)}
      a.charge=((a.charge||0)+1)%3
      if(!a.charge)living().forEach(t=>strike(t,.8*passive))
      break
    case 'Amara': {
      const sorted=allies().sort((x,y)=>x.hp/x.max-y.hp/y.max)
      if(ult){
        sorted.forEach(t=>heal(t,atk*2.5,true))
        const dead=s.party.find((t,i)=>!t.hp&&i<s.activeCount)
        if(dead){dead.hp=Math.round(dead.max*.35);dead.regen=2;record(dead,dead.hp,'revive')}
      }else if(sorted[0].hp<sorted[0].max)heal(sorted[0],atk,true)
      else strike(front,1)
      break
    }
  }
  return result(hits[first])
}
