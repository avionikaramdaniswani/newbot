import {fresh,step,owner} from '../src/web/rpg/game.js'

// Deterministic 1x estimate. Includes the victory/defeat pauses, excludes network and menu time.
for(const strategy of ['priority','starter']){
  const s=fresh()
  let seed=Number(process.argv[2])||33,seconds=0
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const send=(action,id)=>step(s,action,id,random)
  for(let turn=0;turn<500000&&s.record<1000;turn++){
    const before=s.record
    const e=send('turn')
    seconds+=e.ult?2.05:.87
    if(e.win===undefined)continue
    seconds+=e.win?.55:2
    if(!e.win)continue
    while(s.scrolls&&send('summon',1)){}
    const priority=strategy==='priority'?['Neris','Lumi','Sylva','Raigor','Amara','Bram','Zuri','Ivo','Veya']:s.lineup
    const group=priority.filter(n=>s.heroes[n]).slice(0,5)
    if(group.length===5&&group.join()!==s.lineup.join())send('formation',group)
    for(const name of group){
      send('ascend',{name})
      for(let skill=0;skill<3;skill++)send('skill',{name,skill})
      send('level',{name,count:1})
    }
    for(const item of [...s.bag]){
      if(owner(s,item.id))continue
      const power=n=>s.bag.find(i=>i.id===s.heroes[n].gear[item.type])?.power||0
      const target=group.slice().sort((a,b)=>power(a)-power(b))[0]
      if(item.power>power(target))send('equip',{name:target,item:item.id})
      else send('sell',item.id)
    }
    for(const n of group)for(const id of s.heroes[n].gear)if(id)send('upgrade',id)
    if(s.record!==before&&[10,25,50,100,250,500,1000].includes(s.record))
      console.log(strategy,s.record,(seconds/3600).toFixed(2),'hours')
  }
  console.log(strategy,'record',s.record,'gold',s.gold,'EXP',s.exp)
}
