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
const skills=['Intelligence','Kreativitas','Coding']
const rooms=['Kamar kos','Garasi','Studio indie','Ruko digital','Kantor startup','Lab produk','Menara kota','Kampus riset','Pusat data','Cloud regional','Jaringan global','Kota digital','Stasiun orbit','Koloni bintang']
// Harga ekspansi, tahap AI, level server, peneliti, pengguna
const milestones=[
  [450,1,1,0,50],[1800,2,1,1,100],[5000,2,2,2,160],
  [14000,3,3,2,250],[32000,4,4,3,380],[75000,4,5,4,470],
  [160000,5,6,5,580],[350000,6,8,6,750],[760000,6,9,7,900],
  [1500000,7,11,8,1050],[3200000,8,13,9,1250],
  [7200000,8,15,10,1500],[16000000,9,18,12,1800]
]
// Nama, CPU, GPU, RAM (GB), VRAM (GB), harga, chapter minimum
const rigs=[
  ['PC Kentang','Dual Core','iGPU',4,0,0,1],
  ['Budget Box','Core i3','GTX 1050 Ti',8,4,320,1],
  ['Pixel Tower','Ryzen 5','GTX 1660',16,6,1600,3],
  ['Studio Pro','Core i5','RTX 3060',32,12,6800,4],
  ['Neon Forge','Ryzen 7','RTX 4070 Ti Super',64,16,28000,6],
  ['Vector Max','Ryzen 9','RTX 4090',128,24,96000,7],
  ['Twin Core','Threadripper','2 × RTX 5090',256,64,380000,9],
  ['Tensor Rack','EPYC','4 × H100',512,320,1250000,10],
  ['Orbit Cluster','Dual EPYC','8 × B200',2048,1440,5400000,12]
]
const models=['Seed','Spark','Echo','Prism','Atlas','Helix','Aurora','Cosmos','Infinity']
// Intelligence, kreativitas, coding, poin riset untuk rilis
const targets=[[2,1,1,5],[4,2,3,12],[7,5,5,25],[11,8,9,45],
  [16,12,14,70],[23,18,21,110],[32,25,29,160],[45,36,40,240]]
function spec(i){
  const [,cpu,gpu,ram,vram]=rigs[i]
  return cpu+' · '+gpu+'<br>'+ram+' GB RAM · '+(vram?vram+' GB VRAM':'Memori bersama')
}
function requirements(key){
  if(key==='rig') return [['Chapter',state.room+1,rigs[state.rig+1][6]]]
  if(key==='release'){
    const target=targets[state.tier]
    return [['Rig '+rigs[state.tier+1][0],state.rig+1,state.tier+2],
      ...skills.map((name,i)=>[name,state.skills[i],target[i]]),['RP',state.points,target[3]]]
  }
  const [,tier,server,staff,total]=milestones[state.room]
  return [['Tahap AI',state.tier+1,tier],['Server',state.server,server],
    ['Peneliti',state.staff,staff],['Pengguna',users(),total]]
}
function checklist(key){
  return requirements(key).map(([label,value,min])=>
    `<div class="goal ${value>=min?'met':''}"><span>${value>=min?'✓':'○'} ${label}</span><b>${value}/${min}</b></div>`).join('')
}
const money=value=>'$'+Math.floor(value).toLocaleString('id-ID')
let state, page=0, version=0, busy=false
async function cloud(body){
  const response=await fetch('/aitycoon/save',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body)})
  if(!response.ok) throw Error(response.status===409?'Progres berubah di layar lain. Muat ulang.':'Koneksi gagal atau sesi habis. Buka ulang lewat .aitycoon.')
  return response.json()
}
function model(){return 1+state.skills.reduce((a,b)=>a+b,0)}
function users(){return Math.min(100*state.server,25*model()+15*state.staff)}
function rate(){return users()*(1+state.room*.25)*(1+state.tier*.35)/25}
function settle(){
  const now=Date.now()
  const end=state.job?.end
  const start=Math.max(state.time,now-7200000)
  if(end && end<=now){
    state.cash+=rate()*Math.max(0,end-start)/1000
    state.skills[state.job.skill]++
    state.job=null
    state.cash+=rate()*(now-Math.max(start,end))/1000
  } else state.cash+=rate()*Math.max(0,now-start)/1000
  state.time=now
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
  $('.rig-summary').textContent=rigs[state.rig][0]+' · '+rigs[state.rig][3]+' GB RAM  ›'
  $('#cash').textContent=money(state.cash)
  $('#rate').textContent='+$'+rate().toFixed(1)+'/detik'
  $('#research').textContent='✦ '+state.points+' RP'
  $('#model').textContent=state.ai+' · '+models[state.tier]
  $('#users').textContent=users()+' pengguna'
  const remaining=Math.ceil((state.ready-Date.now())/1000)
  $('#bonus').textContent=remaining>0?remaining+'s':'+'+(5+state.staff)
  const job=state.job
  $('#status').textContent=job?skills[job.skill]+' · '+Math.ceil((job.end-Date.now())/1000)+' dtk':users()===100*state.server?'Server penuh':'Kapasitas server'
  $('progress').value=job?1-(job.end-Date.now())/job.duration:users()/(100*state.server)
  $('#train').textContent=job?'Progres':'Training'
  for(const key of ['pc','server','staff']){
    const value=key==='pc'?state.rig+1:state[key]
    $('.'+key).dataset.rank=value>(key==='staff'?0:1)?'Lv.'+value:''
  }
  const stage=state.room<3?0:state.room<7?1:state.room<12?2:3
  $('.scene img').style.translate=(stage%2?'-50%':'0')+' '+(stage>=2?'-50%':'0')
  $('.scene').classList.toggle('training',Boolean(job))
  document.querySelectorAll('nav button').forEach((el,i)=>el.toggleAttribute('aria-current',i===page))
}
const upgrades={

  server:['Server','+100 kapasitas pengguna',210],
  staff:['Peneliti','+15 pengguna dan +1 RP per riset',180],
  room:['Ekspansi','+25% pendapatan dasar',1400]
}
function price(key){
  if(key==='room') return milestones[state.room][0]
  if(key==='rig') return rigs[state.rig+1][5]
  return Math.floor(upgrades[key][2]*1.65**(state[key]-(key==='server'?1:0)))
}
function row(title,detail,action,label){
  return `<div class="row"><div><b>${title}</b><small>${detail}</small></div><button class="action" data-action="${action}">${label}</button></div>`
}
function panel(){
  paint()
  if(!page){dialog.close();return}
  $('.title h2').textContent=tabs[page]
  $('#notice').textContent=''
  const upgrade=key=>row(upgrades[key][0]+' · '+state[key],upgrades[key][1],key,money(price(key)))
  const article=$('article')
  if(page===1){
    const next=state.tier+1
    article.innerHTML='<b>AI '+next+'/9 · '+models[state.tier]+'</b>'+
      (next<models.length?checklist('release')+row('Rilis '+models[next],'+35% pengali dasar','release',targets[state.tier][3]+' RP'):'<p>Model tertinggi tercapai.</p>')+
      '<p>'+state.points+' RP · Ketuk robot di karpet untuk riset.</p>'+skills.map((name,i)=>
      row(name+' · Lv. '+state.skills[i],'+25 pengguna · '+duration()+' detik','train'+i,state.job?'Sedang dilatih':'5 RP')
    ).join('')
  }
  if(page===2){
    const next=state.rig+1
    article.innerHTML='<b>'+rigs[state.rig][0]+' · '+next+'/9</b><p>'+spec(state.rig)+'</p>'+
      (next<rigs.length?checklist('rig')+row(rigs[next][0],spec(next),'rig',money(price('rig'))):'<p>Rig maksimal</p>')+upgrade('server')
  }
  if(page===3) article.innerHTML=upgrade('staff')
  if(page===4){
    article.innerHTML='<b>Chapter '+(state.room+1)+'/14 · '+rooms[state.room]+'</b>'+
      (state.room<13?checklist('room')+row(rooms[state.room+1],'+25% pengali dasar','room',money(price('room'))):'<p>Koloni bintang tercapai.</p>')+
      '<label>Nama perusahaan<input maxlength="18" id="lab"></label><label>Nama model<input maxlength="14" id="ai"></label><button class="action" data-action="name">Simpan nama</button>'
    $('#lab').value=state.name
    $('#ai').value=state.ai
  }
  if(!dialog.open) dialog.showModal()
}
function duration(){return Math.max(5,Math.ceil(24/(1+state.rig*.55)))}
function act(key){
  if(key==='research'){
    if(Date.now()<state.ready) return false
    state.points+=5+state.staff
    state.ready=Date.now()+15000
  } else if(key==='name'){
    state.name=$('#lab').value.trim() || state.name
    state.ai=$('#ai').value.trim() || state.ai
  } else if(key.startsWith('train')){
    if(state.job) return notify('Selesaikan training aktif dulu.')
    if(state.points<5) return notify('Butuh 5 RP. Ketuk robot di karpet.')
    state.points-=5
    const ms=duration()*1000
    state.job={skill:Number(key.at(-1)),duration:ms,end:Date.now()+ms}
    page=0
  } else if(key==='release' || key==='rig' || Object.hasOwn(upgrades,key)){
    if((key==='release' && state.tier>=8) || (key==='rig' && state.rig>=8) || (key==='room' && state.room>=13)) return false
    if(['release','rig','room'].includes(key)){
      const missing=requirements(key).find(([,value,min])=>value<min)
      if(missing) return notify(missing[0]+' perlu mencapai '+missing[2]+'.')
    }
    if(key==='release'){
      state.points-=targets[state.tier][3]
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
  if(!saved.state){
    if(token) version=(await cloud({state,version})).version
    else localStorage.setItem('tycoon-guest',JSON.stringify({state}))
  }
  settle()
  paint()
  $('#close').onclick=()=>dialog.close()
  dialog.onclose=()=>{page=0;paint()}
  document.addEventListener('click',async event=>{
    const button=event.target.closest('button')
    if(!button || busy) return
    settle()
    if(button.dataset.page!==undefined){
      page=Number(button.dataset.page)
      return panel()
    }
    if(!button.dataset.action || !act(button.dataset.action)) return
    busy=true
    try {
      if(token) version=(await cloud({state,version})).version
      else localStorage.setItem('tycoon-guest',JSON.stringify({state}))
      panel()
      busy=false
    } catch(error){
      dialog.close()
      $('aside').hidden=false
      $('aside').textContent=error.message+' Muat ulang untuk melanjutkan.'
    }
  })
  setInterval(()=>{
    if(busy) return
    const training=state.job
    settle()
    paint()
    if(training && !state.job){
      if(page===1) panel()
      notify('Training selesai · '+skills[training.skill]+' naik level')
    }
  },1000)
}
start().catch(error=>{$('#status').textContent=error.message})
