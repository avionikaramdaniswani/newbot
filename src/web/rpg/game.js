import {names,official,roster,bonus,base,team,resolve} from './skills.js?v=balance40'
export {names}
export const slots=['Senjata','Zirah','Cincin','Kalung','Helm','Sepatu']
export const rarity=['Common','Uncommon','Rare','Epic','Legendary','Mythic','Ancient','Divine','Celestial','Eternal']
export const thresholds=[1,20,50,100,250,500,1000,2500,5000,10000]
export const tiers={R:[1,100,3],SR:[1.2,150,4],SSR:[1.45,200,5],UR:[1.75,300,6],EX:[2,400,7]}
const trainingCost={R:1,SR:1.12,SSR:1.25,UR:1.45,EX:1.7}
export const limits=n=>tiers[roster[n].tier]
export const copies=[0,1,2,3,5,8,12]
export const price=i=>Math.ceil(i.power*(1+i.rank*.25)+10)
export const cost=i=>Math.ceil(51*(1+i.rank)**1.7*(1+i.plus*.32)**2)
export const stones=i=>1+Math.floor(i.plus/5)
export const chance=i=>i.fails>=5?100:[100,90,75,60,45,30,0][Math.floor(i.plus/5)]
export const owner=(s,id)=>Object.keys(s.heroes).find(n=>s.heroes[n].gear.includes(id))
export const checkpoint=s=>Math.floor(s.record/100)*100
export const restart=s=>Math.max(1,checkpoint(s)-35*Math.floor(s.losses/3))

// Weekly reset at Monday 00:00 WIB. Only server time determines eligibility.
export const havenRewards=[
  ['stones',5,'Batu'],['books',3,'Buku'],['gems',20,'Gems'],
  ['scrolls',1,'Summon Scroll'],['crystals',2,'Kristal'],
  ['stones',15,'Batu'],['books',8,'Buku'],['gems',50,'Gems'],
  ['crystals',4,'Kristal'],['scrolls',3,'Summon Scroll']
]
export const scrollPrices=[15,30,50,15,30,50]
export const passGoal=i=>(i+1)*25
function currentPass(s,now){
  const week=Math.floor((now+7*3600000+3*86400000)/604800000)
  if(s.pass?.week!==week)s.pass={week,wins:0,claimed:[]}
  return s.pass
}
export const boosts=[10,20,35]
const lootOdds=[[0,0,0],[8,1,0],[15,5,1],[25,10,3],[30,20,8],[35,30,15]]
const supplies=()=>({gems:0,boostItems:[0,0,0,0,0,0],buffs:[null,null]})
export const banners=[
  {name:'Lumi',title:'Celestial Oath',color:'#ffdb83'},
  {name:'Raigor',title:'Violet Tempest',color:'#cd9aff'},
  {name:'Amara',title:'Sacred Bloom',color:'#ffa4ce'},
  {name:'Elysia',title:'Astral Reverie',color:'#ffe4a2'},
  {name:'Tsukiyo',title:'Frozen Moonlight',color:'#acf4ff'},
  {name:'Aureon',title:'Crown of Heaven',color:'#ffcd65'}
]
export const regular=official.filter(h=>!banners.some(b=>b.name===h.name))
const period=14*86400000
export function bannerAt(now=Date.now()){
  const start=Date.UTC(2026,11,13,17)
  const id=Math.floor((now-start)/period)
  const index=((id%banners.length)+banners.length)%banners.length
  return {...banners[index],id,end:start+(id+1)*period}
}
export function summonPrice(s,count,limited=false){
  if(limited){
    const scrolls=Math.min(count,s.limitedScrolls||0)
    return {scrolls,gems:(count-scrolls)*(count===10?162:180)}
  }
  const scrolls=Math.min(count,s.scrolls)
  return {scrolls,gems:(count-scrolls)*(count===10?135:150)}
}
function bossLoot(s,info,event,random){
  event.gems=info.gems+(s.wave>s.record?info.firstGems:0)
  s.gems+=event.gems
  let roll=random()*100
  const tier=lootOdds[info.kindIndex].findIndex(odds=>{roll-=odds;return roll<0})
  if(tier<0)return
  event.scroll=tier+(random()<.5?0:3)
  s.boostItems[event.scroll]++
}
export function floorInfo(n){
  const [kind,k]=[[1000,5],[500,4],[100,3],[50,2],[10,1],[1,0]].find(([every])=>n%every===0)
  const normalGold=50+4*n+.7*n**1.42
  // Ease into the stronger late-game roster without changing early rewards.
  const progress=Math.max(0,n-25)
  const pressure=progress/(progress+250)
  const growth=2+.175*n+.00085*n*n
  return {kindIndex:k,gems:[0,1,3,5,10,15][k],firstGems:[0,2,10,25,75,150][k],title:['Normal','Elite','Mini Boss','Floor Guardian','Legendary Guardian','Sovereign Boss'][k],
    boss:kind>1,hp:Math.ceil(58*growth*(1+.18*pressure)*(k?3.6+.32*k:1)),atk:Math.ceil((8+.69*n+.0024*n*n)*(1+.12*pressure)*(k?2+.08*k:1)),
    def:Math.floor(n/13+n*n/11000),crit:Math.min(.22,.0004*n),resist:Math.min(.85,(k?.45:0)+.00025*n),
    gold:Math.round(Math.round(normalGold*(1+k*.35))*(k?1.2:1)),
    firstGold:n%25===0?2*Math.round(normalGold):0,
    exp:Math.round((10+.9*n+.12*n**1.43)*(1+k*.35)),
    drop:Math.min(.5,.05+.007*Math.sqrt(n)+k*.05)}
}
function hero(level=1){
  return {level,stars:1,skills:[1,1,1],dupes:0,gear:Array(6).fill(null)}
}
export function stats(s,name){
  const b=bonus(s),active=team(s)
  const result={}
  for(const n of name?[name]:active){
    const h=s.heroes[n]||hero(),[hp,atk,def,crit,critDamage,basic,passive,ultimate]=base[n]
    const l=h.level-1,f=limits(n)[0]*(1+.15*(h.stars-1))*(1+.16*l+.005*l*l)
    const [weapon,armor,ring,neck,helm,boots]=h.gear.map(id=>s.bag.find(i=>i.id===id)?.power||0)
    const boost=active.includes(n)?b:{power:0,defense:0}
    const max=Math.round((hp*f+4*neck+7*helm+3*boots)*(1+boost.power/100))
    const attack=Math.round((atk*f+weapon+.65*ring)*(1+boost.power/100))
    const defense=Math.round((def*f+armor+.45*boots)*(1+boost.defense/100))
    const critical=Math.min(.75,crit/100+Math.min(.22,ring*.002)+(n==='Lumi'?.01*(h.skills[1]-1):0))
    const multiplier=critDamage/100+Math.min(1,neck*.005)
    const [basicLv,passiveLv,ultLv]=h.skills
    const skillPower=(basic*basicLv+passive*passiveLv+ultimate*ultLv)/350
    const cp=Math.round((attack*5+max*.5+defense*4+attack*critical*(multiplier-1)*5)*(1+skillPower))
    result[n]={max,attack,defense,critical,multiplier,cp}
  }
  return name?result[name]:result
}
export const teamCP=s=>Object.values(stats(s)).reduce((sum,h)=>sum+h.cp,0)
export function levelQuote(s,n,count){
  const l=s.heroes[n].level,[,cap]=limits(n),rate=trainingCost[roster[n].tier]
  const quote=level=>{
    const base=Math.ceil(rate*(15+20*level**1.9))
    return {exp:Math.ceil(base*115/100),gold:Math.ceil(base*32/10)}
  }
  let gold=0,exp=0,levels=0
  while(l+levels<cap&&levels<count){
    const next=quote(l+levels)
    if(exp+next.exp>s.exp||gold+next.gold>s.gold)break
    levels++;exp+=next.exp;gold+=next.gold
  }
  const need=quote(l)
  return {levels,gold,exp,need:need.exp,needGold:need.gold}
}
export const unlocks={
  summon:[2,'Summon'],claimPass:[3,'Event Pass'],upgrade:[4,'Forge'],
  skill:[5,'Upgrade skill'],buyScroll:[6,'Merchant'],ascend:[8,'Ascension']
}
export const accountTarget=s=>100+50*(s.level-1)
export function lockedAt(s,action){
  if(!Object.hasOwn(unlocks,action))return 0
  const [level]=unlocks[action]
  return s.level>=level||s.previousAccess?.includes(action)?0:level
}
const rewardPercent=(s,i)=>100+(boosts[s.buffs[i]?.tier]||0)
export const accountGain=s=>rewardPercent(s,1)/10
function accountWin(s,event){
  const target=accountTarget(s)
  event.accountXP=accountGain(s)
  s.xp+=event.accountXP
  if(s.xp<target)return
  s.xp-=target
  s.level++
  event.accountLevel=s.level
}
export function fresh(){
  const s={...supplies(),previousAccess:[],version:0,wave:1,record:0,losses:0,level:1,xp:0,gold:0,exp:0,stones:0,books:0,scrolls:0,crystals:0,pity:0,
    heroes:{Bram:hero(),Zuri:hero(),Ivo:hero()},lineup:[...names],serial:1,bag:[{id:1,type:0,power:2,plus:0,rank:0}]}
  s.heroes.Zuri.gear[0]=1
  start(s)
  return s
}
export function migrate(s){
  if(!s.previousAccess){
    // All six actions were available before account gates were introduced.
    s.previousAccess=['summon','claimPass','upgrade','skill','buyScroll','ascend']
    s.level=Math.max(1,s.level||1)
    const oldXP=s.xp||0
    if(!s.heroes)s.exp=oldXP
    s.xp=Math.round(oldXP*accountTarget(s)/100)
  }
  if(!s.boostItems)Object.assign(s,supplies())
  if(s.heroes)return s
  const stage=s.stage||((s.run||1)-1)*5+(s.floor||0)+1
  s.wave=s.wave||Math.max(1,(s.record||0)+1)
  s.record=s.record||0
  s.lineup=s.lineup||[...names]
  const owned=new Set([...names.slice(0,3),...s.lineup.slice(0,Math.max(3,[1,1,5,15,30].filter(v=>v<=(s.best||stage)).length))])
  if(s.record>=10)owned.add('Veya')
  if(s.pendingLineup)for(const n of s.pendingLineup.slice(0,owned.size))owned.add(n)
  s.heroes=Object.fromEntries([...owned].map(n=>[n,hero(Math.min(s.level||1,limits(n)[1]))]))
  for(const [i,id] of (s.gear||[]).entries())if(id)s.heroes[i%2?'Bram':'Zuri'].gear[i]=id
  delete s.gear
  Object.assign(s,{exp:s.exp||0,stones:0,books:0,scrolls:0,crystals:0,pity:0,losses:0})
  if(s.phase==='chest')drop(s,Math.random,2)
  start(s)
  return s
}
function normalize(s){
  const order=[...new Set([...s.lineup,...Object.keys(s.heroes),...names])]
  s.lineup=[...order.filter(n=>s.heroes[n]),...order.filter(n=>!s.heroes[n])].slice(0,5)
}
function start(s,carry=false){
  const mp=new Map((carry?s.lineup:[]).map((n,i)=>[n,s.party[i].energy]))
  s.lineup=s.pendingLineup||s.lineup
  delete s.pendingLineup
  normalize(s)
  s.activeCount=Math.min(5,Object.keys(s.heroes).length)
  const p=stats(s)
  s.party=s.lineup.map(n=>({max:p[n]?.max||1,hp:p[n]?.max||0,energy:mp.get(n)||0}))
  const {hp,atk,boss,def,crit,resist}=floorInfo(s.wave)
  s.mobs=Array.from({length:boss?1:s.wave<5?2:3},(_,i)=>({max:hp,hp,atk,def,crit,resist,art:boss?7:4+(s.wave+i-1)%3}))
  s.cursor=0
}
function drop(s,random,minimum=0){
  let rank=thresholds.filter(v=>s.wave>=v).length-1
  while(rank>0&&random()>.2)rank--
  rank=Math.max(rank,minimum)
  const power=Math.ceil((2+s.wave*.06+.00010*s.wave**2)*(1+.18*rank))
  const item={id:++s.serial,type:Math.floor(random()*6),rank,plus:0,power}
  if(s.bag.length<80&&rank>(s.sellRank??-1))s.bag.push(item)
  else {s.gold+=price(item);item.sold=true}
  return item
}
export const milestones={10:'Veya + 1 Scroll',50:'Equipment Rare',100:'10 Scroll',500:'Equipment Legendary',1000:'Bingkai Guardian',5000:'Gelar Penakluk',10000:'Aura Eternal'}
function finish(s,win,random,event){
  const n=s.wave,info=floorInfo(n)
  event.win=win
  event.floor=n
  if(win){
    event.firstGold=n>s.record?info.firstGold:0
    const boost=(amount,i)=>Math.floor(amount*rewardPercent(s,i)/100)
    event.gold=boost(info.gold,0)+event.firstGold
    s.gold+=event.gold
    s.exp+=event.exp=boost(info.exp,1)
    if(info.boss)bossLoot(s,info,event,random)
    accountWin(s,event)
    if(info.boss||random()<.14)s.stones+=1+Math.floor(n/100)
    if(info.boss||random()<.03)s.books++
    if(n%50===0||random()<.012)s.crystals++
    if(random()<.018)s.scrolls++
    if(n>s.record){
      s.record=n
      s.losses=0
      if(n%10===0)s.scrolls++
      if(n===10&&!s.heroes.Veya)s.heroes.Veya=hero()
      if(n===100)s.scrolls+=9
      if(milestones[n])event.milestone=milestones[n]
      if(n===50||n===500)event.item=drop(s,random,n===50?2:4)
    }
    if(!event.item&&random()<info.drop)event.item=drop(s,random)
    s.wave++
  }else{
    s.losses++
    s.wave=restart(s)
  }
  start(s,win)
}
function summon(s,random,banner){
  const key=banner?'limitedPity':'pity'
  const roll=random()
  s[key]=(s[key]||0)+1
  const tier=s[key]>=(banner?70:50)||roll<.04?'UR':roll<(banner ? .22 : .20)?'SSR':roll<(banner ? .47 : .45)?'SR':'R'
  const pool=regular.filter(h=>h.tier===tier)
  let n
  if(tier==='UR'){
    s[key]=0
    if(banner){
      const featured=s.guaranteed||random()<.5
      if(featured)n=banner.name
      s.guaranteed=!featured
    }
  }
  n??=pool[Math.floor(random()*pool.length)].name
  const duplicate=!!s.heroes[n]
  if(duplicate)s.heroes[n].dupes++
  else s.heroes[n]=hero()

  return {name:n,duplicate}
}
export function step(s,action,id,random=Math.random,now=Date.now()){
  if(lockedAt(s,action))return false
  const n=id?.name,h=typeof n==='string'&&Object.hasOwn(s.heroes,n)?s.heroes[n]:null
  const item=s.bag.find(i=>i.id===(id?.item??id))
  let event=true
  if(action==='turn'){
    const pass=currentPass(s,now)
    // Count only consecutive battle turns. Offline gaps do not consume buffs.
    const elapsed=Math.max(0,now-(s.lastTurnAt??now))
    s.lastTurnAt=now
    for(const [i,b] of s.buffs.entries()){
      if(!b||elapsed>=5000)continue
      b.ms-=elapsed
      if(b.ms<=0)s.buffs[i]=null
    }
    event=resolve(s,stats(s),random)
    const win=!s.mobs.some(a=>a.hp)
    if(win)pass.wins++
    if(win||!s.party.some(a=>a.hp))finish(s,win,random,event)
  }else if(action==='formation'){
    if(!Array.isArray(id)||id.length!==5||new Set(id).size!==5||
      id.some((name,i)=>typeof name!=='string'||!Object.hasOwn(roster,name)||(i<team(s).length?!s.heroes[name]:name!==s.lineup[i])))return false
    if(id.every((name,i)=>s.lineup[i]===name))delete s.pendingLineup
    else s.pendingLineup=[...id]
  }else if(action==='claimPass'){
    const i=id?.index
    if(!Number.isInteger(i)||!havenRewards[i]||id.week!==s.pass?.week)return false
    const pass=currentPass(s,now)
    if(id.week!==pass.week||pass.wins<passGoal(i)||pass.claimed.includes(i))return false
    const [key,amount]=havenRewards[i]
    pass.claimed.push(i)
    s[key]=(s[key]||0)+amount
    if(i===havenRewards.length-1)s.limitedScrolls=(s.limitedScrolls||0)+1
    event={claimed:i}
  }else if(action==='buyScroll'){
    if(!Number.isInteger(id)||!scrollPrices[id]||s.gems<scrollPrices[id])return false
    s.gems-=scrollPrices[id]
    s.boostItems[id]++
    event={bought:id}
  }else if(action==='useScroll'&&Number.isInteger(id)&&s.boostItems[id]>0){
    const i=Math.floor(id/3),tier=id%3,b=s.buffs[i]
    if(b&&b.tier!==tier)return false
    s.boostItems[id]--
    s.buffs[i]={tier,ms:(b?.ms||0)+1800000}
    s.lastTurnAt=now
  }else if(action==='summon'&&[1,10].includes(id?.count??id)){
    const count=id?.count??id
    const limited=id?.banner!=null
    const banner=limited?bannerAt(now):null
    if(limited&&banner.id!==id.banner)return false
    const {scrolls,gems}=summonPrice(s,count,limited)
    if(gems>s.gems||gems!==(id?.gems??0))return false
    if(limited)s.limitedScrolls=(s.limitedScrolls||0)-scrolls
    else s.scrolls-=scrolls
    s.gems-=gems
    event={pulls:Array.from({length:count},()=>summon(s,random,banner))}
  }else if(action==='level'&&h&&[1,10,300,400].includes(id.count)){
    const q=levelQuote(s,n,id.count)
    if(!q.levels)return false
    h.level+=q.levels;s.exp-=q.exp;s.gold-=q.gold
  }else if(action==='ascend'&&h&&h.stars<limits(n)[2]){
    const need=copies[h.stars]
    if(h.dupes<need||s.crystals<need)return false
    h.dupes-=need;s.crystals-=need;h.stars++
  }else if(action==='skill'&&h&&[0,1,2].includes(id.skill)){
    const l=h.skills[id.skill]
    if(l>=10||s.gold<l*l*250||s.books<l)return false
    s.books-=l;s.gold-=l*l*250;h.skills[id.skill]++
  }else if(action==='filter'&&Number.isInteger(id)&&id>=-1&&id<rarity.length)s.sellRank=id
  else if(item&&action==='equip'&&h&&!owner(s,item.id))h.gear[item.type]=item.id
  else if(item&&action==='unequip'&&h&&h.gear[item.type]===item.id)h.gear[item.type]=null
  else if(item&&['sell','recycle'].includes(action)&&!owner(s,item.id)){
    if(action==='sell')s.gold+=price(item)
    else s.stones+=1+item.rank
    s.bag.splice(s.bag.indexOf(item),1)
  }else if(item&&action==='upgrade'&&item.plus<30&&s.gold>=cost(item)&&s.stones>=stones(item)){
    s.gold-=cost(item);s.stones-=stones(item)
    if(random()*100<chance(item)){
      item.fails=0;item.plus++
      item.base??=item.power
      item.power=item.base+Math.ceil(item.base*.085*item.plus)
      event={forged:true}
    }else{item.fails=(item.fails||0)+1;event={forged:false}}
  }else return false
  if(['level','ascend','equip','unequip','upgrade'].includes(action)){
    const p=stats(s)
    s.party.forEach((a,i)=>{
      const max=p[s.lineup[i]]?.max||1
      a.hp=a.hp?Math.max(1,Math.round(a.hp*max/a.max)):0
      a.max=max
    })
  }
  s.version++
  return event
}
