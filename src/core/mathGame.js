import { normalizeMessageContent } from '@itsliaaa/baileys'
import { profileIdentity } from './profile.js'

const rupiah = new Intl.NumberFormat('id-ID')
const COOLDOWN_MS = 5_000

const LEVELS = {
  1: { label: 'Easy', seconds: 20, reward: 10 },
  2: { label: 'Medium', seconds: 30, reward: 25 },
  3: { label: 'Hard', seconds: 35, reward: 50 }
}

function buildQuestionBanks() {
  const easy = new Map()
  const medium = new Map()
  const hard = new Map()

  const add = (bank, q, a) => {
    if (!bank.has(q)) bank.set(q, { q, a })
  }

  // Easy: 220+ unique 1-step arithmetic questions
  for (let i = 0; i < 600 && easy.size < 220; i++) {
    const mode = i % 4
    if (mode === 0) {
      const a = 12 + ((i * 7) % 85)
      const b = 11 + ((i * 13) % 85)
      add(easy, `${a} + ${b}`, a + b)
    } else if (mode === 1) {
      const b = 10 + ((i * 11) % 60)
      const a = b + 8 + ((i * 5) % 70)
      add(easy, `${a} - ${b}`, a - b)
    } else if (mode === 2) {
      const a = 3 + ((i * 3) % 10)
      const b = 4 + ((i * 7) % 11)
      add(easy, `${a} × ${b}`, a * b)
    } else {
      const b = 2 + ((i * 5) % 11)
      const ans = 3 + ((i * 9) % 15)
      add(easy, `${b * ans} ÷ ${b}`, ans)
    }
  }

  // Medium: 220+ unique 2-step & percentage questions
  for (let i = 0; i < 700 && medium.size < 220; i++) {
    const mode = i % 5
    if (mode === 0) {
      const a = 6 + ((i * 5) % 14)
      const b = 4 + ((i * 7) % 12)
      const c = 15 + ((i * 11) % 75)
      add(medium, `${a} × ${b} + ${c}`, a * b + c)
    } else if (mode === 1) {
      const a = 8 + ((i * 3) % 15)
      const b = 5 + ((i * 9) % 12)
      const c = 10 + ((i * 7) % 35)
      add(medium, `${a} × ${b} - ${c}`, a * b - c)
    } else if (mode === 2) {
      const a = 120 + ((i * 17) % 380)
      const b = 110 + ((i * 23) % 390)
      const c = 50 + ((i * 13) % 180)
      add(medium, `${a} + ${b} - ${c}`, a + b - c)
    } else if (mode === 3) {
      const pcts = [10, 20, 25, 50, 75]
      const p = pcts[i % pcts.length]
      const base = (4 + ((i * 3) % 24)) * 20
      add(medium, `${p}% dari ${base}`, (p * base) / 100)
    } else {
      const a = 11 + (i % 15)
      const b = 12 + ((i * 7) % 40)
      add(medium, `${a}² + ${b}`, a * a + b)
    }
  }

  // Hard: 220+ unique multi-step, algebra & root questions
  for (let i = 0; i < 800 && hard.size < 220; i++) {
    const mode = i % 5
    if (mode === 0) {
      const a = 12 + ((i * 5) % 18)
      const b = 7 + ((i * 3) % 14)
      const c = 6 + ((i * 7) % 13)
      const d = 8 + ((i * 11) % 15)
      add(hard, `${a} × ${b} + ${c} × ${d}`, a * b + c * d)
    } else if (mode === 1) {
      const a = 25 + ((i * 7) % 45)
      const b = 8 + ((i * 5) % 15)
      const c = 4 + ((i * 3) % 9)
      const d = 15 + ((i * 13) % 60)
      add(hard, `(${a} - ${b}) × ${c} + ${d}`, (a - b) * c + d)
    } else if (mode === 2) {
      const k = 2 + (i % 6)
      const x = 4 + ((i * 7) % 25)
      const b = 6 + ((i * 11) % 30)
      const total = k * x + b
      add(hard, `${k}x + ${b} = ${total}, nilai x = ?`, x)
    } else if (mode === 3) {
      const b = 4 + (i % 12)
      const q = 8 + ((i * 5) % 22)
      const c = 5 + ((i * 7) % 14)
      const d = 3 + ((i * 3) % 11)
      add(hard, `${b * q} ÷ ${b} + ${c} × ${d}`, q + c * d)
    } else {
      const r = 6 + (i % 14)
      const m = 4 + ((i * 5) % 15)
      const s = 10 + ((i * 9) % 45)
      add(hard, `√${r * r} × ${m} - ${s}`, r * m - s)
    }
  }

  return {
    1: [...easy.values()],
    2: [...medium.values()],
    3: [...hard.values()]
  }
}

const BANKS = buildQuestionBanks()

export function createMathGame({ profiles, aliases }) {
  const games = new Map()
  const cooldowns = new Map()
  const queues = { 1: [], 2: [], 3: [] }

  function pickQuestion(level) {
    if (!queues[level].length) {
      const pool = [...BANKS[level]]
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[pool[i], pool[j]] = [pool[j], pool[i]]
      }
      queues[level] = pool
    }
    return queues[level].pop()
  }

  async function addCoin(lid, name, delta) {
    const cleanName = name?.trim().replace(/[\r\n*_`~]/g, '').slice(0, 80)
    const updated = await profiles.findOneAndUpdate(
      { _id: lid },
      [{
        $set: {
          createdAt: { $ifNull: ['$createdAt', '$$NOW'] },
          name: cleanName ? { $literal: cleanName } : { $ifNull: ['$name', 'Pengguna WhatsApp'] },
          saldo: { $ifNull: ['$saldo', 0] },
          coin: { $add: [{ $ifNull: ['$coin', 0] }, delta] }
        }
      }],
      { upsert: true, returnDocument: 'after' }
    )
    return updated?.coin ?? 0
  }

  return async function handleMath({ socket, message, active }) {
    if (!active()) return
    const chat = message.key?.remoteJid
    if (!chat) return

    const body = normalizeMessageContent(message.message)
    const text = (
      body?.conversation ??
      body?.extendedTextMessage?.text ??
      body?.imageMessage?.caption ??
      ''
    ).trim()

    const startMatch = text.match(/^\.math(?:\s+(\S+))?$/i)
    const reply = msg => active() && socket.sendMessage(chat, { text: msg }, { quoted: message })

    if (startMatch) {
      const arg = startMatch[1]
      if (!arg) {
        return reply([
          '*Kuis Matematika (.math)*',
          '────────────────',
          '▸ `.math 1` → Easy (20 dtk, +10 coin)',
          '▸ `.math 2` → Medium (30 dtk, +25 coin)',
          '▸ `.math 3` → Hard (35 dtk, +50 coin)'
        ].join('\n'))
      }

      const level = Number.parseInt(arg, 10)
      if (!LEVELS[level]) {
        return reply('Pilih level `1` (Easy), `2` (Medium), atau `3` (Hard). Contoh: `.math 2`')
      }

      if (games.has(chat)) {
        return reply('Masih ada soal `.math` yang aktif di chat ini. Jawab dulu soalnya!')
      }

      const cdUntil = cooldowns.get(chat) ?? 0
      if (cdUntil > Date.now()) {
        const secs = Math.ceil((cdUntil - Date.now()) / 1000)
        return reply(`Tunggu *${secs} detik* sebelum memulai \`.math\` lagi.`)
      }

      const cfg = LEVELS[level]
      const item = pickQuestion(level)
      const game = { chat, level, cfg, item, timer: null }
      games.set(chat, game)

      game.timer = setTimeout(() => {
        if (games.get(chat) !== game) return
        games.delete(chat)
        cooldowns.set(chat, Date.now() + COOLDOWN_MS)
        if (!active()) return
        socket.sendMessage(chat, {
          text: [
            '*Waktu Habis!*',
            '────────────────',
            `Soal: *${item.q}*`,
            `Jawaban: *${item.a}*`
          ].join('\n')
        }).catch(() => {})
      }, cfg.seconds * 1000).unref()

      return reply([
        `*Kuis Math · Level ${level} (${cfg.label})*`,
        '────────────────',
        `Soal: *${item.q}*`,
        '',
        `Waktu: *${cfg.seconds} detik*`,
        `Hadiah: *+${cfg.reward} coin*`,
        'Ketik langsung angkanya untuk menjawab!'
      ].join('\n'))
    }

    const game = games.get(chat)
    if (!game || !/^-?\d+$/.test(text)) return

    const guess = Number.parseInt(text, 10)
    if (guess !== game.item.a) return

    clearTimeout(game.timer)
    games.delete(chat)
    cooldowns.set(chat, Date.now() + COOLDOWN_MS)

    const lid = await profileIdentity(message.key, socket.signalRepository?.lidMapping, aliases).catch(() => null)
    const newCoin = lid ? await addCoin(lid, message.pushName, game.cfg.reward).catch(() => null) : null
    const winnerName = message.pushName?.trim() || 'Pemenang'

    return reply([
      '*Jawaban Benar!*',
      '────────────────',
      `Pemenang: *${winnerName}*`,
      `Soal: ${game.item.q} = *${game.item.a}*`,
      `Hadiah: *+${game.cfg.reward} coin*`,
      ...(newCoin !== null ? [`Coin sekarang: *${rupiah.format(newCoin)} coin*`] : [])
    ].join('\n'))
  }
}
