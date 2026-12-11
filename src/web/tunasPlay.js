const plants = [
  {name:'Mimi Mint', color:'mint', rarity:'Umum', weight:26},
  {name:'Suri Matahari', color:'sun', rarity:'Umum', weight:24},
  {name:'Beri Merah', color:'pink', rarity:'Unik', weight:18},
  {name:'Momo Jamur', color:'lilac', rarity:'Unik', weight:16},
  {name:'Bubu Biru', color:'sky', rarity:'Langka', weight:11},
  {name:'Luna Mekar', color:'moon', rarity:'Langka', weight:5}
]
const app = document.querySelector('#game')
const storageKey = 'seabot-tunas-kecil-v1'
let counts = plants.map(() => 0)
try {
  const saved = JSON.parse(localStorage.getItem(storageKey))
  counts = plants.map((_,i) => Number.isSafeInteger(saved?.[i]) && saved[i] >= 0 ? saved[i] : 0)
} catch {}

let tab = 'box'
let opening = false
let result = null
let storageWarning = false

function art(plant,extra='') {
  return `<div class="plant-art ${plant.color} ${extra}" role="img" aria-label="${plant.name}"></div>`
}

function render() {
  const total = counts.filter(Boolean).length
  const revealed = result !== null ? plants[result.index] : null
  app.innerHTML = `<nav aria-label="Tunas Kecil">
    <button data-tab="box" ${tab==='box'?'aria-current="page"':''} ${opening?'disabled':''}>Blind box</button>
    <button data-tab="album" ${tab==='album'?'aria-current="page"':''} ${opening?'disabled':''}>Koleksi <span>${total}/${plants.length}</span></button>
  </nav>
  ${storageWarning ? '<p class="storage-warning">Browser ini tidak bisa menyimpan koleksi.</p>' : ''}
  ${tab==='album' ? `<section class="album"><h1>Koleksi tanaman</h1><div class="album-grid">
    ${plants.map((plant,i)=>`<article class="collection-card ${counts[i]?'':'unknown'}">
      ${counts[i] ? art(plant) : '<div class="locked-art" aria-hidden="true">?</div>'}
      <div><strong>${counts[i]?plant.name:'Belum ditemukan'}</strong>
      <small>${counts[i]?plant.rarity+' · ×'+counts[i]:'—'}</small></div>
    </article>`).join('')}</div></section>` :
  `<section class="opening-stage ${revealed?'has-result':''}">
    ${revealed ? `<div class="reveal" role="status">${art(revealed,'hero-art')}
      <span class="rarity ${revealed.color}">${revealed.rarity}</span><h1>${revealed.name}</h1>
      <p>${result.isNew?'Baru di koleksi':'Koleksi · ×'+counts[result.index]}</p></div>` :
    `<div class="box-intro"><div class="unboxing ${opening?'is-opening':''}" aria-hidden="true">
      <div class="gift"><i></i><b>✿</b></div>
      <div class="pouch pouch-left"><span>✿</span></div>
      <div class="pouch pouch-right"><span>✿</span></div>
      <div class="unbox-flash"></div>
    </div>
      <h1>Blind box tanaman</h1><p>Temukan keenam tanaman kecil.</p></div>`}
    <button class="primary" data-open ${opening?'disabled':''}>${opening?'Membuka…':revealed?'Buka lagi':'Buka kotak gratis'}</button>
  </section>`}`
}

function choosePlant() {
  let roll = Math.random()*plants.reduce((sum,plant) => sum+plant.weight,0)
  return plants.findIndex(plant => (roll-=plant.weight)<0)
}

app.addEventListener('click',event => {
  const button=event.target.closest('button')
  if (!button || opening) return
  if (button.dataset.tab) {
    tab=button.dataset.tab
    render()
    app.querySelector('[aria-current="page"]')?.focus()
  }
  if (button.hasAttribute('data-open')) {
    result=null
    opening=true
    render()
    const delay=matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1150
    setTimeout(()=>{
      const index=choosePlant()
      result={index,isNew:counts[index]===0}
      counts[index]++
      try { localStorage.setItem(storageKey,JSON.stringify(counts)) }
      catch { storageWarning=true }
      opening=false
      render()
      app.querySelector('[data-open]')?.focus()
    },delay)
  }
})

render()
