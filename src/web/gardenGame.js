export const plants = {
  bambu: { name:'Bambu', icon:'🎋', cost:3, damage:4, color:'#b4d89e', role:'Menyerang di satu jalur' },
  mint: { name:'Mint', icon:'🌿', cost:2, damage:1, color:'#a9dfcf', role:'Memperlambat musuh satu jalur' },
  labu: { name:'Labu', icon:'🎃', cost:4, damage:3, color:'#ffd299', role:'Menyerang jalur sendiri dan jalur sebelah' }
}

export const chapters = [
  {name:'Pagar Kebun', desc:'Kenali tanaman dan lindungi gerbang.', waves:[[6,0,6],[0,12,0],[11,13,11]]},
  {name:'Jalur Embun', desc:'Serangan datang lebih cepat dari beberapa jalur.', waves:[[10,8,0],[0,15,13],[16,13,16],[16,26,18]]},
  {name:'Bukit Panen', desc:'Tahan serbuan sampai Kumbang Raja datang.', waves:[[12,12,10],[17,0,19],[17,22,17],[20,34,20],[24,58,24]]}
]

export const start = chapter => ({
  chapter, wave:0, coins:10, health:6, board:Array(9).fill(null), phase:'ready'
})

export function plant(state, index, kind) {
  const spec = plants[kind]
  if (state.phase !== 'ready' || !Object.hasOwn(plants,kind) || index < 0 || index > 8) return false
  const tile = state.board[index]
  if (tile && (tile.kind !== kind || tile.rank >= 3)) return false
  if (state.coins < spec.cost) return false
  state.coins -= spec.cost
  state.board[index] = {kind,rank:(tile?.rank || 0)+1}
  return true
}

export function move(state, from, to) {
  if (state.phase !== 'ready' || from === to || !Number.isInteger(from) || !Number.isInteger(to) ||
      from < 0 || from > 8 || to < 0 || to > 8) return false
  const source = state.board[from]
  const target = state.board[to]
  if (!source) return false
  if (target?.kind === source.kind && target.rank === source.rank && source.rank < 3) {
    state.board[to] = {...target,rank:target.rank+1}
    state.board[from] = null
  } else {
    state.board[to] = source
    state.board[from] = target
  }
  return true
}

export function launch(state) {
  if (state.phase !== 'ready' || !state.board.some(Boolean)) return false
  state.phase = 'battle'
  state.tick = 0
  state.enemies = chapters[state.chapter].waves[state.wave].map(hp => ({hp,max:hp,position:0}))
  return true
}

export function step(state) {
  if (state.phase !== 'battle') return
  state.tick++
  for (const [lane, enemy] of state.enemies.entries()) {
    if (enemy.hp <= 0 || enemy.position >= 100) continue
    let speed = 20
    for (const [index, unit] of state.board.entries()) {
      if (!unit) continue
      const distance = Math.abs(index % 3 - lane)
      if (distance === 0) {
        enemy.hp -= plants[unit.kind].damage * unit.rank
        if (unit.kind === 'mint') speed = 13
      } else if (distance === 1 && unit.kind === 'labu') enemy.hp -= unit.rank
    }
    if (enemy.hp > 0) {
      enemy.position = Math.min(100,enemy.position + speed)
      if (enemy.position === 100) state.health--
    }
  }
  if (state.health <= 0) state.phase = 'lost'
  else if (state.enemies.every(enemy => enemy.hp <= 0 || enemy.position >= 100)) {
    state.coins += state.enemies.filter(enemy => enemy.max && enemy.hp <= 0).length + 4
    state.wave++
    state.phase = state.wave === chapters[state.chapter].waves.length ? 'won' : 'ready'
  }
}
