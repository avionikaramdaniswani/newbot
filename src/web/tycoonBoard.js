import {metrics,migrateTraining,perChapter,singlePC,products,costAt,targets} from './tycoon/metrics.js'

const valid=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max
const levels=(a,n,max)=>Array.isArray(a)&&a.length===n&&a.every(v=>valid(v,max))
const sumLevels=(level,price)=>{
  let value=0
  for(let i=0;i<level;i++) value+=Math.round(price(i))
  return value
}

// Never expose saved games, player JIDs or auth tokens in ranking responses.
export function officeSnapshot(s){
  if(!s || !valid(s.room,13)||!valid(s.tier,8)||
    !valid(s.server,1000)||!valid(s.staff,1000)||!valid(s.rig,8)||
    !levels(s.blueprint,4,s.pcVersion===3?(s.room+1)*perChapter-1:99)||!levels(s.products,products.length,50)||
    !levels(s.tech,4,10)||!levels(s.marketing,products.length,5)||
    !levels(s.skills,4,100000)||!valid(s.reputation,1e9)||
    !Array.isArray(s.resources)||s.resources.length!==4||
    !s.resources.every(v=>Number.isFinite(v)&&v>=0&&v<=Number.MAX_SAFE_INTEGER)) return null
  s={...s}
  if(s.pcVersion===3) migrateTraining(s)
  singlePC(s)
  const data=metrics(s)
  const {rate,users}=data.economy()
  const equipment=s.blueprint.reduce((sum,lv,i)=>sum+sumLevels(lv,r=>costAt(i,r)),800)
  const research=s.tech.reduce((sum,lv)=>sum+sumLevels(lv,r=>450*3.4**r),0)
  const software=s.products.reduce((sum,lv,i)=>sum+sumLevels(lv,r=>(targets[products[i][1]-1]?.[4]??120)*1.12**r),0)
  const value=Math.floor(equipment+research+software+rate*3600+s.reputation*100)
  return {name:typeof s.name==='string'?s.name.slice(0,18):'Studio',room:s.room,tier:s.tier,
    rig:s.rig,server:s.server,staff:s.staff,blueprint:s.blueprint,products:s.products,
    reputation:s.reputation,benchmark:data.average([0,1,2,3]),users,rate:Math.round(rate*10)/10,value}
}
