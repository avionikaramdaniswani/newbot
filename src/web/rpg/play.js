import {showFigure,animateFigure} from './figures.js?v=team1'
import {heroes,tiers} from './heroes.js?v=team1'
import {attack,idle,prepareClip} from './combat.js?v=team1'
import {official,roster as byName,skills,bonuses,bonus,team,maxHP,power} from './skills.js?v=team1'
import {stats,slots,rarity,price,cost,names,unlock} from './game.js?v=team1'

const $=id=>document.getElementById(id)
const modal=document.querySelector('dialog')
if(typeof modal.showModal!=='function'){
  modal.showModal=()=>{modal.setAttribute('open','');modal.style.cssText='position:fixed;inset:0;margin:auto;z-index:10;height:fit-content'}
  modal.close=()=>{modal.removeAttribute('open');modal.onclose?.()}
}
let token=location.hash.slice(1)
try{
  token ||= sessionStorage.rpgKey
  if(token){sessionStorage.rpgKey=token;history.replaceState(null,'','/rpg')}
}catch{}
let ready=false
async function request(action,id,details={}){
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),12000)
  try{
    const res=await fetch('/rpg/action',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action,id,version:s?.version,...details}),signal:controller.signal})
    if(!res.ok)throw Error(res.status===401?'Buka ulang lewat .rpg':'Koneksi terputus')
    return await res.json()
  }finally{clearTimeout(timeout)}
}
let s,selected,timer,scene,toast,speed=1,busy=false,view='',queue=[]
let switching=false
const colors=['#dedacc','#66caff','#cd92ff','#ffbf45']
const frames=[[30,60,373,350],[463,80,329,325],[901,13,320,399],[1318,95,456,315],
  [43,558,332,308],[422,523,437,290],[879,505,356,354],[1268,443,490,429]]
const units=[],portraits=[],originalFigures=[]
function notice(msg){
  clearTimeout(toast)
  $('notice').textContent=msg
  $('notice').hidden=false
  toast=setTimeout(()=>$('notice').hidden=true,1800)
}
const density=Math.min(3,Math.max(1,Math.ceil(window.devicePixelRatio||1)))
function preloadFailure(){window.rpgFail('Sprite gagal dimuat')}
function create(){
  this.load.off('loaderror',preloadFailure)
  this.cameras.main.setZoom(density).centerOn(195,260)
  if(!this.textures.exists('party')||!this.textures.exists('actors'))return window.rpgFail('Sprite gagal dimuat')
  scene=this
  frames.forEach(([x,y,w,h],i)=>this.textures.get('actors').add('p'+i,0,...[x,y,w,h].map(v=>Math.round(v*888/1774))))
  const sheet=this.textures.get('party')
  const {width,height}=sheet.getSourceImage()
  for(let i=0;i<4;i++)sheet.add('h'+i,0,i%2*width/2,Math.floor(i/2)*height/2,width/2,height/2)
  for(let i=0;i<8;i++){
    const key=i===1||i>=5?'actors':'party'
    const frame=['h0','p0','h1','h2','h3'][i]||'p4'
    const pack=i<5?heroes[i].pack:null
    const atlas=this.cache.json.get('compact')
    if(i<5){
      originalFigures[i]=this.textures.getBase64(key,frame)
      portraits.push(pack?'/rpg/hd/Detail/'+pack+'/portrait-1024.png':originalFigures[i])
    }
    const sprite=this.add.sprite(0,0,key,frame).setOrigin(.5,1)
    if(pack)sprite.setTexture(pack,atlas.heroes[pack].idle.start).setOrigin(...atlas.origin)
    const bar=this.add.rectangle(-21,4,42,4,0x080911).setOrigin(0)
    const fill=this.add.rectangle(-21,4,42,3,i<5?0x60ed97:0xf76356).setOrigin(0)
    const node=this.add.container(0,0,[this.add.ellipse(0,0,49,11,0x000000,.5),sprite,bar,fill]).setVisible(false)
    units.push({node,sprite,fill,pack,clips:atlas.heroes[pack]})
  }
  for(let i=0;i<32;i++){
    const dot=this.add.circle(Math.random()*390,120+Math.random()*400,1,i%2?0xffda71:0x81ffdf)
    this.tweens.add({targets:dot,y:'-=95',alpha:0,duration:1400+Math.random()*2800,repeat:-1})
  }
  ready=true
  begin()
}
function render(){
  const n=s.wave||s.stage
  syncTeam()
  $('level').textContent=profile.nickname+' · Lv. '+s.level
  $('xp').style.width=s.xp+'%'
  $('gold').textContent=s.gold
  $('run').textContent=s.wave?'Menara · Wave '+n:'Chapter '+Math.ceil(n/50)+'  ·  '+((n-1)%50+1)+'/50'
  const all=[...s.party,...s.mobs]
  units.forEach(({node,sprite,fill},i)=>{
    const a=all[i]
    node.setVisible(!!a?.hp)
    if(!a)return
    if(a.hp&&units[i].pack)prepareClip(units[i],'idle')
    const boss=a.art===7
    const [x,y]=[[135,338],[140,420],[47,303],[47,380],[49,457]][i]||
      (boss?[300,386]:s.mobs.length===2?[[294,337],[318,420]][i-5]:[[314,303],[265,380],[324,457]][i-5])
    node.setPosition(x,y).setDepth(y)
    if(i>=5)sprite.setFrame('p'+a.art)
    sprite.setScale((boss?150:units[i].pack?138:i<5?81:a.art===6?78:63)/sprite.height)
    units[i].max=a.max
    fill.scaleX=a.hp/a.max
  })
  $('cards').innerHTML=s.party.map((a,i)=>'<button data-hero="'+i+'" class="'+(!a.hp?'faint':a.energy===100?'charged':'')+'"><img src="/rpg/hd/Detail/'+s.lineup[i]+'/portrait-1024.png">'+(s.best<unlock[i]?'1-'+unlock[i]:s.lineup[i])+'<div class="bar"><i style="width:'+100*a.hp/a.max+'%"></i></div><div class="bar"><i class="energy" style="width:'+a.energy+'%"></i></div></button>').join('')
}
function inventory(id){
  view='bag'
  activeTab('bag')
  const a=s.bag.find(i=>i.id===id)||s.bag.at(-1)
  selected=a.id
  const equipped=s.gear.includes(a.id)
  const diff=a.power-(s.bag.find(i=>i.id===s.gear[a.type])?.power||0)
  const icon=i=>'<span class="icon i'+i.type+'"></span>'
  $('heading').textContent=('Tas '+s.bag.length+'/32')+' · '+s.gold+' emas'
  $('content').style.setProperty('--tier',colors[a.rank])
  $('content').innerHTML='<div class="grid">'+s.bag.slice().reverse().map(i=>
    '<button data-id="'+i.id+'" class="'+(i===a?'chosen':'')+'" style="--tier:'+colors[i.rank]+'">'+icon(i)+(s.gear.includes(i.id)?'Dipakai':'+'+i.plus)+'</button>').join('')+
    '</div>'+icon(a)+'<h2 style="color:var(--tier)">'+slots[a.type]+' '+rarity[a.rank]+' +'+a.plus+'</h2><p>'+(a.type%2?'DEF':'ATK')+' +'+a.power+
    (equipped?' · Dipakai':' · Selisih '+(diff>0?'+':'')+diff)+'</p><div class="row">'+
    (equipped?'':'<button data-act="equip">Pakai</button><button data-act="sell">Jual +'+price(a)+'</button>')+
    '<button data-act="upgrade" '+(a.plus>=10||s.gold<cost(a)?'disabled':'')+'>'+(a.plus>=10?'Maksimal':'Tempa +2 · '+cost(a)+' emas')+'</button></div>'
  $('content').insertAdjacentHTML('beforeend','<p><label>Jual otomatis <select id="filter">'+['Saat tas penuh','Biasa','≤ Langka','≤ Epik'].map((name,i)=>'<option value="'+(i-1)+'">'+name+'</option>').join('')+'</select></label></p><small>Saat penuh, semua drop baru dijual.</small>')
  $('filter').value=s.sellRank??-1
  $('filter').onchange=e=>send('filter',Number(e.target.value))
  if(!modal.open)modal.showModal()
}



let filter='Semua',roleFilter='Semua',galleryScroll=0,inspecting=0
const page=$('characters')
function status(i){
  const slot=s.lineup.indexOf(heroes[i].name)
  return slot<0?'Cadangan':s.best>=unlock[slot]?'Aktif':'Tahap 1-'+unlock[slot]
}
function showCharacters(mode){
  view=mode
  page.hidden=false
  document.querySelector('main').classList.add('browsing')
  activeTab('char')
  page.scrollTop=0
}
function filteredHeroes(){
  return heroes.map((_,i)=>i).filter(i=>
    heroes[i].pack&&(roleFilter==='Semua'||heroes[i].role===roleFilter)&&
    (filter==='Semua'||(filter==='Tim'?s.lineup.includes(heroes[i].name):heroes[i].tier===filter)))
}
const elements={
  Tanah:['#edbc77','M1 18 8 6l4 6 4-10 7 16Z'],
  Api:['#ff8750','M12 1Q20 8 17 13L21 10Q23 21 12 23Q0 21 5 8L9 12Q13 7 12 1'],
  Es:['#8beaff','M11 1h2v9l8-5 1 2-8 5 8 5-1 2-8-5v9h-2v-9l-8 5-1-2 8-5-8-5 1-2 8 5Z'],
  Kegelapan:['#d1a0ff','M17 2A10 10 0 1 0 22 17A10 10 0 0 1 17 2'],
  Cahaya:['#ffe282','M12 0 15 9 24 12 15 15 12 24 9 15 0 12 9 9Z'],
  Angin:['#89eabd','M2 8H15Q20 7 16 3Q23 3 21 8Q20 11 15 11H2ZM4 13H16Q23 18 14 21Q19 16 14 16H4Z'],
  Air:['#65beff','M12 1Q3 12 4 16A8 8 0 0 0 20 16Q21 12 12 1'],
  Petir:['#cb99ff','M12 1H21L14 10H20L5 24 10 14H4Z'],
  Divine:['#fff3c5','M1 4 8 9 12 2 16 9 23 4 19 19H5Z'],
  Void:['#eda5ff','M12 1 23 12 12 23 1 12ZM12 7 7 12 12 17 17 12Z']
}
function elementIcon(element){
  const [color,path]=elements[element==='Bumi'?'Tanah':element]
  return '<svg class="elementIcon" viewBox="0 0 24 24" fill="'+color+'" role="img" aria-label="'+element+'"><title>'+element+'</title><path fill-rule="evenodd" d="'+path+'"/></svg>'
}
function roster(){
  if(!s||!ready)return notice('Memuat progres…')
  showCharacters('char')
  const ids=filteredHeroes()
  const tabs=['Semua','Tim',...Object.keys(tiers).filter(t=>official.some(h=>h.tier===t))].map(t=>'<button data-tier="'+t+'" aria-pressed="'+(t===filter)+'" style="--accent:'+(tiers[t]||'#ffda83')+'">'+t+'</button>').join('')
  const roles=['Semua',...new Set(official.map(h=>h.role))].map(r=>'<button data-role="'+r+'" aria-pressed="'+(r===roleFilter)+'">'+(r==='Semua'?'Semua role':r)+'</button>').join('')
  page.innerHTML='<div class="charTop"><h1>Karakter</h1><span>'+ids.length+' hero</span></div><div class="roleTabs" aria-label="Role">'+roles+'</div><div class="filters" aria-label="Tier">'+tabs+'</div><div class="heroList">'+ids.map(i=>{
    const {tier,name,role,sheet,tile,pack,element}=heroes[i]
    const cols=sheet==='heroes'?3:4
    const pos=(tile%cols)*100/(cols-1)+'% '+Math.floor(tile/cols)*100+'%'
    const portrait='/rpg/hd/Detail/'+name+'/portrait-1024.png'
    const art=pack?'background:center/cover url('+portrait+')':'background-size:'+cols*100+'% 200%;background-image:url(/rpg/'+sheet+'.webp);background-position:'+pos
    return '<button class="heroCard tier'+tier+'" data-state="'+status(i)+'" data-member="'+i+'" style="--accent:'+tiers[tier]+'"><span class="heroArt" style="'+art+'"></span>'+
      '<strong class="badge">'+tier+'</strong>'+elementIcon(element)+'<span class="requirement">'+status(i)+'</span>'+
      '<span class="heroName">'+name+'<em>'+role+'</em></span></button>'
  }).join('')+'</div>'
  const list=page.querySelector('.heroList')
  if(!ids.length)list.innerHTML='<div class="emptyHeroes">Tidak ada hero yang cocok.<button data-reset="1">Reset filter</button></div>'
  list.scrollTop=galleryScroll
  const active=page.querySelector('.roleTabs [aria-pressed=true]')
  active.parentNode.scrollLeft=active.offsetLeft-(active.parentNode.clientWidth-active.offsetWidth)/2
}
function updateVitals(){
  const {name}=heroes[inspecting]
  const slot=s.lineup.indexOf(name)
  const a=s.party[slot],p=stats(s)
  $('vitals').textContent=a&&s.best>=unlock[slot]?'HP '+a.hp+'/'+a.max+'   ·   MP '+a.energy+'/100'+(a.shield?'   ·   Perisai '+a.shield:''):status(inspecting)
  $('numbers').innerHTML=[['HP maks.',maxHP(s,name)],['ATK',Math.round(power(p,name))],['DEF tim',+p.defense.toFixed(2)],['MP ult.',100]].map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('')
  $('lineup').textContent=s.pendingLineup?'Formasi berikutnya · '+s.pendingLineup.slice(0,team(s).length).join(' · '):'Atur formasi'
}
function inspect(i){
  if(view==='char')galleryScroll=page.querySelector('.heroList').scrollTop
  else if(page.hidden){filter='Semua';roleFilter='Semua';galleryScroll=0}
  showCharacters('hero')
  inspecting=i
  const {tier,name,role,element,title,lore}=heroes[i]

  page.style.setProperty('--tone',tiers[tier])
  page.innerHTML='<div class="charTop"><button data-roster="1">‹ Karakter</button><span>'+tier+' · '+role+' · '+element+'</span></div>'+
    '<div class="dossier"><h1>'+name+'</h1><div class="byline">'+title+'</div><div class="stage"><button data-cycle="-1" aria-label="Sebelumnya">‹</button><div class="figure"></div><button data-cycle="1" aria-label="Berikutnya">›</button></div>'+
    '<div id="vitals"></div><div class="statTitle">'+'Statistik'+' · Lv. '+s.level+'</div><div id="numbers"></div>'+
    skillPanel(name)+'<p class="story">'+lore+'</p></div>'
  showFigure(page.querySelector('.figure'),i,name,originalFigures)
  updateVitals()
}
page.onclick=e=>{
  const d=e.target.closest('button')?.dataset
  if(d?.skill!==undefined){
    const n=+d.skill
    $('skillText').textContent=skills[heroes[inspecting].name][n][1]
    page.querySelectorAll('[data-skill]').forEach(b=>b.setAttribute('aria-pressed',b===e.target.closest('button')))
    if(n!==1)page.querySelector('.idleCanvas')?.dispatchEvent(new CustomEvent('click',{detail:{pose:n===0?'attack_1':'ultimate'}}))
  }
  if(d?.lineup!==undefined)chooseSlot(heroes[inspecting].name)
  if(d?.reset){roleFilter=filter='Semua';galleryScroll=0;roster()}
  if(d?.role){roleFilter=d.role;galleryScroll=0;roster()}
  if(d?.tier){filter=d.tier;galleryScroll=0;roster()}
  if(d?.roster)roster()
  if(d?.member!==undefined)inspect(+d.member)
  if(d?.cycle){
    const ids=filteredHeroes()
    inspect(ids[(ids.indexOf(inspecting)+Number(d.cycle)+ids.length)%ids.length])
  }
}
function schedule(ms=50){
  clearTimeout(timer)
  if(ready&&s&&!expired&&!document.hidden&&!busy)timer=setTimeout(tick,ms)
}
async function tick(){
  if(busy||document.hidden)return
  busy=true
  const [action,id]=queue.shift()||[s?'turn':'load']
  let delay=45
  try{
    if(action==='tower'&&id!==!!s.wave){
      switching=false
      if(view==='tower')modal.close()
      return
    }
    const next=await request(action,id)
    const event=next.event
    delete next.event
    if(action==='turn'&&event){
      if(event.win)for(const u of units)if(u.pack&&u.node.visible)prepareClip(u,'victory')
      if(event.ult&&view==='')await announce(s.lineup[event.from])
      await attack(scene,units,event,speed)
      if(event.win)for(const unit of units)if(unit.pack&&unit.node.visible)unit.victoryAt=scene.time.now
      if(event.win!==undefined){
        const item=event.item
        notice(event.win?(event.gold?'+'+event.gold+' emas':'Wave selesai')+(item?' · '+slots[item.type]+' '+rarity[item.rank]+(item.sold?' terjual':''):''):s.wave?'Menara selesai · Wave '+s.wave:'Kalah · Kembali berlatih')
        delay=550
      }
    }
    const changed=action==='tower'&&!!s.wave!==!!next.wave
    await loadTeam(next.lineup)
    s=next
    render()
    if(action==='formation'&&(s.pendingLineup||s.lineup).join()!==id.join())notice('Formasi gagal disimpan')
    if(view==='char'&&filter==='Tim'&&event?.win){galleryScroll=page.querySelector('.heroList').scrollTop;roster()}
    if(action==='tower'){
      switching=false
      if(changed){
        if(view==='tower')modal.close()
        notice(s.wave?'Menara Abadi · Wave 1':'Kembali ke chapter')
      }else towerMessage('Mode belum berubah. Coba lagi.')
    }
    if(view==='hero')updateVitals()
    if(!page.hidden&&event?.win)document.querySelectorAll('.heroList [data-member]').forEach(b=>b.querySelector('.requirement').textContent=b.dataset.state=status(+b.dataset.member))
    if(view==='tower')refreshTower()
    if(view==='bag'&&(action!=='turn'||event?.win))inventory(selected)
  }catch(err){
    if(action==='tower')switching=false
    if(view==='tower')towerMessage(err.message)
    else notice(err.message)
    delay=3500
  }
  finally{busy=false;schedule(queue.length?10:delay)}
}
function send(action,id){
  if(!s||queue.length)return
  queue.push([action,id])
  schedule(1)
}
function towerMessage(message){
  if(view!=='tower')return notice(message)
  $('towerStatus').textContent=message
  $('switch').disabled=!s||switching
  if(!switching&&s)$('switch').textContent=s.wave?'Akhiri percobaan':'Masuk Menara'
}
function refreshTower(){
  if(!s||switching)return
  $('record').textContent='Rekor pribadi · '+s.record+' wave'
  if($('switch').disabled)towerMessage('')
  $('switch').textContent=s.wave?'Akhiri percobaan':'Masuk Menara'
}
async function openTower(){
  if(modal.open)return
  view='tower'
  activeTab('tower')
  $('heading').textContent='Menara Abadi'
  $('content').innerHTML='<p id="record"></p><button class="primary" id="switch" disabled>Memuat progres…</button><p role="status" id="towerStatus"></p><h3>Top 10 Global</h3><div id="board"></div>'
  refreshTower()
  $('switch').onclick=()=>{
    if(!s||switching)return
    switching=true
    $('switch').disabled=true
    $('switch').textContent=s.wave?'Kembali ke chapter…':'Memasuki Menara…'
    $('towerStatus').textContent=''
    queue.push(['tower',!!s.wave])
    schedule(1)
  }
  modal.showModal()
  const board=$('board')
  if(!token){board.textContent='Buka lewat .rpg untuk ikut peringkat.';return}
  board.textContent='Memuat…'
  try{
    const res=await fetch('/rpg/action',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'board'})})
    if(!res.ok)throw Error()
    const list=await res.json()
    board.textContent=list.length?'':'Belum ada rekor.'
    list.forEach(({name,wave},i)=>{
      const row=document.createElement('p')
      row.textContent=(i+1)+'. '+name+' · '+wave+' wave'
      board.append(row)
    })
  }catch{board.textContent='Peringkat belum tersedia.'}
}
function activeTab(id){
  document.querySelectorAll('nav button').forEach(button=>{
    if(button.id===id)button.setAttribute('aria-current','page')
    else button.removeAttribute('aria-current')
  })
}
$('fight').onclick=()=>{if(modal.open)modal.close();view='';page.hidden=true;document.querySelector('main').classList.remove('browsing');activeTab('fight')}
$('char').onclick=()=>{filter='Semua';roleFilter='Semua';galleryScroll=0;roster()}
$('tower').onclick=openTower
$('tower').addEventListener('touchend',e=>{
  if(e.changedTouches.length!==1)return
  const touch=e.changedTouches[0]
  if(!$('tower').contains(document.elementFromPoint(touch.clientX,touch.clientY)))return
  e.preventDefault()
  openTower()
},{passive:false})
$('speed').onclick=()=>{speed=speed%3+1;$('speed').textContent=speed+'×'}
$('cards').onclick=e=>{
  const i=e.target.closest('button')?.dataset.hero
  if(i!==undefined)inspect(heroes.indexOf(byName[s.lineup[+i]]))
}
$('bag').onclick=()=>{if(s)inventory(selected)}
$('close').onclick=()=>modal.close()
modal.onclose=()=>{view=page.hidden?'':$('vitals')?'hero':'char';activeTab(page.hidden?'fight':'char');if(view==='hero')updateVitals()}
$('content').onclick=e=>{
  const d=e.target.closest('button')?.dataset

  if(d?.id)inventory(+d.id)
  if(d?.act)send(d.act,selected)
}
$('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()}catch{notice('Layar penuh tidak didukung WebView ini')}
}

document.onvisibilitychange=()=>{
  schedule()
}
async function begin(){
  if(!ready||expired)return
  if(registering){editProfile();return}
  if(!s)return
  try{await loadTeam(s.lineup)}catch{window.rpgFail('Sprite formasi gagal dimuat');return}
  displayAvatar()
  render()
  clearTimeout(window.rpgTimer)
  $('retry').hidden=true
  schedule()
}
let profile,registering=false,expired=false,avatar=1
function locked(){
  expired=true
  clearTimeout(timer)
  clearTimeout(window.rpgTimer)
  if(modal.open)modal.close()
  $('account').hidden=false
  $('fields').hidden=true
  $('accountTitle').textContent='Masuk lewat WhatsApp'
  $('accountInfo').textContent='Ketik .rpg di grup atau chat pribadi bot, lalu buka tombol Main Mution Chronicles.'
}
function displayAvatar(){
  $('profile').style.backgroundImage='url('+portraits[profile.avatar]+')'
}
function editProfile(){
  clearTimeout(window.rpgTimer)
  $('retry').hidden=true
  $('account').hidden=false
  $('cancel').hidden=registering
  $('accountTitle').textContent=registering?'Pilih identitasmu':'Profil pemain'
  $('accountInfo').textContent=registering?'':('ID '+profile.playerId+' · Bergabung '+new Date(profile.joined).toLocaleDateString('id-ID'))
  $('save').textContent=registering?'Start Adventure':'Simpan'
  $('nickname').value=profile?.nickname||''
  avatar=profile?.avatar??1
  $('cinematic').checked=cinematic
  $('avatars').innerHTML=portraits.map((url,i)=>'<button type="button" aria-label="'+names[i]+'" aria-pressed="'+(i===avatar)+'"><img src="'+url+'"></button>').join('')
  Array.from($('avatars').children).forEach((button,i)=>button.onclick=()=>{
    $('avatars').children[avatar].setAttribute('aria-pressed','false')
    avatar=i
    button.setAttribute('aria-pressed','true')
  })
  $('hint').textContent='3–16 karakter · huruf, angka, atau _'
}
$('profile').onclick=()=>{if(profile&&ready)editProfile()}
$('cancel').onclick=()=>$('account').hidden=true
$('identity').onsubmit=async e=>{
  e.preventDefault()
  $('fields').disabled=true
  try{
    const data=await request(registering?'register':'profile',null,{nickname:$('nickname').value,avatar})
    cinematic=$('cinematic').checked
    try{localStorage.rpgUlt=cinematic?'on':'off'}catch{}
    if(registering){
      s=data
      profile=data.profile
      registering=false
      begin()
    }else{
      profile=data
      displayAvatar()
      render()
    }
    $('account').hidden=true
  }catch(err){$('hint').textContent=err.message}
  finally{$('fields').disabled=false}
}
async function boot(){
  if(!token)return locked()
  const data=await request('enter')
  if(data.register)registering=true
  else {s=data;profile=data.profile}
  begin()
}
boot().catch(err=>{clearTimeout(window.rpgTimer);window.rpgFail(err.message)})
if(token)window.rpgEngine.then(()=>new Phaser.Game({type:Phaser.CANVAS,width:390*density,height:520*density,parent:'scene',transparent:true,pixelArt:false,antialias:true,
 scene:{preload(){this.load.on('loaderror',preloadFailure);
  this.load.json('compact','/rpg/hd/Compact/index.json?v=team1')
  for(const {pack} of heroes.slice(0,5)){
    if(pack)this.load.spritesheet(pack,'/rpg/hd/Compact/'+pack+'.webp',{frameWidth:128,frameHeight:128})
  }
  this.load.image('actors','/rpg/actors.webp');this.load.image('party','/rpg/party.webp')},create,
 update(t){
   idle(units,t)
   if(view==='hero')animateFigure(t)
 }}})).catch(()=>window.rpgFail('Mesin game gagal dimuat'))

function skillPanel(name){
  const icons=['M4 19 18 5l3-1-1 4L6 21M3 13l8 8','M12 2 3 6v6q0 6 9 10 9-4 9-10V6Z M12 6v12','M12 1 15 9 23 12 15 15 12 23 9 15 1 12 9 9Z']
  return '<div class="skills">'+skills[name].map(([title],i)=>
    '<button data-skill="'+i+'" aria-pressed="'+(i===0)+'"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="'+icons[i]+'"/></svg><small>'+['Basic','Pasif','Ultimate'][i]+'</small>'+title+'</button>'
  ).join('')+'</div><p id="skillText">'+skills[name][0][1]+'</p><button data-lineup id="lineup">Atur formasi</button>'
}

async function loadTeam(lineup){
  const missing=lineup.filter(n=>!scene.textures.exists(n))
  if(!missing.length)return
  const load=scene.load
  await new Promise(resolve=>{
    load.once('complete',resolve)
    for(const n of missing)load.spritesheet(n,'/rpg/hd/Compact/'+n+'.webp',{frameWidth:128,frameHeight:128})
    if(!load.isLoading())load.start()
  })
  if(missing.some(n=>!scene.textures.exists(n)))throw Error('Sprite tim belum termuat')
}
function syncTeam(){
  const atlas=scene.cache.json.get('compact')
  const old=units.slice(0,5).map(u=>u.pack)
  s.lineup.forEach((pack,i)=>{
    const unit=units[i]
    if(unit.pack===pack)return
    unit.pack=pack
    unit.clips=atlas.heroes[pack]
    unit.sprite.setTexture(pack,unit.clips.idle.start).setOrigin(...atlas.origin)
  })
  for(const pack of old)if(!s.lineup.includes(pack)){
    scene.textures.remove(pack)
    if(scene.textures.exists('hd-'+pack+'-idle'))scene.textures.remove('hd-'+pack+'-idle')
  }
  const icon=$('resonance'),b=bonus(s)
  const key=team(s).join('-')
  if(icon.dataset.team===key)return
  icon.dataset.team=key
  icon.hidden=false
  icon.classList.toggle('active',!!b.name)
  icon.setAttribute('aria-label','Elemental Resonance · '+(b.name||'Belum aktif'))
  icon.innerHTML=b.element?elementIcon(b.element):'<svg viewBox="0 0 32 32"><defs><linearGradient id="prism"><stop stop-color="#73f5ff"/><stop offset=".5" stop-color="#d598ff"/><stop offset="1" stop-color="#ffe089"/></linearGradient></defs><path d="M16 2 28 13 16 30 4 13Z" fill="'+(b.name?'url(#prism)':'#8691a0')+'"/><path d="M4 13H28M16 2 11 13 16 30 21 13Z" fill="none" stroke="#1a233d"/></svg>'
  if(view==='resonance')showResonance()
}
function showResonance(){
  const b=bonus(s)
  view='resonance'
  $('heading').textContent='Elemental Resonance'
  $('content').innerHTML='<div class="resPanel"><strong>'+(b.name||'Belum aktif')+'</strong><div class="bonus">'+
    ['ATK','HP','DEF'].map((k,i)=>'<span>'+k+'<b>+'+(i===2?b.defense:b.power)+'%</b></span>').join('')+'</div>'+
    '<div class="teamIcons">'+team(s).map(n=>'<span>'+elementIcon(byName[n].element)+n+'</span>').join('')+'</div>'+
    bonuses.map(([name,count,value,def])=>'<div class="bonusRow '+(name===b.name?'on':'')+'"><b>'+name+'</b><span>'+count+(def?' berbeda':' sama')+'</span><span>+'+value+'% ATK & HP'+(def?' · +5% DEF':'')+'</span></div>').join('')+
    '<p>Hanya bonus tertinggi yang berlaku. Hero yang gugur tetap dihitung.</p></div>'
  if(!modal.open)modal.showModal()
}
$('resonance').onclick=showResonance
function chooseSlot(name){
  const arrangement=[...(s.pendingLineup||s.lineup)]
  const source=arrangement.indexOf(name)
  const count=team(s).length
  $('heading').textContent='Pasang '+name
  $('content').innerHTML='<p>Posisi mulai berlaku di wave atau tahap berikutnya.</p>'+
    arrangement.slice(0,count).map((n,i)=>'<button class="slotPick" data-position="'+i+'" '+(source===i||source>=count?'disabled':'')+'>'+elementIcon(byName[n].element)+n+'<small>Slot '+(i+1)+'</small></button>').join('')+
    (source>=count?'<p>Terbuka di tahap 1-'+unlock[source]+'.</p>':'')+
    (s.pendingLineup?'<button id="undoTeam">Batalkan perubahan</button>':'')
  for(const btn of $('content').querySelectorAll('[data-position]'))btn.onclick=()=>{
    const i=+btn.dataset.position
    if(source>=0)arrangement[source]=arrangement[i]
    arrangement[i]=name
    send('formation',arrangement)
    modal.close()
  }
  if($('undoTeam'))$('undoTeam').onclick=()=>{send('formation',s.lineup);modal.close()}
  modal.showModal()
}
let cinematic=true
try{cinematic=localStorage.rpgUlt!=='off'}catch{}
async function announce(name){
  if(!cinematic||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const banner=$('ultimate')
  banner.style.setProperty('--glow',elements[byName[name].element][0])
  banner.innerHTML='<img src="/rpg/hd/Detail/'+name+'/portrait-1024.png"><div><small>'+name+'</small>'+skills[name][2][0]+'</div>'
  banner.hidden=false
  const ms=800/speed
  await banner.animate?.([{opacity:0,transform:'translateX(-35%)'},{opacity:1,transform:'none',offset:.24},{opacity:1,offset:.78},{opacity:0,transform:'translateX(12%)'}],ms).finished.catch(()=>{})
  banner.hidden=true
}
