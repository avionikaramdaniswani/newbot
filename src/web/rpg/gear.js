import {catalog} from './gearCatalog.js?v=gear43'

export const sets=Object.keys(catalog)
export const rarity=['Common','Rare','Epic','Legendary','Mythic','Ancient']
export const thresholds=[1,50,100,250,500,1000]
const weights=[1,1.25,1.55,1.9,2.35,2.9]
export const maxPlus=i=>5*(i.rank+1)
export const labels={
  atk:'ATK',hp:'HP',def:'DEF',crit:'Crit Rate',critDmg:'Crit DMG',drain:'Lifesteal',
  reduction:'Reduksi DMG',heal:'Healing',shield:'Perisai',ult:'DMG Ultimate',
  basic:'DMG Basic',boss:'DMG Boss',mp:'Pemulihan MP',resist:'Resistansi',pierce:'Penetrasi',
  flatAtk:'ATK',flatDef:'DEF',flatHp:'HP',burst:'Lifesteal saat HP < 40%',
  control:'Peluang Freeze/Stun',burn:'DMG Burn',regen:'Regenerasi HP',area:'DMG multi-target'
}
// Percentage points; flat bonuses are added before scaling.
const rolls={atk:4,hp:5,def:5,crit:3,critDmg:7,drain:2,reduction:2,heal:5,shield:5,ult:5,basic:4,boss:6,mp:4,resist:5,pierce:4}
const caps={drain:35,reduction:40,pierce:50,mp:50,resist:60,boss:80}
export const bonuses={
  'crimson-fang':[{atk:8},{basic:15},{pierce:20}],
  'blood-reaper':[{atk:8},{drain:12},{burst:15}],
  thunderlord:[{critDmg:15},{crit:8},{critDmg:35}],
  'shadow-phantom':[{crit:6},{pierce:12},{crit:15}],
  'dragon-slayer':[{boss:10},{atk:10},{boss:30}],
  'celestial-dawn':[{mp:8},{ult:15},{ult:25}],
  'frost-monarch':[{resist:12},{control:15},{control:25,mp:10}],
  'infernal-king':[{atk:8},{burn:30},{burn:50}],
  'ocean-guardian':[{hp:10},{regen:3},{regen:4,hp:12}],
  'iron-fortress':[{def:15},{def:20},{def:25,reduction:10}],
  'ancient-titan':[{hp:10},{reduction:10},{reduction:15}],
  'sacred-lotus':[{heal:12},{mp:10},{heal:30}],
  'divine-oracle':[{shield:15},{def:15},{shield:35}],
  'arcane-eclipse':[{mp:10},{mp:15},{mp:20}],
  'eternal-chaos':[{area:10},{atk:10},{area:25}]
}
export const slugOf=i=>i.set??sets[(i.id-1)%sets.length]
export const round=n=>Math.round(n*10)/10
export function mainStats(i){
  const v=weights[i.rank]*(1+Math.log2(1+(i.floor||1)/100)*.15)*(1+.05*i.plus)
  const pct=rate=>Math.round(v*rate*100)/100
  return [{flatAtk:i.power,atk:pct(1.8)},{flatDef:i.power,def:pct(2.2)},
    {crit:pct(1.5)},{critDmg:pct(3.5)},{flatHp:7*i.power,hp:pct(2.4)},
    {hp:pct(1.5),def:pct(1.5)}][i.type]
}
function roll(i,random,ups=0){
  const choices=Object.keys(rolls).filter(k=>!(k in mainStats(i))&&!i.subs.some(x=>x.key===k))
  const key=choices[Math.floor(random()*choices.length)]
  return {key,base:round(rolls[key]*(.7+.1*i.rank)*(.75+random()*.5)),ups}
}
export const subValue=sub=>round(sub.base*(1+.25*sub.ups))
export function boostSub(i,random){
  if(i.subs.length&&i.plus%5===0)i.subs[Math.floor(random()*i.subs.length)].ups++
}
export function reroll(i,index,random){
  i.subs[index]=roll(i,random,i.subs[index].ups)
}
export function makeGear(id,type,set,rank,floor,random){
  const power=Math.ceil((2+floor*.06+.00010*floor**2)*weights[rank])
  const item={id,type,set,rank,floor,plus:0,power,base:power,subs:[]}
  while(item.subs.length<rank)item.subs.push(roll(item,random))
  return item
}
export function migrateGear(s,random=Math.random){
  if(s.gearVersion)return
  const ranks=[0,0,1,2,3,4,5,5,5,5]
  for(const i of s.bag){
    i.plus??=0
    const old=i.rank||0
    i.rank=Math.max(ranks[old],Math.ceil(i.plus/5)-1)
    i.set=slugOf(i)
    i.base??=Math.max(1,Math.round(i.power/(1+.085*i.plus)))
    const raw=i.base/(1+.18*old)
    i.floor=Math.max(1,Math.round(Math.sqrt(90000+10000*Math.max(0,raw-2))-300))
    i.estimated=true
    i.subs=[]
    while(i.subs.length<i.rank)i.subs.push(roll(i,random))
    for(let j=5;j<=i.plus;j+=5)boostSub({...i,plus:j},random)
  }
  // Never silently auto-sell stronger items after tiers are merged.
  if(s.sellRank>=0)s.sellRank=ranks[s.sellRank]-(ranks[s.sellRank+1]===ranks[s.sellRank]?1:0)
  s.gearVersion=1
}
export function gearStats(items){
  const counts={},total=Object.fromEntries(Object.keys(labels).map(k=>[k,0]))
  const add=stats=>{for(const [k,v] of Object.entries(stats))total[k]+=v}
  for(const i of items){
    if(!i)continue
    const slug=slugOf(i)
    counts[slug]=(counts[slug]||0)+1
    add(mainStats(i))
    for(const sub of i.subs||[])total[sub.key]+=subValue(sub)
  }
  for(const [slug,count] of Object.entries(counts))
    bonuses[slug].slice(0,Math.floor(count/2)).forEach(add)
  for(const k in total)total[k]=Math.min(caps[k]??Infinity,Math.round(total[k]*100)/100)
  return total
}
