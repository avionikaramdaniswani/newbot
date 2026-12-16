const $ = selector => document.querySelector(selector)
const dialog = $('dialog')
const tabs = ['Office','My AI','Shop','Staff','Company']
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
const skills=['Logika','Kreativitas','Coding']
const rooms=['Kamar pertama','Studio indie','Kantor startup','Lab riset','Pusat data','Kampus AI']
const money=value=>'$'+Math.floor(value).toLocaleString('id-ID')
let state, page=0, version=0, busy=false
async function cloud(body){
  const response=await fetch('/aitycoon/save',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body)})
  if(!response.ok) throw Error(response.status===409?'Progres berubah di layar lain. Muat ulang.':'Koneksi gagal atau sesi habis. Buka ulang lewat .aitycoon.')
  return response.json()
}
function model(){return 1+state.skills.reduce((a,b)=>a+b,0)}
function users(){return Math.min(100*state.server,25*model()+15*state.staff)}
function rate(){return users()*(1+state.room*.25)/25}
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
  $('#chapter').textContent=(state.room+1)+' / 6 · '+rooms[state.room]
  $('#cash').textContent=money(state.cash)
  $('#rate').textContent='+$'+rate().toFixed(1)+'/detik'
  $('#research').textContent='✦ '+state.points+' RP'
  $('#model').textContent=state.ai+' v'+model()+'.0'
  $('#users').textContent=users()+' pengguna'
  const remaining=Math.ceil((state.ready-Date.now())/1000)
  $('#bonus').textContent=remaining>0?remaining+'s':'+'+(5+state.staff)
  const job=state.job
  $('#status').textContent=job?skills[job.skill]+' · '+Math.ceil((job.end-Date.now())/1000)+' dtk':users()===100*state.server?'Server penuh':'Kapasitas server'
  $('progress').value=job?1-(job.end-Date.now())/job.duration:users()/(100*state.server)
  $('#train').textContent=job?'Progres':'Training'
  for(const key of ['pc','server','staff']){
    const value=key==='pc'?state.gpu:state[key]
    $('.'+key).dataset.rank=value>(key==='staff'?0:1)?'Lv.'+value:''
  }
  $('.scene img').style.filter='hue-rotate('+state.room*12+'deg)'
  document.querySelectorAll('nav button').forEach((el,i)=>el.toggleAttribute('aria-current',i===page))
}
const upgrades={
  gpu:['GPU','Mempercepat training',140],
  server:['Server','+100 kapasitas pengguna',210],
  staff:['Peneliti','+15 pengguna dan +1 RP per riset',180],
  room:['Ekspansi','+25% pendapatan dasar',1400]
}
function price(key){return Math.floor(upgrades[key][2]*1.8**(state[key]-(key==='gpu'||key==='server'?1:0)))}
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
    article.innerHTML='<p>'+state.points+' RP · Ketuk robot di karpet untuk riset.</p>'+skills.map((name,i)=>
      row(name+' · Lv. '+state.skills[i],'+25 pengguna · '+duration()+' detik','train'+i,state.job?'Sedang dilatih':'5 RP')
    ).join('')
  }
  if(page===2) article.innerHTML='<p>Saldo '+money(state.cash)+'</p>'+upgrade('gpu')+upgrade('server')
  if(page===3) article.innerHTML=upgrade('staff')
  if(page===4){
    article.innerHTML='<label>Nama perusahaan<input maxlength="18" id="lab"></label><label>Nama model<input maxlength="14" id="ai"></label><button class="action" data-action="name">Simpan nama</button><p>'+rooms[state.room]+'</p>'+(state.room<5?upgrade('room'):'Kampus AI selesai dibangun.')
    $('#lab').value=state.name
    $('#ai').value=state.ai
  }
  if(!dialog.open) dialog.showModal()
}
function duration(){return Math.max(5,Math.ceil(24/state.gpu))}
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
  } else if(Object.hasOwn(upgrades,key)){
    if(key==='room' && state.room>=5) return false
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
