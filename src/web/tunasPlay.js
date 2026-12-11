const plants = [
  {name:'Mimi Mint', color:'mint', rarity:'Umum', weight:26},
  {name:'Suri Matahari', color:'sun', rarity:'Umum', weight:24},
  {name:'Beri Merah', color:'pink', rarity:'Unik', weight:18},
  {name:'Momo Jamur', color:'lilac', rarity:'Unik', weight:16},
  {name:'Bubu Biru', color:'sky', rarity:'Langka', weight:11},
  {name:'Luna Mekar', color:'moon', rarity:'Langka', weight:5}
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
const safe = value => String(value).replace(/[&<>"']/g,char=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
})[char])
const number = new Intl.NumberFormat('id-ID')
function save() {
  try { localStorage.setItem(storageKey,JSON.stringify({...profile,counts})) }
  catch { storageWarning=true }
}

let tab = 'box'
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
    const currency=theme.currency==='coins'?'Koin':'Clover'
    return `<button data-theme="${id}" ${active || (!owned && profile[theme.currency]<theme.cost)?'disabled':''}>
      <span class="theme-swatch ${id}"></span><b>${theme.label}</b><small>${active?'Dipakai':owned?'Pakai':theme.cost+' '+currency}</small>
    </button>`
  }).join('')}</div><p class="economy-note">+5 Koin per kotak · +1 Clover per tanaman baru</p>
  <p class="profile-feedback" role="status">${feedback}</p></section>`
}

function render() {
  const total = counts.filter(Boolean).length
  document.body.dataset.screen=tab
  document.body.classList.toggle("sketch-home",tab==="box" && result===null)
  const revealed = result !== null ? plants[result.index] : null
  document.body.dataset.theme=profile.theme
  app.innerHTML = `<div class="game-hud"><button class="profile-shortcut" data-tab="profile" ${opening?'disabled':''}>
    <span class="avatar" aria-hidden="true">${profile.avatar}</span><b>${safe(profile.name)}</b></button>
    <div class="wallet"><span><i class="coin-icon" aria-hidden="true"></i><b>${number.format(profile.coins)}</b><small>Koin</small></span>
    <span><i class="clover-icon" aria-hidden="true">✿</i><b>${number.format(profile.clover)}</b><small>Clover</small></span></div></div>
  ${storageWarning ? '<p class="storage-warning">Browser ini tidak bisa menyimpan progres game.</p>' : ''}
  ${tab==='profile' ? profilePage(total) : tab==='album' ? `<section class="album"><div class="shelf-heading"><h1>Kebunku</h1><span>${total}/${plants.length} ditemukan</span></div><div class="album-grid">
    ${plants.map((plant,i)=>`<article class="collection-card ${counts[i]?'':'unknown'}">
      ${counts[i] ? art(plant) : '<div class="locked-art" aria-hidden="true">?</div>'}
      <div><strong>${counts[i]?plant.name:'Belum ditemukan'}</strong>
      <small>${counts[i]?plant.rarity+' · ×'+counts[i]:'—'}</small></div>
    </article>`).join('')}</div></section>` :
  `<section class="opening-stage ${revealed?'has-result':''}">
    <span class="scene-ribbon">Seri 1 · Tunas Kecil</span><button class="scene-goal" data-tab="album" aria-label="Lihat progres koleksi"><small>Koleksi</small>${total}/${plants.length}</button><div class="series"><b>Rumah Kaca Cerah</b><span>Seri Tunas Kecil · ${total}/${plants.length} dikoleksi</span><progress max="${plants.length}" value="${total}" aria-label="Progres koleksi"></progress></div>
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
    ${revealed?'':'<button class="illustrated-album" data-tab="album">Lihat koleksi</button>'}
    ${revealed?'':'<small class="open-caption">Pembukaan gratis</small>'}
    <button class="primary" data-open ${opening?'disabled':''}>${opening?'Membuka…':revealed?'Buka lagi':'Buka 1 Kotak'}</button>
  </section>`}
  <nav class="game-nav" aria-label="Menu Tunas Kecil">
    ${[['box','⌂','Rumah Kaca'],['album','❧','Kebunku'],['profile','◉','Profil']].map(([id,icon,label])=>`<button data-tab="${id}" ${tab===id?'aria-current="page"':''} ${opening?'disabled':''}><span aria-hidden="true">${icon}</span>${label}</button>`).join('')}
  </nav>`
}

function choosePlant() {
  let roll = Math.random()*plants.reduce((sum,plant) => sum+plant.weight,0)
  return plants.findIndex(plant => (roll-=plant.weight)<0)
}

app.addEventListener('click',event => {
  const button=event.target.closest('button')
  if (!button || opening) return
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
    opening=true
    const dialog=document.createElement('dialog')
    dialog.className='box-cinema'
    dialog.setAttribute('aria-label','Buka blind box')
    dialog.innerHTML='<button class="parcel-frame" aria-label="Ketuk untuk buka kotak"><span>Ketuk untuk buka</span></button>'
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
        frame.classList.add('burst')
        timer=setTimeout(()=>{
          const index=choosePlant()
          const isNew=counts[index]===0
          counts[index]++
          profile.coins+=5
          if (isNew) profile.clover++
          save()
          const plant=plants[index]
          dialog.innerHTML=`<section class="plant-prize" role="status"><small>${isNew?'Baru di kebunmu':'Koleksi ×'+counts[index]}</small>${art(plant,'hero-art')}<h2>${plant.name}</h2><b>${plant.rarity}</b><p>+5 Koin${isNew?' · +1 Clover':''}</p><button>Kembali ke beranda</button></section>`
          const done=dialog.querySelector('button')
          done.addEventListener('click',()=>dialog.close())
          done.focus()
          timer=setTimeout(()=>dialog.close(),3500)
        },reduced?0:730)
      },reduced?0:680)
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
