import {heroes} from './heroes.js?v=cards41'

export const official=heroes.filter(h=>h.pack)
export const roster=Object.fromEntries(official.map(h=>[h.name,h]))
export const names=official.slice(0,5).map(h=>h.name)
// Before tier scaling: HP, ATK, DEF, crit %, crit damage %, CP weights
// (basic, passive, ultimate). Weights estimate utility, not actual DPS.
export const base={
  Bram:    [145,10.4,3.2, 8,150,  8,14,14],
  Zuri:    [100,16.2,2,  12,160, 10,10,10],
  Ivo:     [85,14.3,1.7, 12,160,  9,12,12],
  Niko:    [76,17,1.5,   16,165, 10, 9,10],
  Tessa:   [108,15.8,2.2,10,155, 10,11,10],
  Lio:     [82,14.8,1.6, 15,165, 10, 9,10],
  Pip:     [81,16.5,1.6, 11,160, 10, 9,10],
  Mina:    [93,12,1.9,    9,150, 14,10,14],
  Rin:     [78,17.4,1.5, 17,170, 11,10,11],
  Garet:   [142,11.2,2.9,10,155,  9,13,13],
  Faye:    [88,12.6,1.8, 10,150, 14,10,15],
  Renzo:   [99,16.8,2,   14,165, 11,10,11],
  Kira:    [86,15,1.7,   14,165, 10,10,11],
  Oryn:    [152,10,3.2,   8,150,  8,14,15],
  Akari:   [83,16.6,1.6, 15,165, 10,11,12],
  Baldur:  [148,10.6,3.1, 9,155, 10,13,15],
  Noelle:  [95,12.1,2,    8,150, 13,13,15],
  Zephyr:  [82,16.4,1.6, 12,165, 10,10,11],
  Veya:    [80,17.6,1.6, 15,170, 10,12,14],
  Kaizen:  [96,17.2,1.9, 19,175, 11,10,12],
  Elowen:  [86,16.9,1.8, 12,165, 10,13,12],
  Darius:  [87,15.8,1.8, 16,175, 11,11,12],
  Selene:  [85,17.1,1.7, 18,170, 11,12,11],
  Atlas:   [155,11,3.3,   9,155, 10,14,14],
  Ragnar:  [110,16.3,2.2,13,165, 11,12,12],
  Marina:  [82,14.8,1.6, 17,170, 11,11,12],
  Yoru:    [76,17.3,1.5, 20,175, 11,11,12],
  Celia:   [96,12.8,2,   10,155, 14,11,16],
  Ignis:   [77,17.2,1.5, 13,170, 11,11,12],
  Lumi:    [94.3,18.3,2.3,25,175,12,10,13],
  Valen:   [111.4,16.6,3.4,12,160,11,12,12],
  Neris:   [158,11.4,3.5,10,160, 11,14,15],
  Sylva:   [84,15.5,1.7, 17,175, 11,12,12],
  Raigor:  [79,17.8,1.6, 15,175, 11,12,14],
  Amara:   [98,13.6,2.1, 10,155, 14,13,18],
  Elysia:  [85,17.2,1.8, 14,170, 11,12,14],
  Tsukiyo: [81,18,1.6,   21,180, 12,11,13],
  Aureon:  [89,15.9,1.8, 15,170, 11,11,13]
}
export const skills={
  Niko:[['Kunai','100% ATK ke belakang.'],['Ambush','+15% damage saat HP target di atas 70%.'],['Wind Cut','320% ATK ke belakang.']],
  Tessa:[['Chop','110% ATK ke depan.'],['Rock Skin','Perisai diri 20% ATK setiap aksi.'],['Fault Line','240% ATK ke semua musuh.']],
  Lio:[['Volt Sling','95% ATK ke depan.'],['Ricochet','Pantulan 35% ATK ke musuh kedua.'],['Overload','330% ATK ke depan.']],
  Akari:[['Fan Dance','115% ATK ke belakang.'],['Foxfire','Bakar target selama 2 giliran, 25% ATK tiap giliran.'],['Fire Festival','280% ATK dan bakar semua musuh.']],
  Baldur:[['Skull Bash','95% ATK dan pancing musuh depan 1 giliran.'],['Oath','Perisai diri 6% HP maks. tiap aksi.'],['Dark Keep','Perisai tim 18% HP maks. Baldur.']],
  Noelle:[['Snowdrop','Pulihkan 105% ATK ke rekan paling terluka atau serang jika sehat.'],['Fleece','Perisai 35% ATK saat menyembuhkan.'],['Whiteout','Pulihkan tim 180% ATK.']],
  Zephyr:[['Gust','110% ATK ke depan.'],['Draft','Tambahan 30% ATK ke belakang.'],['Cyclone','300% ATK ke semua musuh.']],
  Ragnar:[['Ice Cleave','135% ATK ke depan.'],['Rime','Peluang 25% membekukan setiap target.'],['Avalanche','380% ATK ke depan, 200% ke lainnya.']],
  Marina:[['Broadside','120% ATK ke depan.'],['High Tide','+25% damage selama HP di atas 60%.'],['Salvo','5 tembakan acak, masing-masing 95% ATK.']],
  Yoru:[['Twin Fang','2 tebasan 65% ATK ke HP terendah.'],['Thunder','+25% damage kritis.'],['Oni Rush','5 tebasan 110% ATK ke HP terendah.']],
  Celia:[['Chord','Pulihkan 115% ATK ke rekan paling terluka atau serang jika sehat.'],['Echo','Pulihkan diri 40% ATK tiap aksi.'],['Earth Song','Pulihkan tim 220% ATK.']],
  Ignis:[['Flare','125% ATK ke depan.'],['Cinder','Bakar target 2 giliran, 35% ATK tiap giliran.'],['Eruption','340% ATK dan bakar semua musuh.']],
  Valen:[['Kingsbane','145% ATK ke depan.'],['Blood Pact','Pulihkan 15% damage yang diberikan.'],['Fallen King','470% ATK ke depan, 230% ke lainnya.']],
  Tsukiyo:[['Moon Cut','2 tebasan 70% ATK ke belakang.'],['Cold Edge','+30% damage saat HP target di bawah 50%.'],['Frozen Moonlight','450% ATK ke belakang, 200% ke lainnya. Peluang Freeze 45%.']],
  Aureon:[['Sunshot','130% ATK ke depan.'],['Halo','Tambahan 55% ATK ke musuh dengan HP tertinggi.'],['Crown of Heaven','380% ATK ke semua musuh.']],
  Rin:[['Twin Daggers','Dua tusukan 55% ATK ke musuh terlemah.'],['Ambush','Bonus 20% damage ke target di bawah 50% HP.'],['Nightfall','Empat tusukan 85% ATK.']],
  Garet:[['Hammer Blow','95% ATK ke musuh depan.'],['Molten Plate','Perisai diri 4% HP setiap giliran.'],['Lava Quake','180% ATK ke semua musuh dan tarik perhatian selama 2 giliran.']],
  Faye:[['Petal','Pulihkan 90% ATK ke kawan terluka atau serang.'],['Breeze','Perisai diri 25% ATK setiap giliran.'],['Spring Garden','Pulihkan semua rekan sebesar 170% ATK.']],
  Kaizen:[['Quick Draw','125% ATK ke musuh depan.'],['Spark','Bonus 15% damage saat kritis.'],['Thunder Cut','400% ATK ke depan, 150% ke sisanya.']],
  Elowen:[['Ice Shard','120% ATK ke depan.'],['Chill','Setiap serangan punya 20% peluang membekukan.'],['Whiteout','300% ATK ke seluruh musuh.']],
  Darius:[['Piercing Bolt','120% ATK ke depan.'],['Hawkeye','Abaikan 30% DEF.'],['Siege Shot','Dua tembakan 230% ATK.']],
  Pip:[['Splash','100% ATK ke depan.'],['Ripple','Pantulan 25% ATK ke musuh kedua.'],['High Tide','170% ATK ke semua musuh.']],
  Mina:[['Chime','Pulihkan 80% ATK ke kawan terluka atau serang.'],['Dawn','Pulihkan diri 3% HP per giliran.'],['Morning Bell','Pulihkan dua kawan terlemah sebesar 160% ATK.']],
  Renzo:[['Twin Gale','Dua tebasan 60% ATK.'],['Tailwind','Bonus 10% damage saat HP di atas separuh.'],['Cyclone','230% ATK ke semua musuh.']],
  Kira:[['Fire Arrow','105% ATK ke depan.'],['Ember','30% peluang membakar selama 2 giliran.'],['Fire Rain','190% ATK ke semua musuh.']],
  Oryn:[['Frost Bash','90% ATK ke depan.'],['Permafrost','Perisai diri 5% HP tiap giliran.'],['Glacier Wall','Perisai tim 16% HP Oryn.']],
  Selene:[['Crescent','130% ATK ke target terlemah.'],['Moon Drain','Pulihkan 12% damage sebagai HP.'],['Blood Moon','420% ATK ke target terlemah.']],
  Atlas:[['Stone Fist','110% ATK ke depan.'],['Granite','Perisai diri 6% HP setiap giliran.'],['Earthbreaker','230% ATK ke semua musuh, kurangi ATK mereka selama 2 giliran.']],
  Elysia:[['Starfall','120% ATK ke depan dan 55% ke musuh kedua.'],['Starlight','Serangan ketiga menambah 75% ATK ke semua musuh.'],['Astral Reverie','400% ATK ke semua musuh dan perisai tim 90% ATK.']],

  Bram:[['Shield Bash','90% ATK. Peluang 30% memancing target selama 2 giliran.'],['Iron Body','Damage masuk berkurang 15%.'],['Fortress of Earth','Semua rekan mendapat perisai 20% HP maks. Bram dan pengurangan damage 20% selama 2 giliran.']],
  Zuri:[['Flame Slash','110% ATK. Peluang 35% membakar target selama 2 giliran, 25% ATK per giliran.'],['Burning Spirit','Damage serangan naik 25% pada target terbakar.'],['Crimson Inferno','280% ATK pada musuh terdepan dan 140% pada lawan lainnya.']],
  Ivo:[['Ice Arrow','100% ATK dan 1 lapis Frost.'],['Frost Arrow','3 lapis Frost membekukan lawan selama 1 giliran.'],['Frozen Barrage','220% ATK ke semua lawan. Peluang Freeze 60% per target.']],
  Veya:[['Shadow Strike','120% ATK ke musuh dengan HP terendah.'],['Soul Harvest','Setiap eliminasi memberi 15 MP dan 5% ATK hingga 5 lapis dalam satu pertempuran.'],['Eternal Eclipse','380% ATK ke semua lawan. Eksekusi jika HP tersisa di bawah 20%, kecuali bos.']],
  Lumi:[['Radiant Blade','Dua tebasan, masing-masing 60% ATK.'],['Solar Blessing','Peluang kritis dasar 25%. Setiap kritis memberi 10 MP.'],['Dawn of Eternity','500% ATK pada target utama dan 200% ke lainnya. Jika target utama gugur, lanjutkan satu serangan dasar.']],
  Neris:[['Shell Strike','90% ATK dan perisai diri 5% HP maks.'],['Ocean Heart','Pulihkan 5% HP maks. saat giliran dimulai.'],['Leviathan Wave','250% ATK ke semua musuh, turunkan ATK mereka 30% selama 2 giliran dan pulihkan 20% HP maks. sendiri.']],
  Sylva:[['Wind Piercer','110% ATK, abaikan 20% DEF target.'],['Eagle Eye','Serangan beruntun ke target sama mendapat +8% damage per lapis, maks. 5.'],['Thousand Feathers','8 panah acak, masing-masing 75% ATK.']],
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
export const cardName=id=>id.split('#')[0]
export const selectedCard=(s,name)=>s.selected?.[name]||name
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
  const gear=p[name]?.gear
  function gainMP(t,points,g){
    const value=points*(1+g.mp/100)+(t.mpRemainder||0)
    t.energy=Math.min(100,t.energy+Math.floor(value))
    t.mpRemainder=t.energy===100?0:value%1
  }
  const skill=name?s.heroes[selectedCard(s,name)].skills:[1,1,1]
  const passive=1+.06*(skill[1]-1)
  const scale=1+.08*(skill[ult?2:0]-1)
  const strength=n=>1+.06*(s.heroes[selectedCard(s,n)].skills[1]-1)
  function record(target,amount,kind,crit=false){
    hits.push({to:all.indexOf(target),amount,kind,crit,remaining:target.hp})
  }
  function result(main=hits[0]){
    return {from,ult,hits,...main,heal:['heal','shield','revive'].includes(main.kind)}
  }
  function heal(t,n,lotus=false,amplify=true){
    if(amplify)n*=1+gear.heal/100
    const amount=Math.min(t.max-t.hp,Math.round(n))
    t.hp+=amount
    if(lotus){t.regen=2;t.regenRate=.05*passive*(1+gear.heal/100)}
    record(t,amount,'heal')
  }
  function shield(t,n){
    t.shield=Math.max(t.shield||0,Math.round(n*(1+gear.shield/100)))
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
    const defense=p[victim].gear
    const reduction=1-(victim==='Bram'?1-.15*strength(victim):1)*(t.guard?.8:1)*(1-defense.reduction/100)
    const dmg=Math.round(raw*(1-Math.min(.4,reduction)))
    const absorbed=Math.min(t.shield||0,dmg)
    t.shield=(t.shield||0)-absorbed
    const amount=Math.min(t.hp,dmg-absorbed)
    t.hp-=amount
    gainMP(t,5,defense)
    // Guardian debuff: resistance lowers the chance of losing MP.
    if(a.art===7&&s.wave>=100&&amount>0&&random()<.2*(1-defense.resist/100)){
      t.energy=Math.max(0,t.energy-5)
    }
    record(t,amount,'damage',critical)
    return result(hits.at(-1))
  }
  if(a.guard&&!--a.guard)a.shield=0
  if(a.regen){a.regen--;heal(a,(a.regenRate||.05)*a.max,false,false)}
  if(gear.regen&&a.hp<a.max)heal(a,gear.regen*a.max/100,false,false)
  if(name==='Neris')heal(a,.05*passive*a.max)
  const first=hits.length
  if(ult)a.energy=0
  else gainMP(a,20,gear)
  const atk=p[name].attack*scale*(1+(a.souls||0)*.05*passive)
  const enemies=living(),front=enemies[0]
  function strike(t,mult){
    if(!t?.hp)return
    const crit=random()<p[name].critical
    if(crit&&name==='Lumi')gainMP(a,10,gear)
    if(name==='Niko'&&t.hp>t.max*.7)mult*=1+.15*passive
    if(name==='Marina'&&a.hp>a.max*.6)mult*=1+.25*passive
    if(name==='Tsukiyo'&&t.hp<t.max*.5)mult*=1+.3*passive
    if(name==='Yoru'&&crit)mult*=1+.25*passive
    if(name==='Rin'&&t.hp<t.max*.5)mult*=1+.2*passive
    if(name==='Renzo'&&a.hp>a.max*.5)mult*=1+.1*passive
    if(name==='Kaizen'&&crit)mult*=1+.15*passive
    if(name==='Zuri'&&t.burn)mult*=1+.25*passive
    if(name==='Sylva'){
      const id=all.indexOf(t)
      a.focus=a.last===id?Math.min(5,(a.focus||0)+1):0
      a.last=id
      mult*=1+a.focus*.08*passive
    }
    const innate=name==='Darius'?.3*passive:name==='Sylva'&&!ult?.2:0
    const def=(t.def||0)*(1-Math.min(.5,innate+gear.pierce/100))
    mult*=1+((ult?gear.ult:gear.basic)+(t.art===7?gear.boss:0)+(enemies.length>1?gear.area:0))/100
    let amount=Math.min(t.hp,Math.max(1,Math.round(atk*mult*(crit?p[name].multiplier:1)-def)))
    if(name==='Veya'&&ult&&t.art!==7&&t.hp-amount<t.max*.2)amount=t.hp
    t.hp-=amount
    if(!t.hp&&name==='Veya'){
      a.souls=Math.min(5,(a.souls||0)+1)
      gainMP(a,15,gear)
    }
    record(t,amount,'damage',crit)
    const innateDrain=name==='Valen'?.15*passive:name==='Selene'?.12*passive:0
    const drain=Math.min(.35,innateDrain+(gear.drain+(a.hp<a.max*.4?gear.burst:0))/100)
    if(drain&&a.hp<a.max)heal(a,amount*drain,false,false)
  }
  function freeze(t,chance){
    if(random()<Math.min(1,chance*(1+gear.control/100))*(1-(t.resist||0)))t.skip=true
  }
  const back=enemies.at(-1)
  switch(name){
    case 'Niko':strike(back,ult?3.2:1);break
    case 'Tessa':
      if(ult)enemies.forEach(t=>strike(t,2.4))
      else strike(front,1.1)
      shield(a,atk*.2*passive)
      break
    case 'Lio':
      strike(front,ult?3.3:.95)
      strike(enemies[1],.35*passive)
      break
    case 'Akari':
    case 'Ignis': {
      const fox=name==='Akari'
      for(const t of ult?enemies:[fox?back:front]){
        strike(t,ult?(fox?2.8:3.4):(fox?1.15:1.25))
        t.fire=Math.max(t.burn?t.fire:0,Math.round(atk*(fox?.25:.35)*passive*(1+gear.burn/100)))
        t.burn=2
      }
      break
    }
    case 'Baldur':
      if(ult)allies().forEach(t=>shield(t,a.max*.18*scale))
      else {strike(front,.95);front.bait=from;front.taunt=1}
      shield(a,a.max*.06*passive)
      break
    case 'Noelle':
    case 'Celia': {
      const ice=name==='Noelle'
      const group=allies().sort((x,y)=>x.hp/x.max-y.hp/y.max)
      if(!ult&&group[0].hp===group[0].max)strike(front,1)
      else for(const t of ult?group:group.slice(0,1)){
        heal(t,atk*(ult?(ice?1.8:2.2):(ice?1.05:1.15)))
        if(ice)shield(t,atk*.35*passive)
      }
      if(!ice)heal(a,atk*.4*passive)
      break
    }
    case 'Zephyr':
    case 'Aureon': {
      const sun=name==='Aureon'
      if(ult)enemies.forEach(t=>strike(t,sun?3.8:3))
      else strike(front,sun?1.3:1.1)
      strike(sun?living().sort((x,y)=>y.hp-x.hp)[0]:back,(sun?.55:.3)*passive)
      break
    }
    case 'Ragnar':
    case 'Valen': {
      const ice=name==='Ragnar'
      for(const t of ult?enemies:[front]){
        strike(t,ult?(t===front?(ice?3.8:4.7):(ice?2:2.3)):(ice?1.35:1.45))
        if(ice)freeze(t,.25*passive)
      }
      break
    }
    case 'Marina':
      if(ult)for(let i=0;i<5;i++){
        const targets=living()
        if(!targets.length)break
        strike(targets[Math.floor(random()*targets.length)],.95)
      }
      else strike(front,1.2)
      break
    case 'Yoru':
      for(let i=0;i<(ult?5:2);i++)strike(living().sort((x,y)=>x.hp-y.hp)[0],ult?1.1:.65)
      break
    case 'Tsukiyo':
      if(ult)for(const t of enemies){strike(t,t===back?4.5:2);freeze(t,.45)}
      else {strike(back,.7);strike(back,.7)}
      break
    case 'Rin':
    case 'Selene': {
      const target=enemies.sort((x,y)=>x.hp-y.hp)[0]
      if(name==='Rin')for(let i=0;i<(ult?4:2);i++)strike(target,ult ? .85 : .55)
      else strike(target,ult?4.2:1.3)
      break
    }
    case 'Mina':
    case 'Faye': {
      const fairy=name==='Faye'
      const sorted=allies().sort((x,y)=>x.hp/x.max-y.hp/y.max)
      if(ult)sorted.slice(0,fairy?5:2).forEach(t=>heal(t,atk*(fairy?1.7:1.6)))
      else if(sorted[0].hp<sorted[0].max)heal(sorted[0],atk*(fairy ? .9 : .8))
      else strike(front,1)
      if(fairy)shield(a,p[name].attack*.25*passive)
      else heal(a,a.max*.03*passive)
      break
    }
    case 'Oryn':
    case 'Atlas':
    case 'Garet':
      if(ult&&name==='Oryn')allies().forEach(t=>shield(t,.16*scale*a.max))
      else if(ult)for(const t of enemies){
        strike(t,name==='Atlas'?2.3:1.8)
        if(name==='Atlas')t.weak=2
        else {t.taunt=2;t.bait=from}
      }
      else strike(front,{Garet:.95,Oryn:.9,Atlas:1.1}[name])
      shield(a,a.max*passive*{Garet:.04,Oryn:.05,Atlas:.06}[name])
      break
    case 'Kaizen':
      if(ult)enemies.forEach((t,i)=>strike(t,i?1.5:4))
      else strike(front,1.25)
      break
    case 'Elowen':
    case 'Kira':
      for(const t of ult?enemies:[front]){
        if(name==='Elowen'){strike(t,ult?3:1.2);freeze(t,.2*passive)}
        else {strike(t,ult?1.9:1.05);if(random()<.3*passive){t.burn=2;t.fire=Math.round(atk*.2*(1+gear.burn/100))}}
      }
      break
    case 'Darius':
    case 'Renzo':
      if(ult&&name==='Renzo')enemies.forEach(t=>strike(t,2.3))
      else if(!ult&&name==='Darius')strike(front,1.2)
      else for(let i=0;i<2;i++)strike(living()[0],ult?2.3:.6)
      break
    case 'Pip':
      if(ult)enemies.forEach(t=>strike(t,1.7))
      else strike(front,1)
      strike(enemies[1],.25*passive)
      break
    case 'Elysia':
      if(ult){
        enemies.forEach(t=>strike(t,4))
        allies().forEach(t=>shield(t,atk*.9))
      }else{strike(front,1.2);strike(enemies[1],.55)}
      a.charge=((a.charge||0)+1)%3
      if(!a.charge)living().forEach(t=>strike(t,.75*passive))
      break
    case 'Bram':
      if(ult)for(const h of allies()){shield(h,.2*scale*a.max);h.guard=2}
      else {strike(front,.9);if(random()<.3){front.bait=from;front.taunt=2}}
      break
    case 'Zuri':
      if(ult)enemies.forEach((t,i)=>strike(t,i?1.4:2.8))
      else {strike(front,1.1);if(random()<.35){front.burn=2;front.fire=Math.round(atk*.25*(1+gear.burn/100))}}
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
        strike(targets[Math.floor(random()*targets.length)],.75)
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
