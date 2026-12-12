const plants = [
  {name:'Mimi Mint', color:'mint', rarity:'Umum', weight:26, prices:[390, 1404, 10530]},
  {name:'Suri Matahari', color:'sun', rarity:'Umum', weight:24, prices:[525, 1890, 14175]},
  {name:'Beri Merah', color:'pink', rarity:'Unik', weight:18, prices:[650, 2340, 8775]},
  {name:'Momo Jamur', color:'lilac', rarity:'Unik', weight:16, prices:[790, 2844, 10665]},
  {name:'Bubu Biru', color:'sky', rarity:'Langka', weight:11, prices:[1150, 4140, 20700]},
  {name:'Luna Mekar', color:'moon', rarity:'Langka', weight:5, prices:[2100, 7560, 37800]}
]
const app = document.querySelector('#game')
const storageKey = 'seabot-tunas-kecil-v2'
const avatars = ['🌱','🌻','🍓','🍄','🫐','🌙']
const themes = {
  lilac:{label:'Rumah Kaca',cost:0,currency:'coins'},
  peach:{label:'Peach',cost:60,currency:'coins'},
  meadow:{label:'Meadow',cost:3,currency:'clover'}
}
const normalizeCount = value => Number.isSafeInteger(value) && value >= 0 ? value : 0
let stored = null
let legacy = null
try { stored = JSON.parse(localStorage.getItem(storageKey)) } catch {}
if (!stored) {
  try { legacy = JSON.parse(localStorage.getItem('seabot-tunas-kecil-v1')) } catch {}
}
const counts = plants.map((_,i)=>normalizeCount((stored?.counts ?? legacy)?.[i]))
const profile = {
  name: typeof stored?.name === 'string' && stored.name.trim() ? stored.name.trim().slice(0,20) : 'Penanam',
  avatar: avatars.includes(stored?.avatar) ? stored.avatar : avatars[0],
  coins: stored ? normalizeCount(stored.coins) : 30,
  clover: stored ? normalizeCount(stored.clover) : counts.filter(Boolean).length,
  owned: ['lilac',...Object.keys(themes).filter(theme=>theme!=='lilac' && stored?.owned?.includes?.(theme))],
  theme: 'lilac'
}
if (profile.owned.includes(stored?.theme)) profile.theme=stored.theme
const saleChance = 0.65
const upgradeCosts = [3000,9000,24000,60000,135000,270000,540000]
const garden = stored?.garden ?? {
  level:1, slots:[null,null,null,null], stock:counts.map(count=>[count,0,0]),
  since:Date.now(), bank:0
}
let selectedPot = null
function starThreeCost(index){
  const rarity=plants[index].rarity
  if(['Umum','Common','Uncommon'].includes(rarity)) return 6
  if(['Langka','Rare','Epic'].includes(rarity)) return 4
  return 3
}
function sellingPrice(index,star){
  return plants[index].prices[star]
}
function available(index,star) {
  return garden.stock[index][star]-garden.slots.reduce((n,item)=>
    n+(item?.index===index && item.star===star ? item.qty : 0),0)
}
function mergeDraw(index){
  let highest=0
  for(let star=0;star<2;star++){
    const cost=star===0?3:starThreeCost(index)
    const upgrades=Math.floor(available(index,star)/cost)
    if(!upgrades) continue
    garden.stock[index][star]-=cost*upgrades
    garden.stock[index][star+1]+=upgrades
    highest=star+1
  }
  return highest
}
function visitDelay(){return 30000+Math.floor(Math.random()*15001)}
function settleGarden(){
  const now=Date.now()
  if(!garden.shopVersion){
    const oldRate=garden.slots.reduce((n,p)=>n+(p ? (p.star===2 && starThreeCost(p.index)===6?45:[2,7,24][p.star]) : 0),0)
    profile.coins+=normalizeCount(garden.bank)+oldRate*Math.min(7200,Math.max(0,Math.floor((now-garden.since)/1000)))
    garden.slots=Array(8).fill(null)
    garden.shopVersion=1
    garden.nextVisit=0
    save()
  }
  if(!garden.nextVisit || now<garden.nextVisit) return false
  garden.nextVisit=Math.max(garden.nextVisit,now-7200000)
  let sold=false
  while(garden.nextVisit<=now){
    const displays=garden.slots.filter(Boolean)
    if(!displays.length){garden.nextVisit=0;break}
    const item=displays[Math.floor(Math.random()*displays.length)]
    if(Math.random()<saleChance){
      const price=sellingPrice(item.index,item.star)
      profile.coins+=price
      garden.stock[item.index][item.star]--
      garden.lastSale=plants[item.index].name+' · +'+number.format(price)+' Ek'
      if(--item.qty===0) garden.slots[garden.slots.indexOf(item)]=null
      sold=true
    }
    garden.nextVisit+=visitDelay()
  }
  if(!garden.slots.some(Boolean)) garden.nextVisit=0
  save()
  return sold
}
function needsSeed(){
  return counts.some(Boolean) && profile.coins<600 && garden.stock.every(row=>row.every(n=>n===0))
}
function gardenPage(){
  const cards=garden.slots.map((item,i)=>{
    const locked=i>=garden.level
    const label=item?plants[item.index].name:locked?'Etalase '+(i+1):'Pilih'
    return `<button class="rack-pot" data-pot="${i}" aria-label="Etalase ${i+1}, ${label}" ${locked?'aria-haspopup="dialog"':''}>
      ${item?art(plants[item.index]):`<span class="clay-pot" aria-hidden="true">${locked?'🔒':'+'}</span>`}
      <strong>${label}</strong>${item?`<small>${'★'.repeat(item.star+1)} ×${item.qty}<br>${number.format(sellingPrice(item.index,item.star))} Ek</small>`:''}</button>`
  })
  return `<section class="garden-rack flower-store">
    <header class="store-sign"><h1>Toko Bunga ${safe(profile.name)}</h1></header>
    <div class="store-awning" aria-hidden="true"></div>
    <div class="store-window"><div class="rack-grid">${cards.slice(0,4).join('')}</div>
    <div class="rack-grid">${cards.slice(4).join('')}</div></div>
    <div class="store-counter"><span>${garden.level}/8 etalase terbuka</span></div>
    ${garden.lastSale?'<p>Terjual · '+garden.lastSale+'</p>':''}
    ${needsSeed()?'<footer><button data-seed>Ambil bibit dagangan gratis</button></footer>':''}</section>`
}
function showLockedPot(index){
  const cost=upgradeCosts[index-1]
  const sheet=document.createElement('dialog')
  sheet.className='garden-sheet'
  sheet.setAttribute('aria-label','Buka etalase '+(index+1))
  sheet.innerHTML=`<header><h2>Etalase ${index+1}</h2><button data-dismiss aria-label="Tutup">×</button></header>
    <p>Harga buka <strong>${number.format(cost)} Biji Ek</strong></p>
    ${index===garden.level?'<button data-buy>Buka etalase</button>':'<p>Buka etalase '+index+' terlebih dahulu.</p>'}`
  sheet.addEventListener('click',event=>{
    if(event.target.closest('[data-buy]')){
      settleGarden()
      if(index!==garden.level) return
      if(profile.coins<cost){
        sheet.close()
        showShortfall(cost-profile.coins)
        return
      }
      profile.coins-=cost
      garden.level++
      save()
      render()
    } else if(event.target!==sheet && !event.target.closest('[data-dismiss]')) return
    sheet.close()
  })
  sheet.addEventListener('close',()=>{
    sheet.remove()
    app.querySelector(`[data-pot="${index}"]`)?.focus()
  },{once:true})
  document.body.append(sheet)
  sheet.showModal()
}
function showPot(index){
  selectedPot=index
  const current=garden.slots[index]
  const choices=plants.flatMap((plant,id)=>[0,1,2].map(star=>{
    const qty=available(id,star)
    if(qty<=0) return ''
    return `<button class="seed-card" data-place="${id}-${star}">${art(plant)}<small>×${qty}</small>
      <strong>${plant.name}</strong><span>${'★'.repeat(star+1)} · ${number.format(sellingPrice(id,star))} Ek</span></button>`
  })).join('')
  const sheet=document.createElement('dialog')
  sheet.className='garden-sheet'
  sheet.setAttribute('aria-labelledby','pot-heading')
  sheet.innerHTML=`<header><div><small>Etalase ${index+1}</small><h2 id="pot-heading">Pilih tanaman</h2></div><button data-dismiss aria-label="Tutup">×</button></header>
    ${current?`<div class="current-plant">${art(plants[current.index])}<strong>${plants[current.index].name} ${'★'.repeat(current.star+1)}</strong>
      <button data-remove>Angkat</button></div>`:''}
    ${choices?`<div class="seed-grid">${choices}</div>`:'<p>Belum ada tanaman cadangan. Buka kotak untuk menambah koleksi.</p>'}`
  document.body.append(sheet)
  sheet.addEventListener('click',event=>{
    const button=event.target.closest('button')
    if(!button && event.target!==sheet) return
    if(button && !button.hasAttribute('data-dismiss')) gardenAction(button)
    sheet.close()
  })
  sheet.addEventListener('close',()=>{
    selectedPot=null
    sheet.remove()
    app.querySelector(`[data-pot="${index}"]`)?.focus()
  },{once:true})
  sheet.showModal()
}
function gardenAction(button) {
  settleGarden()
  if(button.hasAttribute('data-seed') && needsSeed()){garden.stock[0][0]++;if(!counts[0]) counts[0]=1;save();render();return}
  if(button.hasAttribute('data-pot')){
    const index=Number(button.dataset.pot)
    return index>=garden.level ? showLockedPot(index) : showPot(index)
  }
  if(selectedPot===null || selectedPot>=garden.level) return
  settleGarden()

  if(button.hasAttribute('data-place')){
    const [index,star]=button.dataset.place.split('-').map(Number)
    const free=available(index,star)
    if(free>0){
      const previous=garden.slots[selectedPot]
      const alreadyListed=previous?.index===index && previous.star===star ? previous.qty : 0
      garden.slots[selectedPot]={index,star,qty:free+alreadyListed}
      if(!garden.nextVisit) garden.nextVisit=Date.now()+visitDelay()
      garden.hasDisplayed=true
    }
  } else if(button.hasAttribute('data-remove')) garden.slots[selectedPot]=null
  if(!garden.slots.some(Boolean)) garden.nextVisit=0
  selectedPot=null
  save()
  render()
}
function refreshIncome(){
  if(settleGarden()) render()
  const wallet=app.querySelector('[data-ek]')
  if(wallet) wallet.textContent=number.format(profile.coins)
  for(const button of app.querySelectorAll('[data-theme]')){
    const id=button.dataset.theme
    const theme=themes[id]
    button.disabled=id===profile.theme || (!profile.owned.includes(id) && profile[theme.currency]<theme.cost)
  }
}
let toastTimer
function showShortfall(amount){
  const toast=document.querySelector('#ek-toast')
  toast.textContent='Biji Ek kurang '+number.format(amount)+'.'
  toast.hidden=false
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>{toast.hidden=true},2800)
}
setInterval(()=>{if(!document.hidden) refreshIncome()},1000)
document.addEventListener('visibilitychange',()=>{if(document.hidden){settleGarden();save()} else refreshIncome()})
const safe = value => String(value).replace(/[&<>"']/g,char=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
})[char])
const number = new Intl.NumberFormat('id-ID')
function save() {
  try { localStorage.setItem(storageKey,JSON.stringify({...profile,counts,garden})) }
  catch { storageWarning=true }
}

let tab = ({'#kebunku':'shop','#toko':'shop','#album':'album'})[location.hash] ?? 'box'
let opening = false
let result = null
let storageWarning = false
let feedback = ''

function art(plant,extra='') {
  return `<div class="plant-art ${plant.color} ${extra}" role="img" aria-label="${plant.name}"></div>`
}

function profilePage(total) {
  return `<section class="profile-page"><h1>Profil game</h1>
  <form id="profile-form">
    <label for="username">Username</label>
    <input id="username" name="username" required maxlength="20" value="${safe(profile.name)}" autocomplete="off">
    <fieldset><legend>Avatar</legend><div class="avatars">${avatars.map((avatar,i)=>`<label>
      <input type="radio" name="avatar" value="${i}" ${profile.avatar===avatar?'checked':''}>
      <span>${avatar}</span><span class="sr-only">Avatar ${i+1}</span></label>`).join('')}</div></fieldset>
    <button class="primary">Simpan profil</button>
  </form>
  <div class="profile-stats"><div><b>${number.format(counts.reduce((sum,count)=>sum+count,0))}</b><span>Kotak dibuka</span></div>
  <div><b>${total}/${plants.length}</b><span>Tanaman ditemukan</span></div></div>
  <h2>Tema</h2><div class="theme-list">${Object.entries(themes).map(([id,theme])=>{
    const owned=profile.owned.includes(id)
    const active=profile.theme===id
    const currency=theme.currency==='coins'?'Biji Ek':'Clover'
    return `<button data-theme="${id}" ${active || (!owned && profile[theme.currency]<theme.cost)?'disabled':''}>
      <span class="theme-swatch ${id}"></span><b>${theme.label}</b><small>${active?'Dipakai':owned?'Pakai':theme.cost+' '+currency}</small>
    </button>`
  }).join('')}</div><p class="economy-note">+5 Biji Ek per kotak · +1 Clover per tanaman baru</p>
  <p class="profile-feedback" role="status">${feedback}</p></section>`
}

function boxCost() { return counts.some(Boolean) ? 600 : 0 }

function render() {
  settleGarden()
  const total = counts.filter(Boolean).length
  document.body.dataset.screen=tab
  document.body.classList.toggle("sketch-home",tab==="box" && result===null)
  const revealed = result !== null ? plants[result.index] : null
  document.body.dataset.theme=profile.theme
  app.innerHTML = `<div class="game-hud">${tab==='box'?`<button class="profile-shortcut" aria-label="Buka profil game" data-tab="profile" ${opening?'disabled':''}>
    <span class="avatar" aria-hidden="true">${profile.avatar}</span><b>${safe(profile.name)}</b></button>`: ''}
    <div class="wallet"><span><i class="acorn-icon" aria-hidden="true"></i><b data-ek>${number.format(profile.coins)}</b><small>Biji Ek</small></span>
    <span><i class="clover-icon" aria-hidden="true">✿</i><b>${number.format(profile.clover)}</b><small>Clover</small></span></div></div>
  ${storageWarning ? '<p class="storage-warning">Browser ini tidak bisa menyimpan progres game.</p>' : ''}
  ${tab==='profile' ? profilePage(total) : tab==='shop' ? gardenPage() : tab==='album' ? `<section class="album"><div class="shelf-heading"><h1>Album tanaman</h1><span>${total}/${plants.length} ditemukan</span></div><div class="album-grid">
    ${plants.map((plant,i)=>`<article class="collection-card ${counts[i]?'':'unknown'}">
      ${counts[i] ? art(plant) : '<div class="locked-art" aria-hidden="true">?</div>'}
      <div><strong>${counts[i]?plant.name:'Belum ditemukan'}</strong>
      <small>${counts[i]?plant.rarity+' · ×'+garden.stock[i].reduce((a,b)=>a+b,0):'—'}</small></div>
    </article>`).join('')}</div></section>` :
  `<section class="opening-stage ${revealed?'has-result':''}">
    <span class="scene-ribbon">Seri 1 · Tunas Kecil</span><button class="scene-goal" data-tab="album" aria-label="Lihat progres koleksi"><small>Koleksi</small>${total}/${plants.length}</button><div class="series"><b>Rumah Kaca Cerah</b><span>Toko bunga · ${garden.slots.filter(Boolean).length}/${garden.level} etalase terisi</span><progress max="${plants.length}" value="${total}" aria-label="Progres koleksi"></progress></div>
    ${revealed ? `<div class="reveal" role="status">${art(revealed,'hero-art')}
      <span class="rarity ${revealed.color}">${revealed.rarity}</span><h1>${revealed.name}</h1>
      <p>${result.isNew?'Baru di koleksi':'Koleksi · ×'+counts[result.index]}</p></div>` :
    `<div class="box-intro"><div class="greenhouse ${opening?'is-revealing':''}" role="img" aria-label="Rumah kaca dengan blind box"><div class="unboxing ${opening?'is-opening':''}" aria-hidden="true">
      <div class="gift"><i></i><b>✿</b></div>
      <div class="pouch pouch-left"><span>✿</span></div>
      <div class="pouch pouch-right"><span>✿</span></div>
      <div class="unbox-flash"></div>
    </div>
      </div></div>`}
    ${revealed?'':'<button class="illustrated-album" data-tab="shop">Toko bunga</button>'}
    ${revealed?'':'<small class="open-caption">'+(boxCost()?'600 Biji Ek':'Kotak pertama gratis')+'</small>'}
    <button class="primary" data-open ${opening?'disabled':''}>${opening?'Membuka…':revealed?'Buka lagi':'Buka 1 Kotak'}</button>
  </section>`}
  <nav class="game-nav" aria-label="Menu Tunas Kecil">
    ${[['box','⌂','Rumah Kaca'],['shop','❧','Toko'],['album','◉','Album']].map(([id,icon,label])=>`<button data-tab="${id}" ${tab===id?'aria-current="page"':''} ${opening?'disabled':''}><span aria-hidden="true">${icon}</span>${label}</button>`).join('')}
  </nav>`
}

const parcelArt = `<svg viewBox="0 0 280 320" aria-hidden="true" class="parcel-art">
  <defs>
    <radialGradient id="box-glow"><stop stop-color="#fffde0"/><stop offset=".55" stop-color="#ffe090" stop-opacity=".85"/><stop offset="1" stop-color="#ffe090" stop-opacity="0"/></radialGradient>
    <linearGradient id="box-front" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#fff0cb"/><stop offset="1" stop-color="#e2af77"/></linearGradient>
  </defs>
  <ellipse cx="137" cy="267" rx="79" ry="11" fill="#be9564" opacity=".22"/>
  <g class="parcel-body" stroke="#8d6742" stroke-width="2.2" stroke-linejoin="round">
    <path fill="url(#box-front)" d="M57 170l78-17 84 16-2 74-79 24-79-25z"/>
    <path fill="#deb181" d="M138 193l81-24-2 74-79 24z"/>
    <path fill="#99b572" d="M89 178l19 5v74l-19-6z M174 183l17-5v73l-17 5z"/>
    <path fill="#926543" d="M57 170l77-22 85 21-81 24z"/>
    <ellipse class="gift-glow" cx="137" cy="157" rx="112" ry="86" fill="url(#box-glow)" stroke="none"/>
    <g class="parcel-lid">
      <path fill="#efc796" d="M53 156l82-22 88 21-1 18-84 25-84-25z"/>
      <path fill="#ffe4b5" d="M53 156l82-22 88 21-85 26z"/>
      <path fill="#a7bc7c" d="M84 147l18-5 89 22v17l-18 6v-18z M80 164l80-24 19 5-79 25v16l-19-5z"/>
      <g class="parcel-bow" fill="#a6c47d" stroke="#657b4d">
        <path d="M136 151c-32 0-57-13-49-28 11-18 41 3 49 28z M139 150c7-26 34-48 46-32 10 17-14 34-46 32z"/>
        <path d="M94 128q13 1 36 20m48-25q-20 4-34 24" fill="none"/>
        <ellipse cx="137" cy="149" rx="9" ry="7" fill="#89ac64"/>
      </g>
    </g>
  </g>
  <g class="box-sparks" fill="#fff7bc" stroke="#dfad54"><path d="m77 110 3 10 8 3-8 3-3 10-3-10-8-3 8-3z M196 86l3 8 7 3-7 2-3 9-2-9-7-2 7-3z"/><circle cx="159" cy="92" r="3"/><circle cx="96" cy="86" r="2"/></g>
</svg>`

function choosePlant() {
  let roll = Math.random()*plants.reduce((sum,plant) => sum+plant.weight,0)
  return plants.findIndex(plant => (roll-=plant.weight)<0)
}

app.addEventListener('click',event => {
  const button=event.target.closest('button')
  if (!button || opening) return
  if(button.closest('.garden-rack')) return gardenAction(button)
  if (button.dataset.tab) {
    feedback=''
    tab=button.dataset.tab
    render()
    app.querySelector('[aria-current="page"]')?.focus()
  }
  const themeId=button.dataset.theme
  if (Object.hasOwn(themes,themeId)) {
    const theme=themes[themeId]
    if (!profile.owned.includes(themeId)) {
      if (profile[theme.currency]<theme.cost) return
      profile[theme.currency]-=theme.cost
      profile.owned.push(themeId)
    }
    profile.theme=themeId
    save()
    feedback='Tema dipakai.'
    render()
  }
  if (button.hasAttribute('data-open')) {
    refreshIncome()
    if(profile.coins<boxCost()) return showShortfall(boxCost()-profile.coins)
    opening=true
    const dialog=document.createElement('dialog')
    dialog.className='box-cinema'
    dialog.setAttribute('aria-label','Buka blind box')
    dialog.innerHTML=`<button class="parcel-frame" aria-label="Ketuk untuk buka kotak">${parcelArt}<span>Ketuk untuk buka</span></button>`
    document.body.append(dialog)
    dialog.showModal()
    let timer
    dialog.addEventListener('close',()=>{
      clearTimeout(timer)
      dialog.remove()
      opening=false
      render()
      app.querySelector('[data-open]')?.focus()
    },{once:true})
    const frame=dialog.querySelector('.parcel-frame')
    frame.addEventListener('click',()=>{
      frame.disabled=true
      frame.classList.add('unwrap')
      frame.querySelector('span').hidden=true
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
      timer=setTimeout(()=>{

          const index=choosePlant()
          const isNew=counts[index]===0
          profile.coins-=boxCost()
          counts[index]++
          settleGarden()
          garden.stock[index][0]++
          const merged=mergeDraw(index)
          profile.coins+=5
          if (isNew) profile.clover++
          save()
          const plant=plants[index]
          dialog.innerHTML=`<section class="plant-prize" role="status"><small>${merged?'Merge otomatis · '+ '★'.repeat(merged+1):isNew?'Baru di kebunmu':'Tanaman diperoleh'}</small>${art(plant,'hero-art')}<h2>${plant.name}</h2><b>${plant.rarity}</b><p>+5 Biji Ek${isNew?' · +1 Clover':''}</p><button>Kembali ke beranda</button></section>`
          const done=dialog.querySelector('button')
          done.addEventListener('click',()=>dialog.close())
          done.focus()
          timer=setTimeout(()=>dialog.close(),1500)
      },reduced?0:1650)
    },{once:true})
  }
})

app.addEventListener('submit',event=>{
  if (event.target.id!=='profile-form') return
  event.preventDefault()
  const form=new FormData(event.target)
  const name=String(form.get('username') ?? '').trim()
  const avatar=avatars[Number(form.get('avatar'))]
  if (!name || name.length>20 || !avatar) {
    event.target.querySelector('[name="username"]').focus()
    return
  }
  profile.name=name
  profile.avatar=avatar
  save()
  feedback='Profil tersimpan.'
  render()
  app.querySelector('#username')?.focus()
})

render()
