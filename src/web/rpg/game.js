import {names,unlock,bonus,maxHP,resolve,roster} from './skills.js?v=team1'
export {names,unlock}
export const slots=['Pedang','Zirah','Cincin','Jubah']
export const rarity=['Biasa','Langka','Epik','Legenda']
export const price=item=>10*(1+item.rank)+5*item.plus
export const cost=item=>20*(1+item.plus)
export function stats(s){
  const power=s.gear.map(id=>s.bag.find(i=>i.id===id)?.power||0)
  const b=bonus(s)
  return {attack:(10+2*s.level+power[0]+power[2])*(1+b.power/100),defense:(power[1]+power[3])*(1+b.defense/100)}
}
export function fresh(){
  return migrate({floor:0,run:1,level:1,xp:0,gold:0,
    bag:[{id:1,type:0,rank:0,power:2,plus:0}],gear:[1,null,null,null],serial:1,version:0})
}
export function migrate(s){
  if(s.party){
    if(!s.lineup){
      s.lineup=[...names]
      s.party.forEach((a,i)=>{
        const max=maxHP(s,names[i])
        a.hp=a.hp?Math.max(1,Math.round(max*a.hp/a.max)):0
        a.max=max
      })
    }
    return s
  }
  s.stage=Math.min(500,(s.run-1)*5+s.floor+1)
  s.best=s.stage
  s.record=0
  s.wave=0
  if(s.phase==='chest')drop(s,Math.random,s.floor===4)
  if(['loot','chest'].includes(s.phase))s.best=s.stage=Math.min(500,s.stage+1)
  start(s)
  return s
}
function start(s,carry=false){
  const mp=new Map((carry?s.lineup:[]).map((n,i)=>[n,s.party[i].energy]))
  s.lineup=s.pendingLineup||s.lineup||[...names]
  delete s.pendingLineup
  const n=s.wave||s.stage
  const boss=n%10===0
  const scale=s.wave?1+n*.16+n*n*.002:1+n*.065+n*n*.00023
  s.party=unlock.map((limit,i)=>{
    const max=maxHP(s,s.lineup[i])
    return {max,hp:s.best>=limit?max:0,energy:carry?mp.get(s.lineup[i])||0:0}
  })
  s.mobs=Array.from({length:boss?1:n<5?2:3},(_,i)=>{
    const max=Math.ceil(scale*(boss?(n%50?190:275):34))
    return {max,hp:max,def:Math.floor(n/12),art:boss?7:4+(n+i-1)%3,atk:Math.ceil((boss?24:8)*scale)}
  })
  s.cursor=0
}
function drop(s,random,boss){
  const roll=random()
  const rank=Math.max(boss?2:0,roll<.04?3:roll<.2?2:roll<.55?1:0)
  const item={id:++s.serial,type:Math.floor(random()*4),power:3+Math.floor(s.stage/5)+rank*3,rank,plus:0}
  if(s.bag.length<32&&rank>(s.sellRank??-1))s.bag.push(item)
  else {s.gold+=price(item);item.sold=true}
  return item
}
function finish(s,win,random,event){
  event.win=win
  if(s.wave){
    if(win){
      if(s.wave>s.record){
        s.record=s.wave
        if(s.wave%10===0)s.gold+=event.gold=s.wave*10
      }
      s.wave++
    }else s.wave=0
  }else if(win){
    s.gold+=event.gold=20+Math.ceil(s.stage/5)
    s.xp+=35
    if(s.xp>=100){s.level++;s.xp-=100}
    if(s.stage%10===0||random()<.3)event.item=drop(s,random,s.stage%10===0)
    s.stage=Math.min(500,s.stage+1)
    s.best=Math.max(s.best,s.stage)
  }else s.stage=Math.max(1,s.stage-1)
  start(s,win)
}
function turn(s,random){
  const event=resolve(s,stats(s),random)
  const win=!s.mobs.some(a=>a.hp)
  if(win||!s.party.some(a=>a.hp))finish(s,win,random,event)
  return event
}
export function step(s,action,id,random=Math.random){
  const item=s.bag.find(i=>i.id===id)
  let event=true
  if(action==='turn')event=turn(s,random)
  else if(action==='formation'){
    if(!Array.isArray(id)||id.length!==5||new Set(id).size!==5||
      id.some((name,i)=>typeof name!=='string'||!Object.hasOwn(roster,name)||(s.best<unlock[i]&&name!==s.lineup[i])))return false
    if(id.every((name,i)=>s.lineup[i]===name))delete s.pendingLineup
    else s.pendingLineup=[...id]
  }
  else if(action==='filter'&&[-1,0,1,2].includes(id))s.sellRank=id
  else if(action==='tower'){
    s.wave=s.wave?0:1
    start(s)
  }else if(item && action==='equip')s.gear[item.type]=id
  else if(item && action==='sell' && !s.gear.includes(id)){
    s.gold+=price(item)
    s.bag.splice(s.bag.indexOf(item),1)
  }else if(item && action==='upgrade' && item.plus<10 && s.gold>=cost(item)){
    s.gold-=cost(item)
    item.plus++
    item.power+=2
  }else return false
  s.version++
  return event
}
