const skills=['INT','Kreativitas','Coding','ART']
const models=['Seed','Spark','Echo','Prism','Atlas','Helix','Aurora','Cosmos','Infinity']
// INT, Kreativitas, Coding, ART, biaya rilis
const oldTargets=[
  [360000,240000,300000,180000,900],
  [7200000,5600000,8800000,4800000,6500],
  [52000000,64000000,48000000,72000000,38000],
  [630000000,455000000,735000000,567000000,165000],
  [2700000000,3330000000,2340000000,3060000000,850000],
  [19800000000,15950000000,23100000000,18150000000,4300000],
  [73500000000,61250000000,68250000000,84000000000,22000000],
  [480000000000,384000000000,540000000000,440000000000,95000000]
]
// Stretch later training stages more than the tutorial. Cash prices stay put.
const difficulty=[1.5,2,2,2.5,2.75,3,3,3.25]
const targets=oldTargets.map((row,t)=>row.map((n,i)=>i===4?n:Math.round(n*difficulty[t])))
function migrateTraining(s){
  if(s.trainingVersion===1) return
  // Keep the fraction completed between consecutive benchmark thresholds.
  s.resources=s.resources.map((value,i)=>{
    const t=oldTargets.findIndex(row=>value<=row[i])
    if(t===-1) return Math.min(Number.MAX_SAFE_INTEGER,Math.ceil(value*difficulty.at(-1)))
    const from=oldTargets[t-1]?.[i]??0, to=targets[t-1]?.[i]??0
    return to+Math.ceil((value-from)*(targets[t][i]-to)/(oldTargets[t][i]-from))
  })
  s.trainingVersion=1
}
const skillSlots=[0,2,3,1]
const perChapter=200
const maxRank=14*perChapter-1
const output=rank=>Math.round(10+rank*1.0035**rank)/10
const costAt=(slot,rank)=>Math.round([9,11,6,8][slot]*1.0046**rank)
const oldSlots=[3,5,8,12,16,20,24,30,36,42,48,54,60,64]
// Convert old 0-based ranks to the same chapter. Extra machines add progress
// within that chapter, without exceeding the new level cap.
function singlePC(s){
  if(s.pcVersion===3) return
  const old=s.blueprint ?? Array.from({length:4},(_,i)=>Math.max(...s.pcs.map(pc=>pc[i])))
  const count=s.units??s.pcs?.length??1
  const fraction=Math.min(1,(count-1)/(oldSlots[s.room]-1))
  s.blueprint=old.map(rank=>{
    const chapter=Math.min(s.room,Math.floor(rank/7))
    const within=Math.min(1,(rank-chapter*7)/(chapter===13?8:6))
    return chapter*perChapter+Math.round((perChapter-1)*(.75*within+.25*fraction))
  })
  // Never revoke the threshold of a model already released.
  if(s.tier) s.resources=s.resources.map((n,i)=>Math.max(n,targets[s.tier-1][i]))
  s.pcVersion=3
  delete s.units
  delete s.pcs
  delete s.names
}
const products=[
  ['AI Chatbot',0,[0]],['AI Translator',1,[0,1]],['AI Writer',1,[1]],
  ['AI Image Generator',2,[3]],['AI Code Assistant',2,[2]],
  ['AI Voice Generator',3,[1,3]],['AI Music Generator',4,[3,1]],
  ['AI Video Generator',5,[3,0]],['AI Search Engine',6,[0,2]],
  ['AI Agent',7,[0,1,2,3]],['AGI Assistant',8,[0,1,2,3]]
]
const techBonus=level=>5*level

export function metrics(state){
  function boosted(rank,slot){
    return output(rank)*(100+techBonus(state.tech?.[slot]??0))/100
  }
  function production(skill){
    return boosted(state.blueprint[skillSlots[skill]],skillSlots[skill])
  }
  function quality(){
    return Math.floor(state.resources.reduce((sum,n)=>sum+Math.log2(1+n/1000),0))
  }
  function multiplier(){
    const hardware=skills.reduce((sum,_,i)=>sum+Math.log2(1+production(i)),0)
    return 1+hardware*.04+quality()*.01
  }
  function score(i){
    const value=state.resources[i]
    let low=0
    for(let stage=0;stage<=models.length;stage++){
      const high=targets[stage]?.[i] ?? targets.at(-1)[i]*(stage===8?3:10)
      if(value<high) return stage*10+Math.floor(10*(value-low)/(high-low))
      low=high
    }
    return 100
  }
  const average=indices=>Math.floor(indices.reduce((sum,i)=>sum+score(i),0)/indices.length)
  function productInfo(index){
    const [name,tier,indices]=products[index]
    const level=state.products[index]
    const benchmark=average(indices)
    const quality=Math.min(100,Math.floor(benchmark*.7+level*.6))
    const required=tier*10+Math.floor(level/3)
    const stats=indices.map(i=>[skills[i],state.resources[i],
      Math.ceil((targets[tier-1]?.[i]??100)*(tier===8?1.045:1.085)**level)])
    const cost=Math.round((targets[tier-1]?.[4]??120)*1.12**level)
    const demand=level?Math.floor((15+quality)*(tier+1)*Math.sqrt(level)*(1+.3*(state.marketing?.[index]??0))):0
    const ready=level<50 && state.tier>=tier && benchmark>=required &&
      stats.every(([,have,need])=>have>=need) && state.cash>=cost
    return {name,tier,level,benchmark,quality,required,stats,cost,demand,ready}
  }
  function economy(){
    const legacy=state.skills.reduce((sum,value)=>sum+value,0)
    const base=25+state.tier*200+Math.floor(Math.min(...state.blueprint)/4)+15*state.staff+25*legacy
    const items=products.map((_,i)=>productInfo(i))
    const demand=items.reduce((sum,item)=>sum+item.demand,base)
    const users=Math.min(100*state.server,demand)
    const factor=multiplier()*(1+state.room*.25)*(1+state.tier*.35)/25
    let revenue=0
    for(const item of items){
      item.users=Math.floor(item.demand*users/demand)
      item.revenue=item.users*factor*(1+item.quality/50+item.level/25)
      revenue+=item.revenue
    }
    return {items,users,revenue,rate:revenue+factor*(users-items.reduce((sum,item)=>sum+item.users,0))}
  }
  function users(){return economy().users}
  function rate(){return economy().rate}
  return {boosted,production,quality,score,average,productInfo,economy,users,rate}
}
export {skills,models,targets,migrateTraining,perChapter,maxRank,singlePC,costAt,products,techBonus}
