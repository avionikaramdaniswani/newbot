import { plants, chapters, start, plant, move, launch, step } from './game.js'

const app = document.querySelector('#app')
const progressKey = 'seabot-garden-chapters-v1'
let unlocked = 0
let best = {}
try { best = JSON.parse(localStorage.getItem('seabot-garden-stars-v1')) || {} } catch {}
const stars = count => '★'.repeat(count)+'☆'.repeat(3-count)
try { unlocked = Math.max(0,Math.min(chapters.length,Number(localStorage.getItem(progressKey)) || 0)) } catch {}
let game, selection, timer
let message = ''
let arena
let usingPortable = false
const showRenderer = status => {
  document.querySelector('#renderer-status').textContent = status
}
const portable = status => import('./portable.js?v=6').then(({createPortableArena}) => {
  if (arena && status === 'Memuat 3D…') return
  showRenderer(status)
  if (usingPortable) return
  arena?.mount(null)
  arena = createPortableArena()
  usingPortable = true
  if (game) draw()
})
const fallbackTimer = setTimeout(() => void portable('Memuat 3D…').catch(console.error),1800)
import('./scene.js?v=6').then(({createGardenScene}) => {
  clearTimeout(fallbackTimer)
  const nextArena = createGardenScene()
  arena?.mount(null)
  arena = nextArena
  usingPortable = false
  showRenderer('3D · WebGL 2')
  if (game) draw()
}).catch(error => {
  clearTimeout(fallbackTimer)
  console.warn('WebGL arena unavailable',error)
  const reason = /context|WebGL/i.test(error.message) ? 'WebGL 2 gagal aktif' : 'File 3D gagal dimuat'
  return portable(reason)
}).catch(console.error)

document.addEventListener('webglcontextlost',event => {
  event.preventDefault()
  void portable('Koneksi GPU terputus').catch(console.error)
},true)


function lobby() {
  document.body.classList.remove('playing')
  arena?.mount(null)
  clearInterval(timer)
  game = selection = null
  app.innerHTML = `<section class="campaign"><div class="campaign-heading"><small>KAMPANYE SOLO</small><h1>Kebun Benteng</h1></div>
    <div class="map" aria-label="Peta chapter"><div class="trail" aria-hidden="true"></div>
    ${chapters.map((chapter,i)=>`<button class="map-node node-${i}" data-chapter="${i}" ${i>unlocked?'disabled':''} aria-label="Chapter ${i+1} · ${chapter.name}">
      <b>${i<unlocked?'✓':i+1}</b><strong>${chapter.name}</strong><small>${i>unlocked?'Terkunci':stars(best[i] || 0)}</small>
    </button>`).join('')}</div>
    <div class="chapter-note"><strong>${chapters[Math.min(unlocked,chapters.length-1)].name}</strong>
    <p>${chapters[Math.min(unlocked,chapters.length-1)].desc}</p></div></section>`
}

function draw() {
  document.body.classList.add('playing')
  const {phase,chapter,wave,health,coins,board,enemies} = game
  const level = chapters[chapter]
  const battle = phase === 'battle'
  const ended = phase === 'won' || phase === 'lost'
  app.innerHTML = `<div class="match-title"><button class="back" data-action="lobby" aria-label="Kembali ke chapter">‹</button><h1>${level.name}</h1><button class="back" data-action="fullscreen" aria-label="Layar penuh">⛶</button></div>
    <div class="combat-hud"><div class="stats"><span>Gerbang <b>${health}/6</b></span><span>Koin <b>${coins}</b></span>
    <span>Gelombang <b>${Math.min(wave+1,level.waves.length)}/${level.waves.length}</b></span></div><progress class="wave-progress" max="${level.waves.length}" value="${wave}" aria-label="Gelombang selesai"></progress></div>
    <div class="field"><div class="lanes">${level.waves[Math.min(wave,level.waves.length-1)].map((hp,i)=>{
      const enemy = battle ? enemies[i] : null
      const visible = enemy ? enemy.hp > 0 && enemy.position < 100 : hp > 0 && !ended
      return `<div class="lane">${visible?`<span aria-label="Musuh jalur ${i+1}">${hp>=34?'🪲':'🐛'}</span><small>${Math.max(0,enemy?.hp ?? hp)} HP</small>
        <progress value="${enemy?.position ?? 0}" max="100" aria-label="Jarak musuh ke gerbang"></progress>`:''}</div>`
    }).join('')}</div><div class="board">${board.map((unit,i)=>`<button class="tile ${selection?.index===i?'selected':''}" data-tile="${i}" ${battle||ended?'disabled':''} aria-label="Petak ${i+1}${unit?', '+plants[unit.kind].name+' tingkat '+unit.rank:', kosong'}">
    ${unit?`<span>${plants[unit.kind].icon}</span><small>Tk. ${unit.rank}</small>`:'+'}</button>`).join('')}</div></div>
    <div class="match-controls">${ended?`<section class="result"><h2>${phase==='won'?'Kebun selamat':'Gerbang jebol'}</h2>${phase==='won'?`<p class="earned-stars" aria-label="${best[chapter]} bintang">${stars(best[chapter])}</p>`:''}
      <button class="primary" data-action="${phase==='won'&&chapter+1<chapters.length?'next':'retry'}">${phase==='won'&&chapter+1<chapters.length?'Chapter berikutnya':'Main lagi'}</button></section>`:
    `<div class="plants" aria-label="Pilih tanaman">${Object.entries(plants).map(([id,spec])=>`<button data-plant="${id}" class="${selection?.kind===id?'selected':''}" ${battle?'disabled':''}>
      <span class="plant-emblem ${id}" aria-hidden="true"></span><strong>${spec.name}</strong><small>${spec.cost} koin</small></button>`).join('')}</div>
      <p class="hint" role="status">${battle?'Tanaman sedang bertahan.':message || 'Tap kartu lalu petak. Gabungkan tanaman sejenis dan setingkat.'}</p>
      <button class="primary" data-action="launch" ${battle?'disabled':''}>${battle?'Gelombang berjalan…':'Mulai gelombang'}</button>`}</div>`
  arena?.mount(app.querySelector('.field'),game,selection)
}

function openChapter(chapter) {
  clearInterval(timer)
  game = start(chapter)
  message = ''
  selection = null
  draw()
}

app.addEventListener('click', event => {
  const button = event.target.closest('button')
  if (!button || button.disabled) return
  const {chapter,action,tile,plant:kind} = button.dataset
  if (chapter !== undefined) {
    const id = Number(chapter)
    if (id <= unlocked && chapters[id]) openChapter(id)
    return
  }
  if (!game) return
  if (action === 'lobby') return lobby()
  if (action === 'fullscreen') {
    if (document.fullscreenElement) void document.exitFullscreen?.().catch(() => {})
    else if (document.documentElement.requestFullscreen) {
      void document.documentElement.requestFullscreen().catch(() => {
        message = 'Untuk menutup bilah WhatsApp, buka game di browser.'
        draw()
      })
    } else {
      message = 'Untuk menutup bilah WhatsApp, buka game di browser.'
      draw()
    }
    return
  }
  if (action === 'retry') return openChapter(game.chapter)
  if (action === 'next') return openChapter(game.chapter+1)
  message = ''
  if (kind) {
    selection = {kind}
    message = plants[kind].role
  }
  if (tile !== undefined) {
    const index = Number(tile)
    if (selection?.kind) {
      if (plant(game,index,selection.kind)) selection = null
      else message = 'Periksa koin, jenis tanaman, atau tingkat tanaman di petak itu.'
    } else if (selection?.index !== undefined) {
      move(game,selection.index,index)
      selection = null
    } else if (game.board[index]) selection = {index}
  }
  if (action === 'launch') {
    if (!launch(game)) message = 'Tanam minimal satu tanaman dulu.'
    else {
      selection = null
      timer = setInterval(() => {
        step(game)
        if (game.phase !== 'battle') clearInterval(timer)
        if (game.phase === 'won') {
          const score = 1 + Number(game.health >= 5) + Number(game.board.some(unit=>unit?.rank===3))
          best[game.chapter] = Math.max(best[game.chapter] || 0,score)
          try { localStorage.setItem('seabot-garden-stars-v1',JSON.stringify(best)) } catch {}
          unlocked = Math.max(unlocked,game.chapter+1)
          try { localStorage.setItem(progressKey,String(unlocked)) } catch {}
        }
        draw()
      },650)
    }
  }
  draw()
})
lobby()
