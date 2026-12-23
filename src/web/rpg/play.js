import {maxPlus,mainStats,subValue,labels,slugOf,bonuses as gearSets} from './gear.js?v=stats44'
import {openSummon,updatePool,finishSummon,summoning,syncClock} from './summon.js?v=stats44'
import {gateFor,town,building,refreshHaven} from './haven.js?v=stats44'
import {showFigure,animateFigure} from './figures.js?v=art42'
import {paintedHeroes,heroes,tiers,galleryIds} from './heroes.js?v=art42'
import {attack,idle,prepareClip} from './combat.js?v=art42'
import {cardName,selectedCard,official,roster as byName,skills,bonuses,bonus,team} from './skills.js?v=stats44'
import {equipment,gearIcon,ascensionCost,maxCP,slotCost,salvage,expendable,accountGain,accountTarget,lockedAt,unlocks,boosts,banners,stats,slots,rarity,price,cost,names,limits,copies,teamCP,levelQuote,owner,stones,chance,checkpoint,restart,floorInfo,milestones} from './game.js?v=stats44'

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
    syncClock(res.headers.get('date'))
    return await res.json()
  }finally{clearTimeout(timeout)}
}
let s,selected,timer,scene,toast,speed=1,busy=false,view='',queue=[]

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
function loadPack(loader,name){
  if(paintedHeroes.has(name))loader.image(name,'/rpg/hd/Detail/'+name+'/battle.webp?v=art42')
  else loader.spritesheet(name,'/rpg/hd/Compact/'+name+'.webp',{frameWidth:128,frameHeight:128})
}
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
      portraits.push(pack?portrait(pack):originalFigures[i])
    }
    const sprite=this.add.sprite(0,0,key,frame).setOrigin(.5,1)
    if(pack)sprite.setTexture(pack,paintedHeroes.has(pack)?undefined:atlas.heroes[pack].idle.start).setOrigin(...atlas.origin)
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
  syncTeam()
  $('cards').classList.toggle('eternal',s.record>=10000)
  $('level').textContent='Lv. '+s.level+' · '+(s.record>=5000?'Penakluk ':'')+profile.nickname
  $('accountCP').textContent=fmt(teamCP(s))+' CP'
  $('xp').style.width=(100*s.xp/accountTarget(s))+'%'
  if(view==='progress')refreshProgress()
  if(!$('account').hidden&&profile)$('accountProgress').textContent=levelInfo()
  $('gold').textContent=short(s.gold)
  $('gemCount').textContent=short(s.gems)
  $('buffs').innerHTML=s.buffs.map((b,i)=>b?'<span>'+['Gold','EXP'][i]+' +'+boosts[b.tier]+'% · '+clock(b)+'</span>':'').join('')
  $('run').textContent='Floor '+s.wave+'  ›'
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
  const cards=$('cards')
  const key=s.lineup.join('/')+'/'+s.activeCount
  if(cards.dataset.team!==key){
    cards.innerHTML=s.lineup.map((name,i)=>'<button data-hero="'+i+'"><img src="'+portrait(name)+'" alt="'+name+'">'+(i>=s.activeCount?'Terkunci':name)+'<div class="bar"><i></i></div><div class="bar"><i class="energy"></i></div></button>').join('')
    cards.dataset.team=key
  }
  s.party.forEach((a,i)=>{
    const card=cards.children[i]
    card.className=!a.hp?'faint':a.energy===100?'charged':''
    const [hp,mp]=card.querySelectorAll('i')
    hp.style.width=100*a.hp/a.max+'%'
    mp.style.width=a.energy+'%'
  })
}
const fmt=n=>Number(n).toLocaleString('id-ID')
let bagHero='Zuri',trained=0
const portrait=n=>'/rpg/hd/Detail/'+n+'/portrait-384.webp?v=art42'
document.addEventListener('error',e=>{
  const img=e.target
  if(img.tagName!=='IMG'||!img.src.includes('/rpg/hd/Detail/'))return
  if(img.src.endsWith('portrait-384.webp?v=art42'))img.src=new URL('portrait-1024.png?v=art42',img.src).href
  else if(img.src.endsWith('portrait-1024.png?v=art42'))img.src=new URL('hero-768.png?v=art42',img.src).href
},true)
function wallet(){
  return '<div class="wallet">'+[['Emas',s.gold],['EXP',s.exp],['Batu',s.stones],['Buku',s.books],['Kristal',s.crystals],['Scroll',s.scrolls]].map(([k,v])=>'<span>'+k+' <b>'+fmt(v)+'</b></span>').join('')+'</div>'
}
const compact=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1})
const short=n=>compact.format(n)
const clock=b=>{
  const sec=Math.ceil(b.ms/1000)
  return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
}
const scrollName=i=>['Gold','EXP'][Math.floor(i/3)]+' Scroll '+['I','II','III'][i%3]
let bagTab=0,chosen=0,gearType=-1
function suppliesPanel(tabs){
  const material=bagTab===2
  const items=material?[['Batu',s.stones,'Bahan tempa equipment.'],['Buku',s.books,'Menaikkan level skill.'],['Kristal',s.crystals,'Digunakan bersama duplikat untuk Ascension.']]:
    [['Summon Scroll',s.scrolls,'Satu panggilan hero tanpa Gems.'],...s.boostItems.map((count,i)=>[scrollName(i),count,'+'+boosts[i%3]+'% '+(i<3?'Gold':'EXP hero dan XP akun')+' dari battle selama 30 menit aktif.']),['Limited Scroll',s.limitedScrolls||0,'Satu tarikan Limited. Hadiah terakhir Event Pass.']]
  const [name,count,desc]=items[chosen]
  const b=!material&&chosen&&chosen!==7?s.buffs[Math.floor((chosen-1)/3)]:null
  const blocked=b&&b.tier!==(chosen-1)%3
  const cards=items.map(([label,num],i)=>{
    const color=material?['#9dbad3','#87efcf','#b49aff'][i]:i?['#88dca0','#73c9ff','#ca95ff'][(i-1)%3]:'#ffcb74'
    const shape=material?['M2 14V9H4V6H9V4H14V7H17V10H19V16H2Z','M3 3H16V15H5V17H16V19H3Z','M6 3H14V5H17V10H15V14H12V18H8V14H5V10H3V5H6Z'][i]:'M3 2H18V6H16V17H14V19H1V14H4V6H2V3H3Z'
    return '<button data-stock="'+i+'" aria-pressed="'+(i===chosen)+'" style="--ink:'+color+'"><svg viewBox="0 0 20 20" shape-rendering="crispEdges"><path fill="'+color+'" d="'+shape+'"/><path fill="#fff9" d="M5 3H15V5H5ZM6 7H8V12H6Z"/><path fill="#15193277" d="M4 14H16V16H4Z"/><path fill="'+(i>3?'#437fe5':'#a55e25')+'" d="M9 7H13V9H15V11H13V13H9V11H7V9H9Z"/></svg><small>'+label+'</small><b>×'+fmt(num)+'</b></button>'
  }).join('')
  $('heading').textContent='Tas'
  $('content').innerHTML=tabs+'<div class="stock">'+cards+'</div><h3>'+name+'</h3><p>'+desc+'</p>'+
    (material?'':(!chosen||chosen===7)?'<button data-pool class="wide">Buka Summon</button>':'<button class="wide" data-use="'+(chosen-1)+'" '+(!count||blocked?'disabled':'')+'>'+(blocked?'Tier lain aktif':b?'Tambah 30 menit':count?'Gunakan':'Belum dimiliki')+'</button>')+'<div id="feedback" role="status"></div>'
}
function effectText(line){
  return Object.entries(line).map(([key,v])=>labels[key]+' +'+fmt(v)+(key.startsWith('flat')?'':'%')).join(' · ')
}
function setInfo(item,h){
  const slug=slugOf(item)
  const count=h.gear.filter(id=>{const i=id&&s.bag.find(x=>x.id===id);return i&&slugOf(i)===slug}).length
  return '<details class="setInfo"><summary>'+equipment(item).set+' · '+count+'/6</summary>'+
    gearSets[slug].map((line,i)=>'<div class="'+(count>=2*i+2?'on':'')+'">'+(2*i+2)+' · '+effectText(line)+'</div>').join('')+'</details>'
}
function gearPanel(i,wearer){
  const key=wearer||bagHero,h=s.heroes[key]
  const projected={...h,gear:[...h.gear]}
  projected.gear[i.type]=i.id
  const delta=stats({...s,heroes:{...s.heroes,[key]:projected}},key).cp-stats(s,key).cp
  const blocked=lockedAt(s,'upgrade')||s.gold<cost(i)||s.stones<stones(i)
  return '<section class="itemStats"><header>'+gearIcon(i)+'<div><b style="color:'+rankColor(i.rank)+'">'+equipment(i).name+' +'+i.plus+'/'+maxPlus(i)+'</b><small>'+rarity[i.rank]+' · '+slots[i.type]+' · Lv. '+(i.estimated?'≈':'')+fmt(i.floor)+'</small></div></header>'+
    '<strong>'+effectText(mainStats(i))+'</strong>'+
    i.subs.map((sub,j)=>'<div class="subLine">'+effectText({[sub.key]:subValue(sub)})+(sub.ups?' (+'+sub.ups+')':'')+'<button data-roll="'+j+'" '+(blocked?'disabled':'')+'>Acak</button></div>').join('')+
    (i.subs.length?'<small>Acak satu stat · '+fmt(cost(i))+' emas + '+stones(i)+' batu</small>':'')+
    setInfo(i,h)+'<small>'+(wearer?'Dipakai '+key:key+' · '+(delta>0?'+':'')+fmt(delta)+' CP jika dipasang')+'</small></section>'
}
function inventory(id){
  if(!s.heroes[bagHero])bagHero=selectedCard(s,s.lineup[0])
  const tabs='<div class="bagTabs">'+['Equipment','Consumable','Material'].map((v,i)=>'<button data-tab="'+i+'" aria-pressed="'+(bagTab===i)+'">'+v+'</button>').join('')+'</div>'
  view='bag'
  activeTab('bag')
  if(!modal.open)modal.showModal()
  if(bagTab)return suppliesPanel(tabs)
  const list=s.bag.filter(i=>gearType<0||i.type===gearType)
  const a=list.find(i=>i.id===id)||list.at(-1)
  selected=a?.id
  $('heading').textContent='Tas · '+s.bag.length+'/80'
  const html=tabs+(gearType>=0?'<button data-allgear>‹ Semua · '+slots[gearType]+'</button>':'')+wallet()+'<label>Equipment untuk <select id="wearer">'+Object.keys(s.heroes).map(n=>'<option '+(bagHero===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'
  const grid='<div class="grid">'+list.slice().reverse().map(i=>
    '<button data-id="'+i.id+'" class="'+(i===a?'chosen':'')+'" style="--tier:'+rankColor(i.rank)+'">'+gearIcon(i)+slots[i.type]+' +'+i.plus+'<small>'+ (owner(s,i.id)||rarity[i.rank])+'</small></button>').join('')+'</div>'
  let panel='<p>'+(gearType>=0?'Belum ada '+slots[gearType].toLowerCase()+'.':'Tas kosong. Kalahkan musuh untuk mencari equipment.')+'</p>'
  if(a){
    const wearer=owner(s,a.id)
    panel=gearPanel(a,wearer)+'<div class="ops">'+
      (wearer?'<button data-act="unequip">Lepas</button>':'<button data-act="equip">Pakai</button><button data-act="sell">Jual · '+fmt(price(a))+'</button><button data-act="recycle">Daur ulang · '+(a.rank+1)+' batu</button>')+'</div>'+
      (a.plus>=maxPlus(a)?'<p>Tempa maksimal</p>':'<button class="wide" data-act="upgrade" '+(s.gold<cost(a)||s.stones<stones(a)?'disabled':'')+'>Tempa '+chance(a)+'% · '+fmt(cost(a))+' emas + '+stones(a)+' batu</button><small>Gagal '+(a.fails||0)+'/5 · Setelah 5 gagal, tempa berikutnya pasti berhasil.</small>')
  }
  const openSet=selected===Number($('content').querySelector('[data-id].chosen')?.dataset.id)&&$('content').querySelector('.setInfo')?.open
  const scroll=$('content').querySelector('.grid')?.scrollTop||0
  $('content').innerHTML=html+panel+grid+'<label>Jual otomatis <select id="filter">'+['Hanya saat penuh',...rarity.map(n=>'≤ '+n)].map((v,i)=>'<option value="'+(i-1)+'">'+v+'</option>').join('')+'</select></label><div id="feedback" role="status"></div>'
  if(openSet&&$('content').querySelector('.setInfo'))$('content').querySelector('.setInfo').open=true
  markLock($('content'),'[data-act=upgrade]','upgrade')
  $('content').querySelector('.grid').scrollTop=scroll
  $('wearer').onchange=e=>{bagHero=e.target.value;inventory(selected)}
  $('filter').value=s.sellRank??-1
  $('filter').onchange=e=>send('filter',Number(e.target.value))
  if(!modal.open)modal.showModal()
}
function rankColor(rank){return ['#c3cad7','#74bcff','#ca98ff','#ffd464','#ff656f','#92fff2'][rank]}

let galleryScroll=0,inspecting=0
let gallery={index:false}
function resetGallery(){gallery={index:false};galleryScroll=0}
const page=$('characters')
let inspectedCard
const heroIndex=id=>heroes.findIndex(h=>h.name===cardName(id))
function status(id){
  const name=cardName(id)
  return !s.heroes[id]?'Pratinjau':team(s).includes(name)&&selectedCard(s,name)===id?'Aktif':'Cadangan'
}
function showCharacters(mode){
  delete page.dataset.haven
  view=mode
  page.hidden=false
  document.querySelector('main').classList.add('browsing')
  activeTab('char')
  page.scrollTop=0
}
function filteredHeroes(){
  if(gallery.index)return galleryIds(s.heroes,gallery).map(i=>selectedCard(s,heroes[i].name))
  const rank=['UR','SSR','SR','R']
  return Object.keys(s.heroes).sort((a,b)=>rank.indexOf(byName[cardName(a)].tier)-rank.indexOf(byName[cardName(b)].tier)||
    s.heroes[b].level-s.heroes[a].level||s.heroes[b].stars-s.heroes[a].stars||a.localeCompare(b))
}
function formationStrip(){
  const current=team(s)
  return '<div class="formationStrip" aria-label="Tim aktif">'+Array.from({length:5},(_,slot)=>{
    const i=heroes.findIndex(h=>h.name===current[slot])
    if(i<0)return '<span aria-label="Slot kosong">◇</span>'
    const {name,tier}=heroes[i],id=selectedCard(s,name)
    return '<button data-member="'+id+'" style="--accent:'+tiers[tier]+'"><img alt="" src="'+portrait(name)+'"><b>'+name+'</b></button>'
  }).join('')+'</div>'
}
function indexFilters(){
  const field=(key,label,values)=>'<label>'+label+'<select data-choice="'+key+'">'+values.map(([id,text])=>'<option value="'+id+'" '+((gallery[key]||'')===id?'selected':'')+'>'+text+'</option>').join('')+'</select></label>'
  const roles=[...new Set(official.map(h=>h.role))].sort()
  const count=[gallery.tier,gallery.role,gallery.descending].filter(Boolean).length
  return '<details class="indexFilters"><summary>Filter'+(count?' · '+count:'')+'</summary><div>'+
    field('descending','Urutan',[['','Tier rendah ke tinggi'],[true,'Tier tinggi ke rendah']])+
    field('tier','Tier',[['','Semua tier'],...['R','SR','SSR','UR'].map(v=>[v,v])])+
    field('role','Peran',[['','Semua peran'],...roles.map(v=>[v,v])])+
    '<button data-reset="1">Atur ulang</button><button data-done="1">Selesai</button></div></details>'
}
page.addEventListener('change',e=>{
  const key=e.target.dataset.choice
  if(!key)return
  gallery[key]=key==='descending'?!!e.target.value:e.target.value
  galleryScroll=0
  roster()
  page.querySelector('.indexFilters').open=true
})
page.addEventListener('click',e=>{
  const menu=page.querySelector('.indexFilters[open]')
  if(menu&&!menu.contains(e.target))menu.open=false
},true)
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
function collectionKey(state){
  return team(state).map(n=>selectedCard(state,n)).join('/')+'|'+Object.keys(state.heroes).length
}
function roster(){
  if(!s||!ready)return notice('Memuat progres…')
  showCharacters('char')
  const ids=filteredHeroes()
  page.dataset.collectionKey=collectionKey(s)
  const index=gallery.index
  page.innerHTML='<div class="charTop"><h1>Karakter</h1>'+(index?'<span>'+ids.length+' hero</span>'+indexFilters():
    '<button class="capacity" data-expand="1">'+ids.length+'/'+s.capacity+(slotCost(s)?' ＋':'')+'</button><button data-break="1">Urai</button>')+'</div>'+
    '<div class="collectionTabs"><button data-collection="owned" aria-pressed="'+!index+'">Dimiliki</button><button data-collection="index" aria-pressed="'+index+'">Indeks</button></div>'+
    (index?'':formationStrip())+'<div class="heroList">'+ids.map(id=>{
    const {tier,name,role,element}=byName[cardName(id)]
    return '<button class="heroCard tier'+tier+'" data-state="'+status(id)+'" data-member="'+id+'" style="--accent:'+tiers[tier]+'"><span class="heroArt" style="background:none"><img loading="lazy" src="'+portrait(name)+'" alt="" style="display:block;width:100%;height:100%;object-fit:cover"></span>'+
      '<strong class="badge">'+tier+'</strong>'+elementIcon(element)+'<span class="requirement">'+(s.heroes[id]?.locked?'◆ ':'')+status(id)+'</span>'+
      '<span class="heroName">'+name+'<em>'+(s.heroes[id]?'Lv. '+s.heroes[id].level+' · '+s.heroes[id].stars+'★':role)+'</em></span></button>'
  }).join('')+'</div>'
  const list=page.querySelector('.heroList')
  if(!ids.length)list.innerHTML='<div class="emptyHeroes">Tidak ada hero yang cocok.<button data-reset="1">Atur ulang</button></div>'
  list.scrollTop=galleryScroll
}
const gearPaths=[
  'M5 19 18 6l3-3-1 5L7 21M4 13l7 7M3 21l4-4',
  'M4 6 9 3q3 7 6 0l5 3-2 5-2-1v11H8V10l-2 1Z',
  'M7 7a8 8 0 1 0 10 0M8 5l4-3 4 3-4 5Z',
  'M3 3q0 10 9 11 9-1 9-11M12 14l4 4-4 4-4-4Z',
  'M4 19V10a8 8 0 0 1 16 0v9l-5 2v-8l5-2M4 11l5 2v8Z',
  'M5 3h10l-1 10 7 4v3H4v-5l2-3ZM5 7h9M5 16h8'
]
function updateVitals(){
  const {name}=heroes[inspecting],h=s.heroes[inspectedCard]
  const slot=selectedCard(s,name)===inspectedCard?s.lineup.indexOf(name):-1,a=s.party[slot],p=stats(s,inspectedCard)
  const [,cap,stars]=limits(name)
  $('vitals').innerHTML=h?'<strong>'+'★'.repeat(h.stars)+'☆'.repeat(stars-h.stars)+'</strong><span>Lv. '+h.level+' / '+cap+'</span><b>CP '+fmt(p.cp)+'</b>':'Belum dimiliki · '+(name==='Veya'?'Floor 10 atau Summon':banners.some(b=>b.name===name)?'Limited':'Standard')
  $('lockCard').hidden=!h
  $('lockCard').textContent=h?.locked?'Buka kunci':'Kunci'
  const gearKey=[name,!!h,h?.gear,...s.bag.filter(x=>h?.gear.includes(x.id)).map(x=>x.plus)].join(':')
  const row=$('gearRow')
  if(row.dataset.gearKey!==gearKey){
    row.dataset.gearKey=gearKey
    row.innerHTML=slots.map((label,i)=>{
    const item=s.bag.find(x=>x.id===h?.gear[i])
    return '<button data-gear="'+(item?.id||0)+'" data-type="'+i+'" '+(h?'':'disabled')+' aria-label="'+label+'" style="--rank:'+(item?rankColor(item.rank):'#8294ac')+'">'+(item?gearIcon(item):'<svg viewBox="0 0 24 24"><path d="'+gearPaths[i]+'"/></svg>')+'<small>'+(item?'+'+item.plus:label)+'</small></button>'
    }).join('')
  }
  $('numbers').innerHTML=[['HP',p.max],['ATK',p.attack],['DEF',p.defense],['Crit',Math.round(p.critical*100)+'%'],['Crit DMG',Math.round(p.multiplier*100)+'%'],['MP',a&&slot<s.activeCount?a.energy+'/100':'—']].map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('')
  const extras=$('gearEffects')
  const worn=h?.gear.map(id=>id&&s.bag.find(i=>i.id===id)).filter(Boolean)||[]
  extras.hidden=!worn.length
  const lines=Object.entries(p.gear).filter(([,v])=>v>0)
  const html=lines.map(([k,v])=>'<div>'+effectText({[k]:v})+'</div>').join('')+
    [...new Map(worn.map(i=>[slugOf(i),i])).values()].map(i=>setInfo(i,h)).join('')
  if(extras.dataset.key!==html){extras.dataset.key=html;extras.innerHTML='<summary>Bonus equipment</summary>'+html}
  $('lineup').hidden=!h
  $('lineup').textContent=s.pendingLineup?'Formasi berikutnya · '+s.pendingLineup.slice(0,s.activeCount).join(' · '):'Atur formasi'
  const panel=$('growth')
  if(!h){delete panel.dataset.key;panel.replaceChildren();return}
  const l=h.skills[trained],need=copies[h.stars],q=levelQuote(s,inspectedCard,1)
  const key=[s.level,name,h.level,h.stars,h.gear,h.skills,trained,s.gold,s.exp,s.crystals,s.books,s.version&&s.bag.filter(i=>h.gear.includes(i.id)).map(i=>i.plus)].join('/')
  if(panel.dataset.key===key)return
  panel.dataset.key=key
  panel.innerHTML='<button class="wide" data-grow="skill" '+(l===10||s.books<l||s.gold<l*l*250?'disabled':'')+'>'+skills[name][trained][0]+' · Lv. '+l+(l<10?' → '+(l+1)+' · '+s.books+'/'+l+' buku + '+fmt(l*l*250)+' emas':' MAX')+'</button>'+
    '<h3>Upgrade level</h3><div class="budget">'+fmt(s.gold)+' emas · '+fmt(s.exp)+' EXP</div>'+(h.level<cap?'<small>Level berikutnya · '+fmt(q.need)+' EXP + '+fmt(q.needGold)+' emas</small><div class="ops">'+[1,10,400].map(count=>{
      const x=levelQuote(s,inspectedCard,count)
      return '<button data-grow="level" data-count="'+count+'" '+(!x.levels?'disabled':'')+'>'+(count===400?'MAX ':'')+'+'+(x.levels||(count===400?0:count))+(x.levels?'<small>'+fmt(x.exp)+' EXP<br>'+fmt(x.gold)+' emas</small>':'')+'</button>'
    }).join('')+'</div>':'')+
    (h.stars<stars?'<button class="wide" data-grow="ascend">Naik ke '+(h.stars+1)+'★ · '+need+' kartu + '+ascensionCost(name,h.stars)+' kristal</button>':'<p>Bintang maksimal</p>')
  markLock(panel,'[data-grow=skill]','skill')
  markLock(panel,'[data-grow=ascend]','ascend')
}
function inspect(id){
  inspectedCard=id
  const i=heroIndex(id)
  trained=0
  if(view==='char')galleryScroll=page.querySelector('.heroList').scrollTop
  else if(page.hidden){resetGallery()}
  showCharacters('hero')
  inspecting=i
  const {tier,name,role,element,title,lore}=heroes[i]

  page.style.setProperty('--tone',tiers[tier])
  page.innerHTML='<div class="charTop heroHead"><button data-roster="1" aria-label="Kembali">‹</button><h1>'+id+'</h1><span>'+role+'</span><button class="elementTag" data-element>'+elementIcon(element)+element+'</button><b>'+tier+'</b></div>'+
    '<div class="dossier"><div class="stage"><button data-cycle="-1" aria-label="Sebelumnya">‹</button><div class="figure"></div><button data-cycle="1" aria-label="Berikutnya">›</button></div>'+
    '<div id="vitals"></div><div class="cardLimit"><span>CP maks. <b>'+fmt(maxCP(name))+'</b> · Lv. '+limits(name)[1]+' · 6★<small>Skill 10 · Tanpa gear & formasi</small></span><button id="lockCard" data-lock="1"></button></div><div id="gearRow" class="gearSix"></div><div class="statTitle">Statistik</div><div id="numbers"></div><details id="gearEffects"></details>'+
    '<div class="statTitle">Skill</div>'+skillPanel(name)+'<details><summary>'+title+'</summary><p class="story">'+lore+'</p></details></div>'
  showFigure(page.querySelector('.figure'),i,name,originalFigures)
  updateVitals()
}
page.onclick=e=>{
  const d=e.target.closest('button')?.dataset
  const name=heroes[inspecting]?.name
  if(d?.place)return visit(d.place)
  if(d?.claim!==undefined)return send('claimPass',{index:+d.claim,week:s.pass.week})
  if(d?.buy!==undefined)return send('buyScroll',+d.buy)
  if(d?.smith!==undefined)return send('upgrade',+d.smith)
  if(d?.element!==undefined)showResonance()
  if(d?.gear!==undefined){bagTab=0;gearType=+d.type;bagHero=inspectedCard;inventory(+d.gear)}
  if(d?.lock)return send('lockCard',{name:inspectedCard,locked:!s.heroes[inspectedCard].locked})
  if(d?.expand)return expandCards()
  if(d?.break)return pickCards(false)
  if(d?.grow==='ascend')return pickCards(true)
  if(d?.grow)send(d.grow,{name:inspectedCard,count:+d.count||1,skill:trained})
  if(d?.skill!==undefined){
    trained=+d.skill
    updateVitals()
    const n=+d.skill
    $('skillText').textContent=skills[heroes[inspecting].name][n][1]
    page.querySelectorAll('[data-skill]').forEach(b=>b.setAttribute('aria-pressed',b===e.target.closest('button')))
    if(n!==1)page.querySelector('.idleCanvas')?.dispatchEvent(new CustomEvent('click',{detail:{pose:n===0?'attack_1':'ultimate'}}))
  }
  if(d?.lineup!==undefined)chooseSlot(inspectedCard)
  if(d?.collection){gallery.index=d.collection==='index';galleryScroll=0;roster()}
  if(d?.done)page.querySelector('.indexFilters').open=false
  if(d?.reset){gallery={index:true};galleryScroll=0;roster()}
  if(d?.roster)roster()
  if(d?.member!==undefined)inspect(d.member)
  if(d?.cycle){
    const ids=filteredHeroes()
    inspect(ids[(ids.indexOf(inspectedCard)+Number(d.cycle)+ids.length)%ids.length])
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
    const next=await request(action,id)
    const event=next.event
    delete next.event
    if(action==='turn'&&event){
      if(event.win)for(const u of units)if(u.pack&&u.node.visible)prepareClip(u,'victory')
      if(event.ult&&view===''&&!summoning())await announce(s.lineup[event.from])
      await attack(scene,units,event,speed)
      if(event.win)for(const unit of units)if(unit.pack&&unit.node.visible)unit.victoryAt=scene.time.now
      if(event.win!==undefined){
        const item=event.item
        notice(event.win?'+'+fmt(event.gold)+' emas'+(event.firstGold?' (termasuk bonus)':'')+' · +'+fmt(event.exp)+' EXP · +'+fmt(event.accountXP)+' XP akun'+(event.gems?' · +'+event.gems+' Gems':'')+(event.scroll!=null?' · '+scrollName(event.scroll):'')+(event.milestone?' · '+event.milestone:item?' · '+rarity[item.rank]:''):(next.losses>=3?'Auto Recovery':'Kalah')+' · Floor '+event.floor+' → '+next.wave)
        delay=event.win?550:2000
      }
    }
    await loadTeam(next.lineup)
    s=next
    render()
    if(event?.accountLevel){
      const opened=Object.entries(unlocks).filter(([key,[lv]])=>lv===s.level&&!s.previousAccess.includes(key)).map(([,v])=>v[1])
      const msg='Akun naik ke Lv. '+s.level+(opened.length?' · '+opened.join(', ')+' terbuka':'')
      if(modal.open&&$('feedback'))$('feedback').textContent=msg
      else flashLevel(msg)
    }
    if(action==='formation'&&!event)notice('Formasi gagal disimpan')
    if(action==='summon')finishSummon(s,event?.pulls)
    else if(summoning())updatePool(s)
    if($('vitals'))updateVitals()
    if(view==='char'&&(event?.pulls||(event?.win!==undefined&&page.dataset.collectionKey!==collectionKey(s)))){galleryScroll=page.querySelector('.heroList').scrollTop;roster()}
    if(['lockCard','expand','ascend','dismantle'].includes(action)){
      if(view==='char')roster()
      notice(!event?'Gagal, cek kembali kartu dan saldo':action==='dismantle'?'+'+event.crystals+' kristal':action==='expand'?'Kapasitas '+s.capacity+' slot':action==='ascend'?'Bintang naik':'Kunci diperbarui')
    }
    if(view==='tower')refreshTower()
    if(page.dataset.haven&&!page.hidden&&(event?.win||action!=='turn'||(!$('hallBody')?.querySelector('progress')&&page.dataset.haven==='pass'))){
      refreshHaven(page,s,scrollName,rankColor)
      if($('hallNote')&&['buyScroll','claimPass','upgrade'].includes(action)){
        $('hallNote').textContent=!event?'Periksa saldo atau progres':action==='buyScroll'?scrollName(id)+' masuk ke tas':action==='claimPass'?'Hadiah diterima':event.forged?'Tempa berhasil':'Tempa gagal · Level tetap'
      }
    }
    if(view==='bag'&&(action!=='turn'||event?.win))inventory(selected)
    if(view==='bag'&&action==='useScroll')$('feedback').textContent=event?scrollName(id)+' aktif':'Scroll belum bisa dipakai.'
    if($('feedback')&&event?.forged!==undefined)$('feedback').textContent=event.forged?'Tempa berhasil':'Tempa gagal · Level tetap'
  }catch(err){
    if($('feedback'))$('feedback').textContent=err.message;else notice(err.message)
    if(action==='summon')finishSummon(s,null,err.message)
    if($('hallNote'))$('hallNote').textContent=err.message
    delay=3500
  }
  finally{busy=false;schedule(queue.length?10:delay)}
}
function send(action,id){
  if(!s||queue.length)return
  queue.push([action,id])
  schedule(1)
  return true
}
$('gems').onclick=()=>{if(s&&ready)openPool()}
function markLock(root,selector,action){
  const level=lockedAt(s,action),button=root.querySelector(selector)
  if(!button||!level)return
  button.disabled=true
  button.textContent=unlocks[action][1]+' · Akun Lv. '+level
}
let levelTimer
function flashLevel(msg){
  const node=$('levelUp')
  node.textContent=msg
  node.hidden=false
  clearTimeout(levelTimer)
  levelTimer=setTimeout(()=>node.hidden=true,3500)
}
function levelInfo(){return 'Akun Lv. '+s.level+' · '+fmt(s.xp)+' / '+fmt(accountTarget(s))+' XP'}
function refreshProgress(){
  const gain=accountGain(s)
  const left=Math.ceil((accountTarget(s)-s.xp)/gain)
  $('content').innerHTML='<h3>'+levelInfo()+'</h3><progress max="'+accountTarget(s)+'" value="'+s.xp+'"></progress><p>'+(s.buffs[1]?'Estimasi ':'')+left+' kemenangan lagi ke Lv. '+(s.level+1)+' · +'+fmt(gain)+' XP per kemenangan'+(s.buffs[1]?' selama buff aktif':'')+'</p>'+
    Object.entries(unlocks).map(([action,[lv,label]])=>'<div class="hallRow"><em>Lv. '+lv+'</em><b>'+label+'</b><span>'+ (lockedAt(s,action)?'Terkunci':'Terbuka')+'</span></div>').join('')
}
function progress(){
  if(!s||!ready)return
  view='progress'
  $('heading').textContent='Level akun'
  refreshProgress()
  if(!modal.open)modal.showModal()
}
$('accountLevel').onclick=progress
function openPool(limited=true){
  if(lockedAt(s,'summon'))return progress()
  openSummon(s,send,limited,()=>{
    if(view==='hero')showFigure(page.querySelector('.figure'),inspecting,heroes[inspecting].name,originalFigures)
  })
}
function refreshTower(){
  const f=floorInfo(s.wave)
  $('record').innerHTML='<b>Floor '+s.wave+' · '+f.title+'</b><p>Rekor '+s.record+' · Checkpoint '+checkpoint(s)+' · '+fmt(teamCP(s))+' CP</p><p>HP '+fmt(f.hp)+' · ATK '+fmt(f.atk)+' · DEF '+fmt(f.def)+'</p><p>+'+fmt(f.gold)+' emas'+(s.wave>s.record&&f.firstGold?' + '+fmt(f.firstGold)+' bonus':'')+' · +'+fmt(f.exp)+' EXP'+(f.gems?' · '+(f.gems+(s.wave>s.record?f.firstGems:0))+' Gems':'')+' · '+Math.round(f.drop*100)+'% drop</p>'+(f.boss&&s.wave>=100?'<p>Serangan boss punya peluang 20% menguras 5 MP. Resistansi mengurangi peluang ini.</p>':'')+'<small>Kalah '+s.losses+'× tanpa rekor baru. Jika kalah lagi, mulai di Floor '+restart({...s,losses:s.losses+1})+'. Setiap 3 kekalahan mundur 35 floor dari checkpoint secara kumulatif.</small>'
}
async function openTower(){
  if(modal.open||!s)return
  view='tower'
  activeTab('fight')
  $('heading').textContent='Menara Abadi'
  $('content').innerHTML='<div id="record"></div><button data-pool class="wide">Summon Hero</button><details><summary>Hadiah pencapaian</summary><p>Setiap 25 Floor pertama kali ditaklukkan, bonus emas senilai 2 kemenangan normal.</p>'+Object.entries(milestones).map(([n,v])=>'<p>'+n+' · '+v+' '+(s.record>=n?'✓':'')+'</p>').join('')+'</details><h3>Top 10 Global</h3><div id="board"></div>'
  refreshTower()
  modal.showModal()
  return loadBoard($('board'))
}
async function loadBoard(board){
  if(!token){board.textContent='Buka lewat .rpg untuk ikut peringkat.';return}
  board.textContent='Memuat…'
  try{
    const res=await fetch('/rpg/action',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'board'})})
    if(!res.ok)throw Error()
    const list=await res.json()
    board.textContent=list.length?'':'Belum ada rekor.'
    list.forEach(({name,wave},i)=>{
      const row=document.createElement('p')
      row.textContent=(i+1)+'. '+name+' · '+'Floor '+wave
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
$('char').onclick=()=>{resetGallery();roster()}
$('run').onclick=openTower
function visit(place='home'){
  if(!s||!ready)return notice('Memuat progres…')
  if(lockedAt(s,gateFor[place]))return progress()
  if(place==='pool')return openPool()
  showCharacters('haven')
  activeTab('haven')
  page.dataset.haven=place
  page.innerHTML=place==='home'?town():building(place)
  if(place==='board')loadBoard($('hallBody'))
  refreshHaven(page,s,scrollName,rankColor)
}
$('haven').onclick=()=>visit()
$('speed').onclick=()=>{speed=speed%3+1;$('speed').textContent=speed+'×'}
$('cards').onclick=e=>{
  const i=e.target.closest('button')?.dataset.hero
  if(i!==undefined)inspect(selectedCard(s,s.lineup[+i]))
}
$('bag').onclick=()=>{if(s){bagTab=0;gearType=-1;inventory(selected)}}
$('close').onclick=()=>modal.close()
modal.onclose=()=>{if(!page.hidden&&page.dataset.haven){view='haven';activeTab('haven');refreshHaven(page,s,scrollName,rankColor);return}view=page.hidden?'':$('vitals')?'hero':'char';activeTab(page.hidden?'fight':'char');if(view==='hero')updateVitals();if(view==='char')roster()}
$('content').onclick=e=>{
  const d=e.target.closest('button')?.dataset

  if(d?.tab!==undefined){chosen=0;gearType=-1;bagTab=+d.tab;inventory(selected)}
  if(d?.stock!==undefined){chosen=+d.stock;inventory(selected)}
  if(d?.use!==undefined)send('useScroll',+d.use)
  if(d?.allgear!==undefined){gearType=-1;inventory()}
  if(d?.id)inventory(+d.id)
  if(d?.pool!==undefined)openPool(view!=='bag'||chosen===7)

  if(d?.roll!==undefined){
    const item=s.bag.find(x=>x.id===selected)
    const sub=item?.subs[+d.roll]
    if(sub&&confirm('Acak '+labels[sub.key]+' pada '+equipment(item).name+' dengan '+fmt(cost(item))+' emas dan '+stones(item)+' batu? Stat lama akan diganti.'))send('reroll',{item:selected,index:+d.roll})
    return
  }
  if(d?.act)send(d.act,{item:selected,name:d.act==='unequip'?owner(s,selected):bagHero})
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
  $('profile').classList.toggle('guardian',s.record>=1000)
  $('profile').style.cssText='background:#354659;padding:0;overflow:hidden'
  $('profile').innerHTML='<img src="'+(portraits[profile.avatar]||portrait("Zuri"))+'" alt="" style="display:block;width:100%;height:100%;border-radius:50%">'
}
function editProfile(){
  clearTimeout(window.rpgTimer)
  $('retry').hidden=true
  $('account').hidden=false
  $('cancel').hidden=registering
  $('accountTitle').textContent=registering?'Pilih identitasmu':'Profil pemain'
  $('accountInfo').textContent=registering?'':('ID '+profile.playerId+' · Bergabung '+new Date(profile.joined).toLocaleDateString('id-ID'))
  $('accountProgress').textContent=registering?'':levelInfo()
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
  if(!data.register&&!data.boostItems)throw Error('Versi server belum sesuai. Coba lagi setelah server diperbarui.')
  if(data.register)registering=true
  else {s=data;profile=data.profile}
  begin()
}
boot().catch(err=>{clearTimeout(window.rpgTimer);window.rpgFail(err.message)})
if(token)window.rpgEngine.then(()=>new Phaser.Game({type:Phaser.CANVAS,width:390*density,height:520*density,parent:'scene',transparent:true,pixelArt:false,antialias:true,
 scene:{preload(){this.load.on('loaderror',preloadFailure);
  this.load.json('compact','/rpg/hd/Compact/index.json?v=party38')
  for(const {pack} of heroes.slice(0,5)){
    if(pack)loadPack(this.load,pack)
  }
  this.load.image('actors','/rpg/actors.webp');this.load.image('party','/rpg/party.webp')},create,
 update(t){
   idle(units,t)
   if(view==='hero'||summoning())animateFigure(t)
 }}})).catch(()=>window.rpgFail('Mesin game gagal dimuat'))

function skillPanel(name){
  const icons=['M4 19 18 5l3-1-1 4L6 21M3 13l8 8','M12 2 3 6v6q0 6 9 10 9-4 9-10V6Z M12 6v12','M12 1 15 9 23 12 15 15 12 23 9 15 1 12 9 9Z']
  return '<div class="skills">'+skills[name].map(([title],i)=>
    '<button data-skill="'+i+'" aria-pressed="'+(i===0)+'"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="'+icons[i]+'"/></svg><small>'+['Basic','Pasif','Ultimate'][i]+'</small>'+title+'</button>'
  ).join('')+'</div><p id="skillText">'+skills[name][0][1]+'</p><div id="growth"></div><button data-lineup id="lineup">Atur formasi</button>'
}

async function loadTeam(lineup){
  const missing=lineup.filter(n=>!scene.textures.exists(n))
  if(!missing.length)return
  const load=scene.load
  await new Promise(resolve=>{
    load.once('complete',resolve)
    for(const n of missing)loadPack(load,n)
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
    unit.sprite.setPosition(0,0).setAngle(0).setTexture(pack,paintedHeroes.has(pack)?undefined:unit.clips.idle.start).setOrigin(...atlas.origin)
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
    '<div class="teamIcons">'+team(s).map(n=>'<span>'+elementIcon(byName[cardName(n)].element)+n+'</span>').join('')+'</div>'+
    bonuses.map(([name,count,value,def])=>'<div class="bonusRow '+(name===b.name?'on':'')+'"><b>'+name+'</b><span>'+count+(def?' berbeda':' sama')+'</span><span>+'+value+'% ATK & HP'+(def?' · +5% DEF':'')+'</span></div>').join('')+
    '<p>Hanya bonus tertinggi yang berlaku. Hero yang gugur tetap dihitung.</p></div>'
  if(!modal.open)modal.showModal()
}
$('resonance').onclick=showResonance
function expandCards(){
  const price=slotCost(s),waiting=Object.values(s.overflow||{}).reduce((a,b)=>a+b,0)
  $('heading').textContent='Slot karakter'
  $('content').innerHTML='<p>'+s.capacity+' / 800 slot · '+fmt(s.gems)+' Gems</p>'+
    (waiting?'<p>'+waiting+' kartu cadangan akan masuk otomatis saat slot kosong.</p>':'')+
    (price?'<button class="wide" id="expandSlots" '+(s.gems<price?'disabled':'')+'>Tambah 20 slot · '+fmt(price)+' Gems</button>':'Kapasitas maksimal')
  if(price)$('expandSlots').onclick=()=>{if(send('expand',price))modal.close()}
  modal.showModal()
}
function pickCards(ascend){
  const target=inspectedCard,h=s.heroes[target],name=ascend?cardName(target):''
  const need=ascend?copies[h.stars]:0
  const crystals=ascend?ascensionCost(name,h.stars):0
  const eligible=Object.keys(s.heroes).filter(id=>expendable(s,id)&&(!ascend||
    (id!==target&&byName[cardName(id)].tier===byName[name].tier&&(cardName(id)===name||s.heroes[id].stars===h.stars))))
  eligible.sort((a,b)=>Number(cardName(b)===name)-Number(cardName(a)===name)||s.heroes[a].level-s.heroes[b].level)
  $('heading').textContent=ascend?name+' · '+(h.stars+1)+'★':'Urai karakter'
  const panel=$('content')
  panel.innerHTML=(ascend?'<p>Minimal 1 '+name+' (bintang bebas). Sisanya '+byName[name].tier+' '+h.stars+'★. Kristal '+s.crystals+'/'+crystals+'.</p>':'')+
    '<small>Kartu aktif, terkunci, terjadwal, dan berperlengkapan dilindungi.</small><div class="materials">'+eligible.map(id=>{
      const c=s.heroes[id],n=cardName(id)
      return '<button data-mat="'+id+'" aria-pressed="false"><img loading="lazy" src="'+portrait(n)+'" alt=""><span>'+id+' · '+byName[n].tier+'<small>Lv. '+c.level+' · '+c.stars+'★ · Skill '+c.skills.join('/')+'</small></span></button>'
    }).join('')+(eligible.length?'':'Tidak ada kartu yang sesuai.')+'</div><button id="applyCards" class="wide" disabled></button>'
  const picked=new Set(),apply=$('applyCards')
  function update(){
    const ids=[...picked],total=ids.reduce((v,id)=>v+salvage(id),0)
    apply.disabled=!ids.length||(ascend&&(ids.length!==need||!ids.some(k=>cardName(k)===name)||s.crystals<crystals))
    apply.textContent=ascend?'Naikkan bintang · '+ids.length+'/'+need:'Urai '+ids.length+' kartu · +'+total+' kristal'
  }
  for(const btn of panel.querySelectorAll('[data-mat]'))btn.onclick=()=>{
    const id=btn.dataset.mat
    if(!picked.delete(id)&&(!ascend||picked.size<need))picked.add(id)
    btn.setAttribute('aria-pressed',picked.has(id))
    update()
  }
  apply.onclick=()=>{
    const ids=[...picked]
    if(!confirm('Gunakan '+ids.length+' kartu? Kartu dan progresnya akan hilang permanen.'))return
    if(ascend?send('ascend',{name:target,materials:ids}):send('dismantle',ids))modal.close()
  }
  update()
  modal.showModal()
}
function chooseSlot(name){
  const arrangement=(s.pendingLineup||s.lineup).map((n,i)=>i>=s.activeCount?n:s.pendingCards?.[n]||selectedCard(s,n))
  const source=arrangement.findIndex(k=>cardName(k)===cardName(name))
  const count=team(s).length
  $('heading').textContent='Pasang '+name
  $('content').innerHTML='<p>Perubahan berlaku mulai pertarungan berikutnya.</p>'+
    arrangement.slice(0,count).map((n,i)=>'<button class="slotPick" data-position="'+i+'" '+(arrangement[i]===name||source>=count?'disabled':'')+'>'+elementIcon(byName[n].element)+n+'<small>Slot '+(i+1)+'</small></button>').join('')+
    (source>=count?'<p>Masuk otomatis pada pertarungan berikutnya.</p>':'')+
    (s.pendingLineup?'<button id="undoTeam">Batalkan perubahan</button>':'')
  for(const btn of $('content').querySelectorAll('[data-position]'))btn.onclick=()=>{
    const i=+btn.dataset.position
    if(source>=0)arrangement[source]=arrangement[i]
    arrangement[i]=name
    send('formation',arrangement)
    modal.close()
  }
  if($('undoTeam'))$('undoTeam').onclick=()=>{send('formation',s.lineup.map((n,i)=>i<s.activeCount?selectedCard(s,n):n));modal.close()}
  modal.showModal()
}
let cinematic=true
try{cinematic=localStorage.rpgUlt!=='off'}catch{}
async function announce(name){
  if(!cinematic||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const banner=$('ultimate')
  banner.style.setProperty('--glow',elements[byName[name].element][0])
  banner.innerHTML='<img src="'+portrait(name)+'" alt=""><div><small>'+name+'</small>'+skills[name][2][0]+'</div>'
  banner.hidden=false
  const ms=800/speed
  await banner.animate?.([{opacity:0,transform:'translateX(-35%)'},{opacity:1,transform:'none',offset:.24},{opacity:1,offset:.78},{opacity:0,transform:'translateX(12%)'}],ms).finished.catch(()=>{})
  banner.hidden=true
}
