const skills=['INT','Kreativitas','Coding','ART']
const models=['Seed','Spark','Echo','Prism','Atlas','Helix','Aurora','Cosmos','Infinity']
// INT, Kreativitas, Coding, ART, biaya rilis
const targets=[
  [1800,1200,1500,900,900],
  [18000,14000,22000,12000,6500],
  [130000,160000,120000,180000,38000],
  [900000,650000,1050000,810000,165000],
  [6000000,7400000,5200000,6800000,850000],
  [36000000,29000000,42000000,33000000,4300000],
  [210000000,175000000,195000000,240000000,22000000],
  [1200000000,960000000,1350000000,1100000000,95000000]
]
const skillSlots=[0,2,3,1]
const capacities=[3,5,8,12,16,20,24,30,36,42,48,54,60,64]
const output=rank=>[1,2,3,5,7,10,14][rank] ?? Math.round(14*1.105**(rank-6))
const costAt=(slot,rank)=>Math.round([45,56,30,38][slot]*1.14**rank)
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
    return boosted(state.blueprint[skillSlots[skill]],skillSlots[skill])*state.units
  }
  function quality(){
    return Math.floor(state.resources.reduce((sum,n)=>sum+Math.log2(1+n/1000),0))
  }
  function multiplier(){
    const hardware=skills.reduce((sum,_,i)=>sum+Math.log2(1+production(i)),0)
    return 1+(state.units-1)*.025+hardware*.04+quality()*.01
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
      Math.ceil((targets[tier-1]?.[i]??100)*1.085**level)])
    const cost=Math.round((targets[tier-1]?.[4]??120)*1.12**level)
    const demand=level?Math.floor((15+quality)*(tier+1)*Math.sqrt(level)*(1+.3*(state.marketing?.[index]??0))):0
    const ready=level<50 && state.tier>=tier && benchmark>=required &&
      stats.every(([,have,need])=>have>=need) && state.cash>=cost
    return {name,tier,level,benchmark,quality,required,stats,cost,demand,ready}
  }
  function economy(){
    const legacy=state.skills.reduce((sum,value)=>sum+value,0)
    const base=25+state.tier*200+25*(state.units-1)+15*state.staff+25*legacy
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
export {skills,models,targets,capacities,costAt,products,techBonus}
