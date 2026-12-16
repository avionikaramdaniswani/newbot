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
const skills=['INT','Kreativitas','Coding','ART']
const rooms=['Gudang Bekas','Garasi Rumah','Kamar Developer','Studio Indie','Kantor Startup','Software House','AI Research Lab','Corporate Office','Data Center','Tech Campus','AI Headquarters','Smart City','Orbital Station','Interstellar AI']
// Harga ekspansi, tahap AI, level server, peneliti, pengguna
const milestones=[
  [1200,1,1,0,50],[6500,2,1,1,100],[25000,2,2,2,160],
  [95000,3,3,2,250],[300000,4,4,3,380],[850000,4,5,4,470],
  [2250000,5,6,5,580],[5600000,6,8,6,750],[12500000,6,9,7,900],
  [26000000,7,11,8,1050],[52000000,8,13,9,1250],
  [96000000,8,15,10,1500],[180000000,9,18,12,1800]
]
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
const fmt=value=>Math.floor(value).toLocaleString('id-ID')
const skillSlots=[0,2,3,1]
const capacities=[3,5,8,12,16,20,24,30,36,42,48,54,60,64]
const classes=['Legacy','Basic','Entry','Standard','Advanced','Professional','Workstation','Enterprise','Industrial','Research','Supercomputer','Quantum','Orbital','Interstellar']
const parts=['CPU','GPU','RAM','SSD']
const specialties=['INT','ART','Kreativitas','Coding']
const output=rank=>[1,2,3,5,7,10,14][rank] ?? Math.round(14*1.105**(rank-6))
const chapterOf=rank=>Math.min(13,Math.floor(rank/7))
function production(skill){
  return state.pcs.reduce((sum,pc)=>sum+output(pc[skillSlots[skill]]),0)
}
function quality(){
  return Math.floor(state.resources.reduce((sum,n)=>sum+Math.log2(1+n/1000),0))
}
function multiplier(){
  const hardware=skills.reduce((sum,_,i)=>sum+Math.log2(1+production(i)),0)
  return 1+(state.pcs.length-1)*.025+hardware*.04+quality()*.01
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
  return `<h3>Kualitas AI · +${quality()}% pendapatan dasar</h3>`+skills.map((label,i)=>{
    const have=state.resources[i], need=target?.[i]
    return `<div class="meter resource"><div><strong>${label}</strong><b>${fmt(have)}</b></div>
      <div><small>+${fmt(production(i))}/s</small><small>${need?(have>=need?'✓ ':'')+'Target '+fmt(need):''}</small></div>
      ${need?`<progress aria-label="${label}" max="${need}" value="${have}"></progress>`:''}</div>`
  }).join('')+(target?`<p>${eta(trainingProgress().seconds)} · ${state.cash>=target[4]?'Dana siap':'Kurang '+money(Math.ceil(target[4]-state.cash))}</p>`:'')
}

let currentPc=0, component=0, filter=0, step=1, editing=false
const selected=new Set()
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
const costAt=(slot,rank)=>Math.round([45,56,30,38][slot]*1.14**rank)
const newPcCost=()=>Math.round(800*state.pcs.length**2.3)
const pcName=i=>state.names[i]||'PC '+(i+1)
function listed(){
  const ids=state.pcs.map((_,i)=>i)
  const rank=i=>state.pcs[i][component]
  if(filter===1) return ids.sort((a,b)=>rank(a)-rank(b))
  if(filter===2) return ids.filter(i=>rank(i)<cap() && costAt(component,rank(i))<=state.cash)
  return ids
}
function offer(){
  const changes=[]
  let cost=0,gain=0
  const highest=Math.max(...Array.from(selected,i=>state.pcs[i][component]))
  for(const i of selected){
    const rank=state.pcs[i][component]
    const end=Math.min(cap(),step===0?highest:rank+step)
    if(end<=rank) continue
    for(let r=rank;r<end;r++) cost+=costAt(component,r)
    gain+=output(end)-output(rank)
    changes.push([i,end])
  }
  return {changes,cost,gain}
}
function purchase(key){
  const plan=offer()
  const cost=key==='add'?newPcCost():plan.cost
  if(state.cash<cost) return notify('Kurang '+money(Math.ceil(cost-state.cash)))
  if(key==='add'){
    if(state.pcs.length>=capacities[state.room]) return false
    state.pcs.push([0,0,0,0])
    selected.clear()
    selected.add(state.pcs.length-1)
    editing=true
    filter=0
    $('#workbench').scrollTop=0
    step=1
  }else{
    if(!plan.changes.length) return false
    filter=0
    for(const [i,end] of plan.changes) state.pcs[i][component]=end
    state.rig=Math.max(state.rig,Math.floor(Math.max(...state.pcs.map(pc=>Math.min(...pc)))*8/99))
  }
  state.cash-=cost
  return true
}
function choices(key,labels,current){
  return '<div class="pills">'+labels.map((label,i)=>`<button data-${key}="${i}" aria-pressed="${current===i}">${label}</button>`).join('')+'</div>'
}
function overview(){
  const ids=listed(), limit=capacities[state.room]
  const full=ids.length && ids.every(i=>selected.has(i))
  $('#workbench').innerHTML=`
    <div class="title"><h2>Rig PC · ${state.pcs.length}/${limit}</h2>
    ${state.pcs.length<limit?`<button class="action" data-action="add">+ PC · ${money(newPcCost())}</button>`:'<small>Penuh</small>'}</div>
    ${choices('part',parts,component)}
    ${choices('filter',['Semua','Terlemah ↓','Bisa upgrade'],filter)}
    <div class="title"><button data-all>${full?'Batal pilih':'Pilih semua'} (${ids.length})</button><small>${specialties[component]} +${fmt(production(skillSlots.indexOf(component)))}/s</small></div>
    <div class="fleet">${ids.map(i=>{
      const pc=state.pcs[i], rank=pc[component]
      return `<button data-pick="${i}" aria-pressed="${selected.has(i)}">
        <i class="case" style="--h:${155+chapterOf(rank)*21}"></i><strong id="pc${i}"></strong>
        <small>${classes[chapterOf(rank)]}</small>
        <span>${parts.map((p,j)=>`<small class="${j===component?'focus':''}">${p} ${pc[j]+1}</small>`).join('')}</span></button>`
    }).join('')}</div>
    ${ids.length?'':'<p>Belum ada PC yang bisa di-upgrade.</p>'}
    <div class="dock"><button data-clear>Bersihkan</button><button class="action" data-edit ${selected.size?'':'disabled'}>Kelola ${selected.size} PC →</button></div>`
  for(const i of ids) $('#pc'+i).textContent=pcName(i)
}
function focusPc(index){
  currentPc=index
  selected.clear()
  selected.add(index)
  editing=true
  step=1
  filter=0
}
function workshop(animate=false){
  if(!editing) return overview()
  const computer=selected.values().next().value
  currentPc=computer
  const pc=state.pcs[computer], single=selected.size===1
  const {changes,cost,gain}=offer()
  const ranks=Array.from(selected,i=>state.pcs[i][component])
  const range=values=>Math.min(...values)===Math.max(...values)?Math.max(...values)+1:(Math.min(...values)+1)+'–'+(Math.max(...values)+1)
  const socket=(i,content)=>`<button data-part="${i}" aria-label="${parts[i]}" aria-pressed="${component===i}" class="socket part${i}" data-lv="${Math.floor(pc[i]*8/99)}">${content}</button>`
  $('#workbench').innerHTML=`
    <div class="title"><h2>Rig PC</h2><small>${state.pcs.length} / ${capacities[state.room]} PC · Ch. ${state.room+1}</small></div>
    <div class="computers"><select aria-label="Pilih komputer" id="computer"></select>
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
      <div class="parts">${parts.map((name,i)=>`<button data-part="${i}" aria-pressed="${i===component}"><b>${name} · ${range(Array.from(selected,j=>state.pcs[j][i]))}</b><small>${single?partName(i,pc[i]):specialties[i]}</small></button>`).join('')}</div>
    </div>
    <div class="scope"><button data-one aria-pressed="${single}">PC ${computer+1}</button>
    <button data-back aria-pressed="${!single}">${single?'Pilih beberapa PC':selected.size+' PC · Ubah pilihan'}</button></div>
    ${choices('step',single?['+1','+5','+10','MAX']:['+1','+5','+10','MAX','Ratakan'],[1,5,10,100,0].indexOf(step))}
    <section class="offer">${changes.length?`
      <b>${parts[component]} Lv. ${range(ranks)} → ${range(changes.map(([,r])=>r))}</b>
      <p>${single?partName(component,changes[0][1])+' · ':''}+${fmt(gain)} ${specialties[component]}/s</p>
      <button class="action" data-action="install">Upgrade ${changes.length} PC · ${money(cost)}</button>`:
      Math.min(...ranks)<cap()?'Semua sudah setara.':cap()===99?'Level maksimum.':'Level berikutnya di Chapter '+(chapterOf(cap())+2)}
    </section>
    ${state.pcs.length<capacities[state.room]?row('Tambah PC','+2,5% pendapatan dasar','add',money(newPcCost())):''}
    ${single?'<details><summary>Ganti nama PC</summary><div class="rename"><input id="pcname" aria-label="Nama PC" maxlength="16"><button data-action="rename">Simpan</button></div></details>':''}`
  const picker=$('#computer')
  if(!single) picker.add(new Option(selected.size+' PC dipilih','',true,true))
  state.pcs.forEach((machine,i)=>picker.add(new Option(pcName(i)+' · '+partName(component,machine[component]),i,false,single && i===computer)))
  picker.onchange=()=>{
    if(busy || picker.value==='') return
    focusPc(Number(picker.value))
    workshop(true)
  }
  if(single) $('#pcname').value=pcName(computer)
}
function rigClick(button){
  const d=button.dataset
  if('weak' in d) focusPc(state.pcs.reduce((best,pc,i)=>pc[component]<state.pcs[best][component]?i:best,0))
  else if('one' in d) focusPc(currentPc)
  else if('part' in d){
    component=Number(d.part)
    if(!editing && filter===2) selected.clear()
  }
  else if('filter' in d){ filter=Number(d.filter); selected.clear() }
  else if('step' in d) step=[1,5,10,100,0][Number(d.step)]
  else if('pick' in d){
    const i=Number(d.pick)
    if(!selected.delete(i)) selected.add(i)
  }else if('all' in d){
    const ids=Array.from(document.querySelectorAll('[data-pick]'),el=>Number(el.dataset.pick))
    const remove=ids.every(i=>selected.has(i))
    for(const i of ids) remove?selected.delete(i):selected.add(i)
  }else if('clear' in d) selected.clear()
  else if('edit' in d || 'back' in d){
    editing='edit' in d
    step=1
    $('#workbench').scrollTop=0
  }else return false
  workshop('edit' in d)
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
  $('#research').textContent='AI +'+quality()+'%'
  $('#model').textContent=state.ai+' · '+models[state.tier]
  $('#users').textContent=users()+' pengguna'
  const remaining=Math.ceil((state.ready-Date.now())/1000)
  $('#bonus').textContent=remaining>0?remaining+'s':'+'+(5+state.staff)+'s'
  const {seconds,progress}=trainingProgress()
  $('#status').textContent=targets[state.tier]?'Training · '+eta(seconds):'Model maksimal'
  $('.console progress').value=progress
  $('#train').textContent='My AI'
  if(page===2 && !editing && filter===2 && listed().length!==document.querySelectorAll('[data-pick]').length) overview()
  const live=page===1 && $('article [data-training]')
  if(live) live.innerHTML=trainingView()
  for(const key of ['pc','server','staff']){
    const value=key==='pc'?state.rig+1:state[key]
    $('.'+key).dataset.rank=value>(key==='staff'?0:1)?'Lv.'+value:''
  }
  if(page===0) displayRoom(state)
  $('.scene').classList.toggle('training',seconds>0)
  document.querySelectorAll('nav button').forEach((el,i)=>el.toggleAttribute('aria-current',i===page))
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
    article.innerHTML='<b>'+models[state.tier]+' · '+next+'/9</b><div data-training>'+trainingView()+'</div>'+
      (next<models.length?row('Rilis '+models[next],'Stat tetap tersimpan','release',money(targets[state.tier][4])):'')
  }
  if(page===3) article.innerHTML=`<div class="team"><i class="face"></i><div><b>${state.staff} peneliti</b><small>Tim riset · ${rooms[state.room]}</small></div></div>
    <div class="team-stats"><b>+${state.staff*15} pengguna</b><b>${5+state.staff}s training</b></div>`+upgrade('staff')
  if(page===4){
    article.innerHTML='<b>Chapter '+(state.room+1)+'/14 · '+rooms[state.room]+' · '+capacities[state.room]+' PC</b>'+
      (state.room<13?checklist('room')+row(rooms[state.room+1],'+25% pengali dasar','room',money(price('room'))):'<p>Interstellar AI tercapai.</p>')+
      upgrade('server')+'<label>Nama perusahaan<input maxlength="18" id="lab"></label><label>Nama model<input maxlength="14" id="ai"></label><button class="action" data-action="name">Simpan nama</button>'
    $('#lab').value=state.name
    $('#ai').value=state.ai
  }
  if(!dialog.open) dialog.show()
}
function act(key){
  if(key==='install' || key==='add') return purchase(key)
  if(key==='rename'){
    state.names[selected.values().next().value]=$('#pcname').value.trim()
    return true
  }
  if(key==='research'){
    if(Date.now()<state.ready) return false
    state.resources=state.resources.map((n,i)=>n+(5+state.staff)*production(i))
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
  state.pcs ??= [Array(4).fill(state.rig)]
  const migrating=!state.resources || !state.pcVersion
  state.names ??= {}
  if(!state.pcVersion){
    state.pcs=state.pcs.map(pc=>pc.map(rank=>[0,3,6,10,15,21,28,35,42][rank]))
    state.pcVersion=1
    state.resources ??= state.skills.map(value=>value*60)
    state.resources=state.resources.map((n,i)=>n+(state.points||0)+(targets[state.tier-1]?.[i]||0))
    delete state.points
  }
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
    if(!button || busy) return
    settle()
    if(page===2 && rigClick(button)) return
    if(button.dataset.page!==undefined){
      if(Number(button.dataset.page)===2) focusPc(currentPc)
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
