import {stats,slots,rarity,price,cost,names,unlock} from './game.js?v=account6'
import './sky.js?v=5'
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
const units=[],portraits=[]
function notice(msg){
  clearTimeout(toast)
  $('notice').textContent=msg
  $('notice').hidden=false
  toast=setTimeout(()=>$('notice').hidden=true,1800)
}
function create(){
  if(!this.textures.exists('party')||!this.textures.exists('actors'))return window.rpgFail('Sprite gagal dimuat')
  scene=this
  frames.forEach(([x,y,w,h],i)=>this.textures.get('actors').add('p'+i,0,...[x,y,w,h].map(v=>Math.round(v*888/1774))))
  const sheet=this.textures.get('party')
  const {width,height}=sheet.getSourceImage()
  for(let i=0;i<4;i++)sheet.add('h'+i,0,i%2*width/2,Math.floor(i/2)*height/2,width/2,height/2)
  for(let i=0;i<8;i++){
    const key=i===1||i>=5?'actors':'party'
    const frame=['h0','p0','h1','h2','h3'][i]||'p4'
    if(i<5)portraits.push(this.textures.getBase64(key,frame))
    const sprite=this.add.sprite(0,0,key,frame).setOrigin(.5,1)
    const bar=this.add.rectangle(-21,4,42,4,0x080911).setOrigin(0)
    const fill=this.add.rectangle(-21,4,42,3,i<5?0x60ed97:0xf76356).setOrigin(0)
    const node=this.add.container(0,0,[this.add.ellipse(0,0,49,11,0x000000,.5),sprite,bar,fill]).setVisible(false)
    units.push({node,sprite,fill})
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
  $('level').textContent=profile.nickname+' · Lv. '+s.level
  $('xp').style.width=s.xp+'%'
  $('gold').textContent=s.gold
  $('run').textContent=s.wave?'Menara · Wave '+n:'Chapter '+Math.ceil(n/50)+'  ·  '+((n-1)%50+1)+'/50'
  const all=[...s.party,...s.mobs]
  units.forEach(({node,sprite,fill},i)=>{
    const a=all[i]
    node.setVisible(!!a?.hp)
    if(!a)return
    const boss=a.art===7
    const [x,y]=[[135,270],[140,363],[47,222],[47,318],[49,411]][i]||
      (boss?[300,345]:s.mobs.length===2?[[294,268],[318,365]][i-5]:[[314,225],[265,320],[324,410]][i-5])
    node.setPosition(x,y).setDepth(y)
    if(i>=5)sprite.setFrame('p'+a.art)
    sprite.setScale((boss?150:i<5?81:a.art===6?78:63)/sprite.height)
    fill.scaleX=a.hp/a.max
  })
  $('cards').innerHTML=s.party.map((a,i)=>'<button data-hero="'+i+'" class="'+(!a.hp?'faint':a.energy===100?'charged':'')+'"><img src="'+portraits[i]+'">'+(s.best<unlock[i]?'1-'+unlock[i]:names[i])+'<div class="bar"><i style="width:'+100*a.hp/a.max+'%"></i></div><div class="bar"><i class="energy" style="width:'+a.energy+'%"></i></div></button>').join('')
}
const wait=ms=>new Promise(done=>scene.time.delayedCall(ms/speed,done))
async function animate(e){
  const {node,sprite}=units[e.from],target=units[e.to]
  const duration=e.ult?1200:e.heal?700:600
  const x=node.x,y=node.y
  node.setDepth(600)
  const ranged=e.from>=2&&e.from<=4
  const tween=(targets,props,ms)=>scene.tweens.add({targets,...props,duration:ms/speed})
  const tint=e.heal?0x65ffab:e.ult?0xffc858:0xb477ff
  if(ranged){
    const shot=e.from===2?scene.add.rectangle(x,y-43,36,4,0xffdd94):scene.add.circle(x,y-43,e.ult?15:8,tint)
    shot.setDepth(650).setRotation(Math.atan2(target.node.y-y,target.node.x-x))
    tween(shot,{x:target.node.x,y:target.node.y-34},duration*.42)
    tween(sprite,{y:-13},duration*.2)
    await wait(duration*.42)
    shot.destroy()
    tween(sprite,{y:0},duration*.2)
  }else{
    if(e.from===1)sprite.setFrame('p1')
    tween(node,{x:target.node.x+(e.from<5?-56:56),y:target.node.y},duration*.32)
    await wait(duration*.32)
    if(e.from===1)sprite.setFrame('p3')
    await wait(duration*.1)
  }
  target.sprite.setTintFill(e.heal?0x75ffc1:0xffffff)
  if(e.ult)scene.cameras.main.shake(120,.005)
  const label=scene.add.text(target.node.x,target.node.y-76,(e.heal?'+':'−')+e.amount+(e.crit?'!':''),{font:'bold 22px Arial',color:e.heal?'#76ff98':e.from>=5?'#ff8989':'#ffe080',stroke:'#101620',strokeThickness:4}).setOrigin(.5).setDepth(700)
  tween(label,{y:label.y-38,alpha:0},duration*.58)
  await wait(duration*.14)
  target.sprite.clearTint()
  if(!e.remaining)target.node.setVisible(false)
  if(e.from===1)sprite.setFrame('p0')
  tween(node,{x,y},duration*.32)
  await wait(duration*.44)
  label.destroy()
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

function inspect(i){
  view='hero'
  activeTab('char')
  const a=s.party[i],p=stats(s)
  $('heading').textContent=names[i]+' · '+['Tank','Fighter','Archer','Mage','Healer'][i]
  $('content').innerHTML='<img class="portrait" src="'+portraits[i]+'"><p>'+(s.best<unlock[i]?'Terbuka di tahap 1-'+unlock[i]:'HP '+a.hp+'/'+a.max+' · Energi '+a.energy+'/100')+'</p>ATK tim '+p.attack+' · DEF tim '+p.defense
  if(!modal.open)modal.showModal()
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
      await animate(event)
      if(event.win!==undefined){
        const item=event.item
        notice(event.win?(event.gold?'+'+event.gold+' emas':'Wave selesai')+(item?' · '+slots[item.type]+' '+rarity[item.rank]+(item.sold?' terjual':''):''):s.wave?'Menara selesai · Wave '+s.wave:'Kalah · Kembali berlatih')
        delay=550
      }
    }
    const changed=action==='tower'&&!!s.wave!==!!next.wave
    s=next
    render()
    if(action==='tower'){
      switching=false
      if(changed){
        if(view==='tower')modal.close()
        notice(s.wave?'Menara Abadi · Wave 1':'Kembali ke chapter')
      }else towerMessage('Mode belum berubah. Coba lagi.')
    }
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
$('fight').onclick=()=>{if(modal.open)modal.close();activeTab('fight')}
$('char').onclick=()=>{
  if(!s)return notice('Memuat progres…')
  view='char'
  const p=stats(s)
  $('heading').textContent='Party · Lv. '+s.level
  $('content').innerHTML='<p>ATK '+p.attack+' · DEF '+p.defense+' · EXP '+s.xp+'/100</p>'+names.map((name,i)=>
    '<button class="member" data-member="'+i+'"><img src="'+portraits[i]+'">'+name+'<span>'+(s.best<unlock[i]?'Tahap 1-'+unlock[i]:['Tank','Fighter','Archer','Mage','Healer'][i])+'</span> ›</button>').join('')
  modal.showModal()
  activeTab('char')
}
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
  if(i!==undefined)inspect(+i)
}
$('bag').onclick=()=>{if(s)inventory(selected)}
$('close').onclick=()=>modal.close()
modal.onclose=()=>{view='';activeTab('fight')}
$('content').onclick=e=>{
  const d=e.target.closest('button')?.dataset
  if(d?.member!==undefined)inspect(+d.member)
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
function begin(){
  if(!ready||expired)return
  if(registering){editProfile();return}
  if(!s)return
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
if(token)window.rpgEngine.then(()=>new Phaser.Game({type:Phaser.CANVAS,width:390,height:520,parent:'scene',transparent:true,pixelArt:true,
 scene:{preload(){this.load.on('loaderror',()=>window.rpgFail('Sprite gagal dimuat'));this.load.image('actors','/rpg/actors.webp');this.load.image('party','/rpg/party.webp')},create,
 update(t){units.forEach(({sprite},i)=>{if(!scene.tweens.isTweening(sprite))sprite.y=2*Math.sin(t/240+i)})}}})).catch(()=>window.rpgFail('Mesin game gagal dimuat'))
