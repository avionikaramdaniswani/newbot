import {displayRoom} from './room.js?v=chapter3'
const $ = selector => document.querySelector(selector)
const dialog = $('dialog')
const tabs = ['Office','My AI','Rig PC','Staff','Company']
const icons = [
  'M3 10 12 3l9 7v11H3z M9 21v-8h6v8',
  'M4 6h16v13H4z M12 6V2 M9 11v3 M15 11v3 M1 10v5 M23 10v5',
  'M3 10l2-7h14l2 7q-3 4-6 0-3 4-6 0-3 4-6 0 M5 13v8h14v-8 M10 21v-5h4v5',
  'M15 21v-2a6 6 0 0 0-12 0v2 M9 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8 M16 4q7 3 0 7 M17 14q5 1 5 7',
  'M4 21V3h11v18 M15 10h5v11H2 M8 7h3 M8 11h3 M8 15h3'
]
$('nav').innerHTML=tabs.map((label,i)=>`<button data-page="${i}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[i]}"/></svg>${label}</button>`).join('')
const token=location.hash.slice(1) || sessionStorage.getItem('tycoon-token')
if(location.hash){
  sessionStorage.setItem('tycoon-token',token)
  history.replaceState(null,'',location.pathname)
}
const skills=['Intelligence','Kreativitas','Coding','Art']
const rooms=['Gudang Bekas','Garasi Rumah','Kamar Developer','Studio Indie','Kantor Startup','Software House','AI Research Lab','Corporate Office','Data Center','Tech Campus','AI Headquarters','Smart City','Orbital Station','Interstellar AI']
// Harga ekspansi, tahap AI, level server, peneliti, pengguna
const milestones=[
  [1200,1,1,0,50],[6500,2,1,1,100],[25000,2,2,2,160],
  [95000,3,3,2,250],[300000,4,4,3,380],[850000,4,5,4,470],
  [2250000,5,6,5,580],[5600000,6,8,6,750],[12500000,6,9,7,900],
  [26000000,7,11,8,1050],[52000000,8,13,9,1250],
  [96000000,8,15,10,1500],[180000000,9,18,12,1800]
]
// Nama, CPU, GPU, RAM (GB), VRAM (GB), harga, chapter minimum
const rigs=[
  ['PC Kentang','Dual Core','iGPU',0.5,0,0,1],
  ['Budget Box','Core i3','GTX 1050 Ti',1,4,320,1],
  ['Pixel Tower','Ryzen 5','GTX 1660',2,6,1600,3],
  ['Studio Pro','Core i5','RTX 3060',4,12,6800,4],
  ['Neon Forge','Ryzen 7','RTX 4070 Ti Super',8,16,28000,6],
  ['Vector Max','Ryzen 9','RTX 4090',16,24,96000,7],
  ['Twin Core','Threadripper','2 × RTX 5090',32,64,380000,9],
  ['Tensor Rack','EPYC','4 × H100',64,320,1250000,10],
  ['Orbit Cluster','Dual EPYC','8 × B200',128,1440,5400000,12]
]
const models=['Seed','Spark','Echo','Prism','Atlas','Helix','Aurora','Cosmos','Infinity']
// INT, Kreativitas, Coding, ART dan RP yang dipakai saat rilis.
const targets=[
  [600,360,480,300,5],
  [6000,4500,7500,3600,12],
  [42000,36000,30000,48000,25],
  [210000,150000,240000,180000,45],
  [960000,1200000,840000,1080000,70],
  [4800000,3600000,5400000,4200000,110],
  [24000000,18000000,21000000,27000000,160],
  [120000000,90000000,135000000,105000000,240]
]
const fmt = value => Math.floor(value).toLocaleString('id-ID')
const skillSlots=[0,2,3,1]
const capacities=[3,5,8,12,16,20,24,30,36,42,48,54,60,64]
const releasePower=[1,4,12,32,80,200,480,1152]
// Each component contributes independently across all machines.
function compute(slot){
  return state.pcs.reduce((total,pc)=>total+2**pc[slot]-1,0)
}
function production(skill){
  // Even the starter hardware produces one point per second per skill.
  return compute(skillSlots[skill])+state.pcs.length
}
function trainingProgress(){
  const target=targets[state.tier]
  if(!target) return {seconds:0,progress:1}
  let seconds=0,progress=0
  for(let i=0;i<skills.length;i++){
    progress+=Math.min(1,state.resources[i]/target[i])/skills.length
    seconds=Math.max(seconds,Math.ceil((target[i]-state.resources[i])/production(i)))
  }
  return {seconds,progress}
}
function eta(seconds){
  if(!seconds) return 'Stat lengkap'
  if(seconds<60) return seconds+' dtk'
  if(seconds<3600) return Math.ceil(seconds/60)+' mnt'
  return Math.floor(seconds/3600)+' jam '+Math.floor(seconds%3600/60)+' mnt'
}
function trainingView(){
  const target=targets[state.tier]
  const {seconds}=trainingProgress()
  return `<h3>Training otomatis · ${eta(seconds)}</h3>`+skills.map((label,i)=>{
    const have=state.resources[i]
    const needed=target?.[i]
    return `<div class="meter resource"><div><strong>${label}</strong><b>+${fmt(production(i))}/dtk</b></div>
      ${needed?`<progress aria-label="${label}" max="${needed}" value="${have}"></progress>`:''}
      <small>${fmt(have)}${needed?' / '+fmt(needed):''}</small></div>`
  }).join('')
}
const parts=['CPU','GPU','RAM','SSD']
const specialties=['INT','ART','Kreativitas','Coding']
const storage=['128 GB SATA','256 GB SATA','512 GB NVMe','1 TB NVMe','2 TB Gen4','4 TB Gen4','8 TB Gen5','16 TB RAID','32 TB RAID']
const bonuses=[4,6,3,5]
let computer=0
let component=0
let bulk=false

function partName(slot,rank){
  const rig=rigs[rank]
  return [rig[1],rig[2]+(rank?' · '+rig[4]+' GB':''),rig[3].toLocaleString('id-ID')+' GB',storage[rank]][slot]
}
function multiplier(){
  const hardware=bonuses.reduce((sum,value,i)=>sum+value*Math.log2(1+compute(i)),0)
  return 1+(state.pcs.length-1)*.025+hardware/100
}
function targetsForPart(){
  if(!bulk) return [computer]
  const rank=state.pcs[computer][component]
  return state.pcs.flatMap((pc,i)=>pc[component]===rank?[i]:[])
}
function partOffer(){
  const rank=state.pcs[computer][component]+1
  if(rank>=rigs.length) return null
  const chapter=Math.max(1,rigs[rank][6]+[0,1,-1,0][component])
  const tier=Math.max(1,rank-(component===2?1:0))
  const cost=Math.round(rigs[rank][5]*[.27,.38,.15,.20][component])
  return {rank,chapter,tier,cost:cost*targetsForPart().length}
}
function newPcCost(){return Math.round(800*state.pcs.length**2.3)}
function purchase(key){
  let cost
  if(key==='add'){
    if(state.pcs.length>=capacities[state.room]) return notify('Kapasitas penuh. Ekspansi di Company.')
    cost=newPcCost()
  } else {
    const offer=partOffer()
    if(!offer || state.room+1<offer.chapter || state.tier+1<offer.tier) return notify('Syarat komponen belum terpenuhi.')
    cost=offer.cost
  }
  if(state.cash<cost) return notify('Kurang '+money(Math.ceil(cost-state.cash)))
  state.cash-=cost
  if(key==='add'){
    computer=state.pcs.length
    state.pcs.push([0,0,0,0])
  } else {
    for(const i of targetsForPart()) state.pcs[i][component]++
  }
  bulk=false
  state.rig=Math.max(...state.pcs.map(pc=>Math.min(...pc)))
  return true
}
function workshop(animate=false){
  const pc=state.pcs[computer]
  const limit=capacities[state.room]
  const offer=partOffer()
  const socket=(i,content)=>`<button data-part="${i}" aria-label="${parts[i]}" aria-pressed="${component===i}" class="socket part${i}" data-lv="${pc[i]}">${content}</button>`
  const ready=offer && state.room+1>=offer.chapter && state.tier+1>=offer.tier
  const quantity=targetsForPart().length
  const gain=quantity*2**pc[component]
  const choices=state.pcs.map((machine,i)=>
    `<option value="${i}" ${computer===i?'selected':''}>PC ${i+1} · ${partName(component,machine[component])}</option>`).join('')
  $('#workbench').innerHTML=`
    <div class="title"><h2>Rig PC</h2><small>${state.pcs.length} / ${limit} PC · Ch. ${state.room+1}</small></div>
    <div class="computers"><select aria-label="Pilih komputer" id="computer">${choices}</select>
    <button data-weak>Terlemah ↓</button></div>
    <div class="blueprint">
      <div class="tower ${animate?'assemble':''}">
        <div class="board"></div>
        ${socket(0,'<i class="chip"><b>CPU</b></i>')}
        ${socket(1,pc[1]?'<i class="fan"></i><i class="fan"></i>':'iGPU')}
        ${socket(2,'<i></i><i></i>')}
        ${socket(3,'SSD')}
        <div class="vents"><i class="fan"></i><i class="fan"></i></div>
      </div>
      <div class="parts">${parts.map((name,i)=>`<button data-part="${i}" aria-pressed="${i===component}"><b>${name} · ${pc[i]+1}</b><small>${partName(i,pc[i])}</small></button>`).join('')}</div>
    </div>
    <section class="offer">${offer?`
      <div class="scope"><button data-scope="one" aria-pressed="${!bulk}">PC ${computer+1}</button>
      <button data-scope="all" aria-pressed="${bulk}">Semua selevel (${state.pcs.filter(machine=>machine[component]===pc[component]).length})</button></div>
      <b>${parts[component]} → ${partName(component,offer.rank)}</b>
      <p>+${fmt(gain)} ${specialties[component]}/dtk · Total ${fmt(compute(component)+state.pcs.length+gain)}/dtk</p>
      <div class="goal ${ready?'met':''}">Perusahaan Ch. ${offer.chapter} · AI ${models[offer.tier-1]}</div>
      <button class="action" data-action="install" ${ready?'':'disabled'}>${ready?'Pasang ×'+quantity:'Terkunci'} · ${money(offer.cost)}</button>`:'Komponen sudah maksimal.'}</section>
    <div data-training>${trainingView()}</div>
    <h3>Daya minimum <small>${state.tier<8?'Menuju '+models[state.tier+1]:'Maksimum'}</small></h3>
    ${meters(parts.map((name,i)=>[name,compute(i),releasePower[state.tier]??1152]))}
    ${state.pcs.length<limit?row('Tambah PC','+2,5% pendapatan dasar','add',money(newPcCost())):'<p>Kapasitas penuh · '+(limit===capacities.at(-1)?'Maksimal':'Slot berikutnya di Ch. '+(capacities.findIndex(n=>n>limit)+1))+'</p>'}
    ${row('Server · '+state.server,'+100 kapasitas pengguna','server',money(price('server')))}`
  $('#computer').onchange=event=>{
    computer=Number(event.target.value)
    bulk=false
    workshop()
  }
}
function requirements(key){
  if(key==='release'){
    const target=targets[state.tier]
    return [...parts.map((name,i)=>['Daya '+name,compute(i),releasePower[state.tier]]),
      ...skills.map((name,i)=>[name,state.resources[i],target[i]]),['RP',state.points,target[4]]]
  }
  const [,tier,server,staff,total]=milestones[state.room]
  return [['Tahap AI',state.tier+1,tier],['Server',state.server,server],
    ['Peneliti',state.staff,staff],['Pengguna',users(),total]]
}
function meters(items){
  return '<div class="meters">'+items.map(([label,value,min])=>
    `<div class="meter"><div><span>${label}</span><b>${value} / ${min||'—'}</b></div>
    <progress aria-label="${label}" value="${value}" max="${min||1}"></progress></div>`).join('')+'</div>'
}
function checklist(key){
  return meters(requirements(key).filter(([, ,min])=>min>0))
}
const money=value=>'$'+Math.floor(value).toLocaleString('id-ID')
let state, page=0, version=0, busy=false
async function cloud(body){
  const response=await fetch('/aitycoon/save',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body)})
  if(!response.ok) throw Error(response.status===409?'Progres berubah di layar lain. Muat ulang.':'Koneksi gagal atau sesi habis. Buka ulang lewat .aitycoon.')
  return response.json()
}
function model(){return state.tier+1}
function users(){
  const legacy=state.skills.reduce((sum,value)=>sum+value,0)
  const adoption=25+state.tier*200+25*(state.pcs.length-1)+15*state.staff+25*legacy
  return Math.min(100*state.server,adoption)
}
function rate(){return multiplier()*users()*(1+state.room*.25)*(1+state.tier*.35)/25}
function settle(){
  const now=Date.now()
  const ticks=Math.floor((now-state.time)/1000)
  if(ticks<=0) return
  const seconds=Math.min(ticks,7200)
  state.cash+=rate()*seconds
  for(let i=0;i<skills.length;i++) state.resources[i]+=seconds*production(i)
  state.time+=ticks*1000
}
function notify(text){
  if(dialog.open) $('#notice').textContent=text
  else {
    $('aside').hidden=false
    $('aside').textContent=text
    setTimeout(()=>$('aside').hidden=true,3000)
  }
}
function paint(){
  $('#company').textContent=state.name
  $('#level').textContent='Lv. '+model()+' · '+(token?'Online':'Tamu')
  $('#chapter').textContent=(state.room+1)+' / 14 · '+rooms[state.room]
  $('.rig-summary').textContent=state.pcs.length+' / '+capacities[state.room]+' PC · Rig PC  ›'
  $('#cash').textContent=money(state.cash)
  $('#rate').textContent='+$'+rate().toFixed(1)+'/detik'
  $('#research').textContent='✦ '+state.points+' RP'
  $('#model').textContent=state.ai+' · '+models[state.tier]
  $('#users').textContent=users()+' pengguna'
  const remaining=Math.ceil((state.ready-Date.now())/1000)
  $('#bonus').textContent=remaining>0?remaining+'s':'+'+(5+state.staff)
  const {seconds,progress}=trainingProgress()
  $('#status').textContent=targets[state.tier]?'Training · '+eta(seconds):'Model maksimal'
  $('.console progress').value=progress
  $('#train').textContent=seconds?'Training':'My AI'
  const live=$(page===1?'article [data-training]':'#workbench [data-training]')
  if(live && (page===1 || page===2)) live.innerHTML=trainingView()
  for(const key of ['pc','server','staff']){
    const value=key==='pc'?state.rig+1:state[key]
    $('.'+key).dataset.rank=value>(key==='staff'?0:1)?'Lv.'+value:''
  }
  if(page!==2) displayRoom(state)
  $('.scene').classList.toggle('training',seconds>0)
  document.querySelectorAll('nav button').forEach((el,i)=>el.toggleAttribute('aria-current',i===page))
}
const upgrades={

  server:['Server','+100 kapasitas pengguna',210],
  staff:['Peneliti','+15 pengguna dan +1 RP per riset',180],
  room:['Ekspansi','+25% pendapatan dasar',1400]
}
function price(key){
  if(key==='room') return milestones[state.room][0]
  return Math.floor(upgrades[key][2]*1.65**(state[key]-(key==='server'?1:0)))
}
function row(title,detail,action,label){
  return `<div class="row"><div><b>${title}</b><small>${detail}</small></div><button class="action" data-action="${action}">${label}</button></div>`
}
function panel(){
  paint()
  $('main').classList.toggle('building',page===2)
  $('main').classList.toggle('managing',page!==0 && page!==2)
  if(dialog.open && (page===0 || page===2)) dialog.close()
  if(page===2) return workshop(!busy)
  if(!page){dialog.close();return}
  $('dialog h2').textContent=tabs[page]
  $('#notice').textContent=''
  const upgrade=key=>row(upgrades[key][0]+' · '+state[key],upgrades[key][1],key,money(price(key)))
  const article=$('article')
  if(page===1){
    const next=state.tier+1
    article.innerHTML='<b>AI '+next+'/9 · '+models[state.tier]+'</b>'+
      '<div data-training>'+trainingView()+'</div>'+
      (next<models.length?'<h3>Syarat rilis '+models[next]+'</h3>'+meters(requirements('release').filter((_,i)=>i<4 || i===8))+
      row('Rilis '+models[next],'Memakai stat sesuai target dan RP','release',targets[state.tier][4]+' RP')+
      '<p>Ambil RP dari robot di kantor. Sisa stat dibawa ke tahap berikutnya.</p>':'<p>Model tertinggi tercapai.</p>')
  }
  if(page===3) article.innerHTML=`<div class="team"><i class="face"></i><div><b>${state.staff} peneliti</b><small>Tim riset · ${rooms[state.room]}</small></div></div>
    <div class="team-stats"><b>+${state.staff*15} pengguna</b><b>${5+state.staff} RP / riset</b></div>`+upgrade('staff')
  if(page===4){
    article.innerHTML='<b>Chapter '+(state.room+1)+'/14 · '+rooms[state.room]+' · '+capacities[state.room]+' PC</b>'+
      (state.room<13?checklist('room')+row(rooms[state.room+1],'+25% pengali dasar','room',money(price('room'))):'<p>Interstellar AI tercapai.</p>')+
      '<label>Nama perusahaan<input maxlength="18" id="lab"></label><label>Nama model<input maxlength="14" id="ai"></label><button class="action" data-action="name">Simpan nama</button>'
    $('#lab').value=state.name
    $('#ai').value=state.ai
  }
  if(!dialog.open) dialog.show()
}
function act(key){
  if(key==='install' || key==='add') return purchase(key)
  if(key==='research'){
    if(Date.now()<state.ready) return false
    state.points+=5+state.staff
    state.ready=Date.now()+15000
  } else if(key==='name'){
    state.name=$('#lab').value.trim() || state.name
    state.ai=$('#ai').value.trim() || state.ai
  } else if(key==='release' || Object.hasOwn(upgrades,key)){
    if((key==='release' && state.tier>=8) || (key==='room' && state.room>=13)) return false
    if(['release','room'].includes(key)){
      const missing=requirements(key).find(([,value,min])=>value<min)
      if(missing) return notify(missing[0]+' perlu mencapai '+missing[2]+'.')
    }
    if(key==='release'){
      const target=targets[state.tier]
      state.points-=target[4]
      for(let i=0;i<skills.length;i++) state.resources[i]-=target[i]
      state.tier++
      return true
    }
    if(state.cash<price(key)) return notify('Kurang '+money(Math.ceil(price(key)-state.cash)))
    state.cash-=price(key)
    state[key]++
  } else return false
  return true
}
async function start(){
  const saved=token?await cloud({}):JSON.parse(localStorage.getItem('tycoon-guest')||'{}')
  version=saved.version || 0
  state=saved.state ?? {name:'Mution Labs',ai:'Nova',skills:[0,0,0],cash:250,points:10,room:0,gpu:1,server:1,staff:0,ready:0,time:Date.now()}
  state.rig ??= Math.min(8,Math.max(0,(state.gpu ?? 1)-1))
  state.tier ??= 0
  state.skills[3] ??= 0
  state.pcs ??= [Array(4).fill(state.rig)]
  const migrating=!state.resources
  if(migrating){
    if(state.job) state.skills[state.job.skill]++
    state.job=null
    state.resources=state.skills.map(value=>value*60)
  }
  let lastSave=state.time
  async function persist(){
    if(token) version=(await cloud({state,version})).version
    else localStorage.setItem('tycoon-guest',JSON.stringify({state}))
    lastSave=state.time
  }
  settle()
  if(!saved.state || migrating || state.time-lastSave>=300000) await persist()
  paint()
  $('#close').onclick=()=>{page=0;panel()}
  document.addEventListener('click',async event=>{
    const button=event.target.closest('button')
    if(!button || busy) return
    settle()
    if(button.hasAttribute('data-weak')){
      computer=state.pcs.reduce((best,pc,i)=>pc[component]<state.pcs[best][component]?i:best,0)
      bulk=false
      return workshop()
    }
    if(button.dataset.scope){
      bulk=button.dataset.scope==='all'
      return workshop()
    }
    if(button.dataset.part!==undefined || button.dataset.computer!==undefined){
      bulk=false
      if(button.dataset.part!==undefined) component=Number(button.dataset.part)
      else computer=Number(button.dataset.computer)
      return workshop()
    }
    if(button.dataset.page!==undefined){
      bulk=false
      page=Number(button.dataset.page)
      dialog.scrollTop=0
      return panel()
    }
    if(!button.dataset.action || !act(button.dataset.action)) return
    busy=true
    try {
      await persist()
      panel()
      if(button.dataset.action==='install') document.querySelector('.part'+component).classList.add('installed')
      busy=false
    } catch(error){
      dialog.close()
      $('aside').hidden=false
      $('aside').textContent=error.message+' Muat ulang untuk melanjutkan.'
    }
  })
  async function tick(){
    if(busy || document.hidden) return
    settle()
    paint()
    if(state.time-lastSave<300000) return
    busy=true
    try {
      await persist()
      busy=false
    } catch(error){
      $('aside').hidden=false
      $('aside').textContent=error.message+' Muat ulang untuk melanjutkan.'
    }
  }
  document.addEventListener('visibilitychange',tick)
  setInterval(tick,1000)
}
start().catch(error=>{$('#status').textContent=error.message})
