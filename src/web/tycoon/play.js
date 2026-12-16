import {displayRoom,drawRoom} from './room.js?v=social13'
import {metrics,skills,models,targets,capacities,costAt,products,techBonus} from './metrics.js?v=social13'
const boosted=(...args)=>metrics(state).boosted(...args)
const production=(...args)=>metrics(state).production(...args)
const quality=(...args)=>metrics(state).quality(...args)
const score=(...args)=>metrics(state).score(...args)
const average=(...args)=>metrics(state).average(...args)
const productInfo=(...args)=>metrics(state).productInfo(...args)
const economy=(...args)=>metrics(state).economy(...args)
const users=(...args)=>metrics(state).users(...args)
const rate=(...args)=>metrics(state).rate(...args)
const $ = selector => document.querySelector(selector)
const dialog = $('dialog')
const tabs=['Office','My AI','My PC','Products','Company']
const icons=[
  'M3 10 12 3l9 7v10H3z M9 20v-7h6v7',
  'M12 6V3 M10 3h4 M5 6h14l2 3v8l-2 3H5l-2-3V9z M8 11v2 M16 11v2 M10 16h4',
  'M3 4h18v13H3z M8 21h8 M12 17v4 M6 14h12',
  'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M7 5l9 5',
  'M2 21h20 M4 21V4l11-2v19 M15 9h5v12 M8 8h3 M8 12h3 M8 16h3'
]
$('nav').innerHTML=tabs.map((label,i)=>`<button data-page="${i}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" aria-hidden="true"><path d="${icons[i]}"/></svg>${label}</button>`).join('')
const token=location.hash.slice(1) || sessionStorage.getItem('tycoon-token')
if(location.hash){
  sessionStorage.setItem('tycoon-token',token)
  history.replaceState(null,'',location.pathname)
}
const rooms=['Gudang Bekas','Garasi Rumah','Kamar Developer','Studio Indie','Kantor Startup','Software House','AI Research Lab','Corporate Office','Data Center','Tech Campus','AI Headquarters','Smart City','Orbital Station','Interstellar AI']
// Harga ekspansi, tahap AI, level server, peneliti, pengguna
const milestones=[
  [1200,1,1,0,50],[6500,2,1,1,100],[25000,2,2,2,160],
  [95000,3,3,2,250],[300000,4,4,3,380],[850000,4,5,4,470],
  [2250000,5,6,5,580],[5600000,6,8,6,750],[12500000,6,9,7,900],
  [26000000,7,11,8,1050],[52000000,8,13,9,1250],
  [96000000,8,15,10,1500],[180000000,9,18,12,1800]
]
const fmt=value=>Math.floor(value).toLocaleString('id-ID')
const classes=['Legacy','Basic','Entry','Standard','Advanced','Professional','Workstation','Enterprise','Industrial','Research','Supercomputer','Quantum','Orbital','Interstellar']
const parts=['CPU','GPU','RAM','SSD']
const specialties=['INT','ART','Kreativitas','Coding']
const chapterOf=rank=>Math.min(13,Math.floor(rank/7))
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
const speed=n=>Number(n.toFixed(1)).toLocaleString('id-ID')
function trainingView(){
  const target=targets[state.tier]
  return `<h3>Benchmark · ${average([0,1,2,3])}/100</h3>`+skills.map((label,i)=>{
    const have=state.resources[i], need=target?.[i]
    return `<div class="meter resource"><div><strong>${label} · ${score(i)}/100</strong><b>${fmt(have)}</b></div>
      <div><small>+${speed(production(i))}/s</small><small>${need?(have>=need?'✓ ':'')+'Target '+fmt(need):''}</small></div>
      ${need?`<progress aria-label="${label}" max="${need}" value="${have}"></progress>`:''}</div>`
  }).join('')+(target?`<p>${eta(trainingProgress().seconds)} · ${state.cash>=target[4]?'Dana siap':'Kurang '+money(Math.ceil(target[4]-state.cash))}</p>`:'')
}

let component=0, step=1
const steps=[1,5,10,100]
function partName(slot,rank){
  const cpu=['1 core 400 MHz','1 core 600 MHz','1 core 800 MHz','1 core 1 GHz','2 core 1 GHz','2 core 1,2 GHz','2 core 1,5 GHz']
  const gb=base=>Number((base*1.1**rank).toFixed(1)).toLocaleString('id-ID')+' GB'
  return [cpu[rank]??(2+chapterOf(rank)*2)+' core · '+(1.5+rank*.05).toFixed(2)+' GHz',rank?gb(.5)+' VRAM':'iGPU',gb(.5),gb(32)][slot]
}
function cap(){
  // AI minimum per kelas komponen, indeks berbasis nol.
  const required=[0,0,1,1,2,3,3,4,5,5,6,7,7,8]
  let room=state.room
  while(room>0 && required[room]>state.tier) room--
  return room===13?99:7*(room+1)-1
}
function migrateFleet(){
  if(state.pcVersion===2) return
  const pcs=state.pcs ?? [Array(4).fill(state.rig)]
  state.units=pcs.length
  // Keep the best unlocked part in each slot across all old machines.
  state.blueprint=parts.map((_,slot)=>Math.max(...pcs.map(pc=>pc[slot])))
  state.pcVersion=2
  delete state.pcs
  delete state.names
}
function partCost(slot,from,to){
  let cost=0
  for(let rank=from;rank<to;rank++) cost+=costAt(slot,rank)
  return cost
}
function newPcCost(){
  const hardware=state.blueprint.reduce((sum,rank,i)=>sum+partCost(i,0,rank),0)
  return Math.round(800*state.units**2.3)+hardware
}
function offer(){
  const rank=state.blueprint[component]
  const end=Math.max(rank,Math.min(cap(),rank+step))
  return {rank,end,cost:partCost(component,rank,end)*state.units,
    gain:(boosted(end,component)-boosted(rank,component))*state.units}
}
function purchase(key){
  const adding=key==='add'
  const plan=offer()
  if(adding?state.units>=capacities[state.room]:!plan.gain) return false
  const cost=adding?newPcCost():plan.cost
  if(state.cash<cost) return notify('Kurang '+money(Math.ceil(cost-state.cash)))
  state.cash-=cost
  if(adding) state.units++
  else {
    state.blueprint[component]=plan.end
    state.rig=Math.max(state.rig,Math.floor(Math.min(...state.blueprint)*8/99))
  }
  return true
}
function choices(key,labels,current){
  return '<div class="pills">'+labels.map((label,i)=>`<button data-${key}="${i}" aria-pressed="${current===i}">${label}</button>`).join('')+'</div>'
}
function workshop(animate=false){
  const pc=state.blueprint, limit=capacities[state.room]
  const {rank,end,cost,gain}=offer()
  const total=boosted(rank,component)*state.units
  const socket=(i,content)=>`<button data-part="${i}" aria-label="${parts[i]}" aria-pressed="${component===i}" class="socket part${i}" data-lv="${Math.floor(pc[i]*8/99)}">${content}</button>`
  $('#workbench').innerHTML=`
    <div class="title"><h2>My PC · ${state.units}/${limit}</h2><button class="shortcut" data-page="6">Riset hardware ›</button></div>
    <div class="blueprint">
      <div class="tower ${animate?'assemble':''}">
        <div class="board"></div>
        ${socket(0,'<i class="chip"><b>CPU</b></i>')}
        ${socket(1,pc[1]?'<i class="fan"></i><i class="fan"></i>':'iGPU')}
        ${socket(2,'<i></i><i></i>')}
        ${socket(3,'SSD')}
        <div class="vents"><i class="fan"></i><i class="fan"></i></div>
      </div>
      <div class="parts">${parts.map((name,i)=>`<button data-part="${i}" aria-pressed="${i===component}"><b>${name} · Lv. ${pc[i]+1}</b><small>${partName(i,pc[i])}</small></button>`).join('')}</div>
    </div>
    <div class="rig-output">${parts.map((_,i)=>`<div class="meter"><small>${specialties[i]}</small><b>${speed(boosted(pc[i],i)*state.units)}/s</b></div>`).join('')}</div>
    ${gain?choices('step',['+1','+5','+10','MAX'],steps.indexOf(step)):''}
    <section class="offer">
      <b>${classes[chapterOf(rank)]} · ${parts[component]} Lv. ${rank+1}${gain?' → '+(end+1):''}</b>
      <p>${boosted(rank,component).toLocaleString("id-ID")} ${specialties[component]}/s per PC × ${state.units} PC</p>
      ${gain?`<div class="delta">${speed(total)} → ${speed(total+gain)} ${specialties[component]}/s</div>
      <button class="action" data-action="install">Upgrade semua · ${money(cost)}</button>`:
      cap()===99?'Level maksimum':'Lanjut di Chapter '+(chapterOf(cap())+2)}
    </section>
    ${state.units<limit?row('Tambah PC','Mengikuti blueprint aktif','add',money(newPcCost())):
      '<p>'+(state.room===13?'Kapasitas maksimal':'Slot penuh · Ekspansi di Company')+'</p>'}`
}
function rigClick(button){
  const d=button.dataset
  if('part' in d){ component=Number(d.part); step=1 }
  else if('step' in d) step=steps[Number(d.step)]
  else return false
  workshop()
  return true
}
function requirements(key){
  if(key==='release'){
    const target=targets[state.tier]
    return [...skills.map((name,i)=>[name,state.resources[i],target[i]]),['Dana',state.cash,target[4]]]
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
  if(!response.ok) throw Error(response.status===409?'Progres berubah di layar lain. Muat ulang.':'Koneksi gagal atau sesi habis. Buka ulang lewat .aity.')
  return response.json()
}
function model(){return state.tier+1}
// Minimum model and skills used by each product.
let productIndex=null, lastProducts=""
function productView(){
  const {items,revenue}=economy()
  if(productIndex===null) return `<div class="summary"><b>${items.filter(p=>p.level).length} / ${items.length} aktif</b><b>$${revenue.toFixed(1)}/s</b></div>`+
    items.map((p,i)=>`<button class="product" data-product="${i}">
      <span>${p.name}<small>${p.level?'Lv. '+p.level+' · '+fmt(p.users)+' pengguna':p.stats.map(s=>s[0]).join(' + ')}</small></span>
      <b>${p.level?'$'+p.revenue.toFixed(1)+'/s':p.tier>state.tier?models[p.tier]:p.ready?'Siap rilis':'Detail'} ›</b></button>`).join('')
  const p=items[productIndex]
  return `<button data-product="list">← Semua produk</button>
    <h2>${p.name}</h2><div class="summary"><strong>${p.level?'Lv. '+p.level+' / 50':'Belum dirilis'}</strong><b>Kualitas ${p.quality}/100</b></div>
    ${p.level?`<p>${fmt(p.users)} pengguna · $${p.revenue.toFixed(1)}/s</p>${marketingView(productIndex)}`:''}
    ${p.level===50?'<p>Level maksimum</p>':`
    <h3>${p.level?'Upgrade ke Lv. '+(p.level+1):'Syarat rilis'}</h3>
    <p>Model ${models[p.tier]} ${state.tier>=p.tier?'✓':'terkunci'}</p>
    ${[...(p.required?[['Benchmark produk',p.benchmark,p.required]]:[]),...p.stats].map(([label,have,need])=>
      `<div class="meter resource"><div>${label}<small>${fmt(have)} / ${fmt(need)}</small></div><progress value="${have}" max="${need}"></progress></div>`).join('')}
    <button class="action" data-action="develop" ${p.ready?'':'disabled'}>${p.level?'Upgrade':'Rilis'} · ${money(p.cost)}</button>
    ${state.cash<p.cost?'<p>Kurang '+money(Math.ceil(p.cost-state.cash))+'</p>':''}`}`
}
function develop(){
  if(productIndex===null) return false
  const p=productInfo(productIndex)
  if(!p.ready) return false
  state.cash-=p.cost
  state.products[productIndex]++
  return true
}
function initProjects(){
  state.tech ??= [0,0,0,0]
  state.marketing ??= products.map(()=>0)
  state.jobs ??= [null,null,null]
  state.completed ??= [0,0,0]
  state.reputation ??= 0
}
const clients=[
  ['Kopi Sore','Bot pemesanan',[0]],['Pixel Studio','Desain karakter',[3,1]],
  ['DevHub','Audit kode',[2,0]],['Lentera','Penulis naskah',[1]],
  ['Orbit','Pencarian dokumen',[0,2]],['Kanvas','Katalog ilustrasi',[3]],
  ['Ruang Kata','Asisten bahasa',[1,0]],['BitWorks','Uji aplikasi',[2]]
]
const jobLimit=()=>state.reputation>=500?3:state.reputation>=100?2:1
function contract(i){
  const [client,name,indices]=clients[(state.completed[i]*3+i)%clients.length]
  const tier=i===2?Math.min(8,state.completed[i]+1):state.tier
  const minutes=[1,3,5][i]
  const stats=i===0?[]:indices.map(j=>[skills[j],state.resources[j],Math.ceil((targets[tier-1]?.[j]??40)*[.65,1.25,1.6][i])])
  const reward=Math.round([100,400,850][i]*(1+state.room*.25)*3.1**tier)
  const rep=[10,35,70][i]
  return {client,name,tier,stats,minutes,reward,rep,
    ready:state.tier>=tier && stats.every(([,n,min])=>n>=min)}
}
function jobAction(i,claim){
  const job=state.jobs[i]
  if(claim){
    if(!job || job.end>Date.now()) return false
    state.cash+=job.reward
    state.reputation+=job.rep
    state.completed[i]++
    state.jobs[i]=null
  }else{
    const offer=contract(i)
    if(job || !offer.ready || state.jobs.filter(Boolean).length>=jobLimit()) return false
    const {client,name,reward,rep,minutes}=offer
    state.jobs[i]={client,name,reward,rep,end:Date.now()+minutes*60000}
  }
  return true
}
let lastJobs=""
function jobView(){
  const count=state.jobs.filter(Boolean).length
  const cards=state.jobs.map((job,i)=>{
    const p=job||contract(i)
    const left=job?Math.max(0,Math.ceil((job.end-Date.now())/1000)):0
    const missing=job?[]:p.stats.filter(([,have,min])=>have<min).map(([label,have,min])=>label+' kurang '+fmt(Math.ceil(min-have)))
    if(!job && p.tier>state.tier) missing.unshift('Rilis '+models[p.tier])
    const full=count>=jobLimit()
    const label=job?(left?Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'Klaim'):
      missing.length?'Belum siap':full?'Slot penuh':'Mulai'
    return `<section class="project"><small>${p.client} · ${p.minutes} menit</small><h3>${p.name}</h3>
      ${missing.length?'<p>'+missing.join(' · ')+'</p>':''}
      ${job?`<progress value="${p.minutes*60-left}" max="${p.minutes*60}"></progress>`:''}
      <div class="row"><b>${money(p.reward)}<small>+${p.rep} reputasi</small></b>
      <button class="action" data-action="${job?'claim':'accept'}${i}" ${(job?left:missing.length||full)?'disabled':''}>${label}</button></div></section>`
  })
  return `<div class="summary"><b>${jobLimit()-count} slot kosong</b><b>${state.reputation} reputasi</b></div>
    <p>Pilih proyek dan tekan Mulai. AI bekerja otomatis meski game ditutup. Tekan Klaim saat selesai.</p>`+
    cards.join('')+(jobLimit()<3?`<p>+1 slot saat reputasi mencapai ${jobLimit()===1?100:500}.</p>`:'')
}
function techCost(i){return Math.round(450*3.4**state.tech[i])}
function labView(){
  return '<button data-page="2">← Blueprint PC</button><p>+5% per level untuk semua PC · Maks. +50%</p>'+
    ['Multi-core','Render paralel','Cache adaptif','Transfer cepat'].map((label,i)=>{
      const lv=state.tech[i]
      const locked=lv>state.room
      return `<div class="row"><div><b>${label} · ${lv}/10</b>
      <small>${parts[i]} · +${techBonus(lv)}% ${specialties[i]}${lv<10?' → +'+techBonus(lv+1)+'%':''}</small></div>
      ${lv===10?'Maks':locked?'Ch. '+(lv+1):`<button class="action" data-action="tech${i}">${money(techCost(i))}</button>`}</div>`
    }).join('')
}
function campaignCost(i){
  return Math.round((targets[products[i][1]-1]?.[4]??120)*2*2.8**state.marketing[i])
}
function marketingView(i){
  const lv=state.marketing[i]
  return `<div class="row"><div><b>Marketing · ${lv}/5</b><small>Permintaan +${lv*30}%${lv<5?' → +'+(lv+1)*30+'%':''}</small></div>
    ${lv<5?`<button class="action" data-action="market">Promosi · ${money(campaignCost(i))}</button>`:'Maks'}</div>
    ${users()>=100*state.server?'<small>Server penuh · Tambah kapasitas di Company</small>':''}`
}
function invest(marketing,i){
  if(i===null) return false
  const levels=marketing?state.marketing:state.tech
  if(marketing?(!state.products[i] || levels[i]>=5):(levels[i]>=10 || levels[i]>state.room)) return false
  const cost=marketing?campaignCost(i):techCost(i)
  if(state.cash<cost) return notify('Kurang '+money(Math.ceil(cost-state.cash)))
  state.cash-=cost
  levels[i]++
  return true
}
const robotBonus=()=>5+state.staff+state.tier*2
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
  $('.rig-summary').textContent=state.units+' / '+capacities[state.room]+' PC · Rig PC  ›'
  $('#cash').textContent=money(state.cash)
  $('#rate').textContent='+$'+rate().toFixed(1)+'/detik'
  $('#model').textContent=state.ai+' · '+models[state.tier]
  $('#users').textContent=users()+' pengguna'
  const remaining=Math.ceil((state.ready-Date.now())/1000)
  $('#bonus').textContent=remaining>0?remaining+'s':'+'+robotBonus()+'s'
  const {seconds,progress}=trainingProgress()
  $('#status').textContent=targets[state.tier]?'Training · '+eta(seconds):'Model maksimal'
  $('.console progress').value=progress
  $('#train').textContent='My AI'
  const live=page===1 && $('article [data-training]')
  if(live) live.innerHTML=trainingView()
  if(page===3 && $('article.products') && !$('article.products :active')){
    const article=$('article')
    const focus=document.activeElement
    const next=productView()
    if(lastProducts!==next){
      lastProducts=next
      article.innerHTML=next
      if(focus?.dataset.product) article.querySelector('[data-product="'+focus.dataset.product+'"]')?.focus({preventScroll:true})
      if(focus?.dataset.action==='develop') article.querySelector('[data-action="develop"]')?.focus({preventScroll:true})
    }
  }
  for(const key of ['pc','server','staff']){
    const value=key==='pc'?state.rig+1:state[key]
    $('.'+key).dataset.rank=value>(key==='staff'?0:1)?'Lv.'+value:''
  }
  const readyJobs=state.jobs.filter(job=>job && job.end<=Date.now()).length
  $('#contracts').textContent=readyJobs?'Klaim '+readyJobs+' kontrak':'Kontrak · '+state.jobs.filter(Boolean).length+'/'+jobLimit()
  if(page===5 && $('article.jobs') && !$('article.jobs :active')){
    const article=$('article')
    const next=jobView()
    if(lastJobs!==next){
      const action=document.activeElement?.dataset.action
      article.innerHTML=lastJobs=next
      if(action) article.querySelector('[data-action="'+action+'"]')?.focus({preventScroll:true})
    }
  }
  if(page===0) displayRoom(state)
  $('.scene').classList.toggle('training',seconds>0)
  const activePage=page===5||page===7?0:page===6?2:page
  document.querySelectorAll('nav button').forEach((el,i)=>{
    if(i===activePage) el.setAttribute('aria-current','page')
    else el.removeAttribute('aria-current')
  })
}
const upgrades={

  server:['Server','+100 kapasitas pengguna',210],
  staff:['Peneliti','+15 pengguna dan +1s training',180],
  room:['Ekspansi','+25% pendapatan dasar',1400]
}
function price(key){
  if(key==='room') return milestones[state.room][0]
  return Math.floor(upgrades[key][2]*1.65**(state[key]-(key==='server'?1:0)))
}
function row(title,detail,action,label){
  return `<div class="row"><div><b>${title}</b><small>${detail}</small></div><button class="action" data-action="${action}">${label}</button></div>`
}
const boards={value:'Valuasi',rate:'Pendapatan',benchmark:'Benchmark',reputation:'Reputasi',users:'Pengguna'}
let category='value', entries=[], boardRequest=0, listScroll=0
function boardAmount(p){
  if(category==='value') return money(p.value)
  if(category==='rate') return '$'+speed(p.rate)+'/s'
  return fmt(p[category])+(category==='benchmark'?'/100':'')
}
function ranking(){
  const article=$('article')
  $('dialog h2').textContent='Leaderboard global'
  article.innerHTML=`<div class="categories">${Object.entries(boards).map(([key,label])=>
    `<button data-board="${key}" aria-pressed="${key===category}">${label}</button>`).join('')}</div>
    <p>Top 100 · Pilih perusahaan untuk melihat kantor.</p>
    ${entries.map((p,i)=>`<button class="ranking ${p.self?'mine':''}" data-visit="${i}">
      <strong>${p.rank}</strong><span><b id="company-${i}"></b><small>${models[p.tier]} · Ch. ${p.room+1}${p.self?' · Kamu':''}</small></span>
      <b>${boardAmount(p)} ›</b></button>`).join('')||'<p>Belum ada perusahaan.</p>'}`
  entries.forEach((p,i)=>$('#company-'+i).textContent=p.name)
  dialog.scrollTop=listScroll
}
async function loadBoard(){
  const id=++boardRequest
  listScroll=0
  const article=$('article')
  if(!token){
    article.textContent='Buka game lewat .aity di WhatsApp untuk melihat peringkat global.'
    return
  }
  article.textContent='Memuat peringkat…'
  try{
    const result=await cloud({board:category})
    if(page!==7 || boardRequest!==id) return
    entries=result.entries
    ranking()
  }catch{
    if(page===7 && boardRequest===id) article.innerHTML='<p>Peringkat gagal dimuat.</p><button class="action" data-page="7">Coba lagi</button>'
  }
}
function visitOffice(p){
  listScroll=dialog.scrollTop
  $('dialog h2').textContent=p.name
  $('article').innerHTML=`<button class="return" data-return>← Peringkat global</button>
    <canvas id="visit" width="160" height="160" aria-label="Kantor pemain"></canvas>
    <h3>Ch. ${p.room+1} · ${rooms[p.room]}</h3>
    <p>${models[p.tier]} · Benchmark ${p.benchmark}/100 · ${p.staff} peneliti</p>
    <div class="visit-stats">${[['Valuasi',money(p.value)],['Pendapatan','$'+speed(p.rate)+'/s'],['Pengguna',fmt(p.users)],['Reputasi',fmt(p.reputation)]].map(([k,v])=>`<span><small>${k}</small>${v}</span>`).join('')}</div>
    <h3>Blueprint · ${p.units} PC</h3>
    ${parts.map((part,i)=>`<p>${part} Lv. ${p.blueprint[i]+1} · ${partName(i,p.blueprint[i])}</p>`).join('')}
    <h3>Produk aktif</h3>
    ${p.products.map((lv,i)=>lv?`<p>${products[i][0]} · Lv. ${lv}</p>`:'').join('')||'<p>Belum ada produk.</p>'}`
  drawRoom(p)
  $('#visit').getContext('2d').drawImage($('.scene canvas'),0,0)
  drawRoom(state)
  dialog.scrollTop=0
}
function panel(){
  paint()
  $('main').classList.toggle('building',page===2)
  $('main').classList.toggle('managing',page!==0 && page!==2)
  if(dialog.open && (page===0 || page===2)) dialog.close()
  if(page===2) return workshop(!busy)
  if(!page){dialog.close();return}
  $('dialog h2').textContent=page===7?'Leaderboard global':page===5?'Kontrak':page===6?'Riset hardware':tabs[page]
  $('#notice').textContent=''
  const upgrade=key=>row(upgrades[key][0]+' · '+state[key],upgrades[key][1],key,money(price(key)))
  const article=$('article')
  if(page===1){
    const next=state.tier+1
    article.innerHTML='<b>'+models[state.tier]+' · '+next+'/9</b><small>Bonus robot +'+robotBonus()+'s per tap</small><div data-training>'+trainingView()+'</div>'+
      (next<models.length?row('Rilis '+models[next],'Stat tetap tersimpan','release',money(targets[state.tier][4])):'')
  }
  article.classList.toggle('products',page===3)
  article.classList.toggle('jobs',page===5)
  if(page===7) loadBoard()
  if(page===5) article.innerHTML=lastJobs=jobView()
  if(page===6) article.innerHTML=labView()
  if(page===3) article.innerHTML=lastProducts=productView()
  if(page===4){
    article.innerHTML='<b>Chapter '+(state.room+1)+'/14 · '+rooms[state.room]+' · '+capacities[state.room]+' PC</b>'+
      (state.room<13?checklist('room')+row(rooms[state.room+1],'+25% pengali dasar','room',money(price('room'))):'<p>Interstellar AI tercapai.</p>')+
      upgrade('server')+upgrade('staff')+'<label>Nama perusahaan<input maxlength="18" id="lab"></label><label>Nama model<input maxlength="14" id="ai"></label><button class="action" data-action="name">Simpan nama</button>'
    $('#lab').value=state.name
    $('#ai').value=state.ai
  }
  if(!dialog.open) dialog.show()
}
function act(key){
  if(/^(accept|claim)[0-2]$/.test(key)) return jobAction(Number(key.at(-1)),key.startsWith('claim'))
  if(/^tech[0-3]$/.test(key)) return invest(false,Number(key.at(-1)))
  if(key==='market') return invest(true,productIndex)
  if(key==='develop') return develop()
  if(key==='install' || key==='add') return purchase(key)
  if(key==='research'){
    if(Date.now()<state.ready) return false
    state.resources=state.resources.map((n,i)=>n+robotBonus()*production(i))
    state.ready=Date.now()+15000
  } else if(key==='name'){
    state.name=$('#lab').value.trim() || state.name
    state.ai=$('#ai').value.trim() || state.ai
  } else if(key==='release' || Object.hasOwn(upgrades,key)){
    if((key==='release' && state.tier>=8) || (key==='room' && state.room>=13)) return false
    if(['release','room'].includes(key)){
      const missing=requirements(key).find(([,value,min])=>value<min)
      if(missing) return notify(missing[0]+' perlu mencapai '+fmt(missing[2])+'.')
    }
    if(key==='release'){
      const target=targets[state.tier]
      state.cash-=target[4]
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
  const migrating=state.pcVersion!==2 || !state.products || !state.jobs
  state.products ??= products.map(()=>0)
  if(!state.pcVersion){
    state.pcs=(state.pcs ?? [Array(4).fill(state.rig)]).map(pc=>pc.map(rank=>[0,3,6,10,15,21,28,35,42][rank]))
    state.pcVersion=1
    state.resources ??= state.skills.map(value=>value*60)
    state.resources=state.resources.map((n,i)=>n+(state.points||0)+(targets[state.tier-1]?.[i]||0))
    delete state.points
  }
  migrateFleet()
  initProjects()
  if(state.job){
    state.resources[state.job.skill]+=60
    state.job=null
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
    if(!button || busy || button.id==='close') return
    settle()
    if(page===7){
      if(button.dataset.board){ category=button.dataset.board; return loadBoard() }
      if(button.dataset.visit!==undefined) return visitOffice(entries[Number(button.dataset.visit)])
      if(button.hasAttribute('data-return')) return ranking()
    }
    if(page===2 && rigClick(button)) return
    if(page===3 && button.dataset.product!==undefined){
      productIndex=button.dataset.product==='list'?null:Number(button.dataset.product)
      dialog.scrollTop=0
      return panel()
    }
    if(button.dataset.page!==undefined){
      productIndex=null
      if(Number(button.dataset.page)===2) step=1
      $('#workbench').scrollTop=0
      page=Number(button.dataset.page)
      dialog.scrollTop=0
      return panel()
    }
    if(!button.dataset.action || !act(button.dataset.action)) return
    busy=true
    try {
      await persist()
      panel()
      if(button.dataset.action==='install') document.querySelector('.socket.part'+component).classList.add('installed')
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
