import { randomBytes } from 'node:crypto'
import { normalizeMessageContent } from '@itsliaaa/baileys'
import { profileIdentity } from './profile.js'

const BOMBS_COUNT = 2
const SAFE_COUNT = 9 - BOMBS_COUNT
const PENALTY = 30
const REWARDS = [5, 15, 30, 50, 75, 100, 125]
const TURN_TIMEOUT_MS = 45_000
const COOLDOWN_MS = 5_000

const NUM_EMOJIS = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣']
const rupiah = new Intl.NumberFormat('id-ID')

function generateBombs() {
  const indices = [0, 1, 2, 3, 4, 5, 6, 7, 8]
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[indices[i], indices[j]] = [indices[j], indices[i]]
  }
  return new Set(indices.slice(0, BOMBS_COUNT))
}

function renderGrid(game, revealAll = false, hitIndex = -1) {
  const cells = []
  for (let i = 0; i < 9; i++) {
    if (i === hitIndex) {
      cells.push('💥')
    } else if (game.opened.has(i)) {
      cells.push('🪙')
    } else if (revealAll && game.bombs.has(i)) {
      cells.push('💣')
    } else {
      cells.push(NUM_EMOJIS[i])
    }
  }
  return [
    cells.slice(0, 3).join(' '),
    cells.slice(3, 6).join(' '),
    cells.slice(6, 9).join(' ')
  ].join('\n')
}

function extractInput(message) {
  const body = normalizeMessageContent(message.message)
  const text = (
    body?.conversation ??
    body?.extendedTextMessage?.text ??
    body?.imageMessage?.caption ??
    ''
  ).trim()

  let buttonId =
    body?.buttonsResponseMessage?.selectedButtonId ??
    body?.templateButtonReplyMessage?.selectedId ??
    body?.listResponseMessage?.singleSelectReply?.selectedRowId

  if (!buttonId && body?.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson) {
    try {
      buttonId = JSON.parse(body.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson).id
    } catch {}
  }

  return { text, buttonId: typeof buttonId === 'string' ? buttonId.trim() : '' }
}

export function createTebakBom({ profiles, aliases }) {
  const games = new Map()
  const cooldowns = new Map()

  async function adjustCoin(lid, name, delta) {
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

  function clearGame(game) {
    clearTimeout(game.timer)
    games.delete(game.key)
  }

  function scheduleTimeout(game, socket, active) {
    clearTimeout(game.timer)
    game.timer = setTimeout(async () => {
      if (games.get(game.key) !== game) return
      clearGame(game)
      cooldowns.set(game.lid, Date.now() + COOLDOWN_MS)
      if (!active()) return
      if (game.opened.size > 0) {
        const newCoin = await adjustCoin(game.lid, game.name, -PENALTY).catch(() => null)
        await socket.sendMessage(game.chat, {
          text: [
            '*Waktu Tebak Bom Habis!*',
            '────────────────',
            renderGrid(game, true),
            '',
            `Kamu telat memilih / ambil hadiah.`,
            `Penalti: *-${PENALTY} coin*${newCoin !== null ? ` · Coin sekarang: *${rupiah.format(newCoin)} coin*` : ''}`
          ].join('\n')
        }).catch(() => {})
      } else {
        await socket.sendMessage(game.chat, {
          text: 'Waktu *Tebak Bom* habis. Permainan dibatalkan.'
        }).catch(() => {})
      }
    }, TURN_TIMEOUT_MS).unref()
  }

  return async function handleTebakBom({ socket, message, active }) {
    if (!active()) return
    const chat = message.key?.remoteJid
    if (!chat) return

    const { text, buttonId } = extractInput(message)
    const isStart = /^\.tebakbom(?:\s|$)/i.test(text)
    const isPick = /^[1-9]$/.test(text)
    const isCashoutText = /^\.?ambil$/i.test(text)
    const isCashoutBtn = buttonId.startsWith('tb:ambil:')

    if (!isStart && !isPick && !isCashoutText && !isCashoutBtn) return

    const lid = await profileIdentity(message.key, socket.signalRepository?.lidMapping, aliases)
    if (!lid) {
      if (isStart) {
        await socket.sendMessage(chat, {
          text: 'Identitas WhatsApp belum terpetakan. Ketik `.profile` terlebih dahulu lalu coba lagi.'
        }, { quoted: message })
      }
      return
    }

    const gameKey = `${chat}:${lid}`
    const reply = content => active() && socket.sendMessage(chat, content, { quoted: message })

    if (isStart) {
      if (games.has(gameKey)) {
        return reply({ text: 'Kamu masih punya permainan `.tebakbom` yang aktif di chat ini. Pilih angka `1`–`9` atau ketik `ambil`.' })
      }
      const cdUntil = cooldowns.get(lid) ?? 0
      if (cdUntil > Date.now()) {
        const secs = Math.ceil((cdUntil - Date.now()) / 1000)
        return reply({ text: `Tunggu *${secs} detik* lagi sebelum bermain \`.tebakbom\`.` })
      }

      const game = {
        key: gameKey,
        chat,
        lid,
        name: message.pushName,
        token: randomBytes(4).toString('hex'),
        bombs: generateBombs(),
        opened: new Set(),
        timer: null
      }
      games.set(gameKey, game)
      scheduleTimeout(game, socket, active)

      return reply({
        text: [
          `*Tebak Bom (9 Kotak · ${BOMBS_COUNT} Bom)*`,
          '────────────────',
          renderGrid(game),
          '',
          `Balas dengan angka *1–9* untuk membuka kotak.`,
          `Hadiah: 5 → 15 → 30 → 50 → 75 → 100 → *125 coin*`,
          `Kena bom: *-${PENALTY} coin* (bisa minus)`
        ].join('\n')
      })
    }

    const game = games.get(gameKey)
    if (!game) return

    if (isCashoutBtn || isCashoutText) {
      if (isCashoutBtn && buttonId !== `tb:ambil:${game.token}`) return
      if (game.opened.size === 0) {
        return reply({ text: 'Buka minimal 1 kotak aman dulu sebelum ambil hadiah!' })
      }
      const reward = REWARDS[game.opened.size - 1]
      clearGame(game)
      cooldowns.set(lid, Date.now() + COOLDOWN_MS)
      const newCoin = await adjustCoin(lid, game.name, reward)
      return reply({
        text: [
          '*Cash Out Berhasil!*',
          '────────────────',
          renderGrid(game, true),
          '',
          `Kotak aman dibuka: *${game.opened.size}*`,
          `Hadiah: *+${reward} coin*`,
          `Coin sekarang: *${rupiah.format(newCoin)} coin*`
        ].join('\n')
      })
    }

    // Pick 1..9
    const idx = Number.parseInt(text, 10) - 1
    if (game.opened.has(idx)) {
      return reply({ text: `Kotak *${idx + 1}* sudah dibuka. Pilih angka lain!` })
    }

    if (game.bombs.has(idx)) {
      clearGame(game)
      cooldowns.set(lid, Date.now() + COOLDOWN_MS)
      const newCoin = await adjustCoin(lid, game.name, -PENALTY)
      return reply({
        text: [
          '*BOOM! Kena Bom!*',
          '────────────────',
          renderGrid(game, true, idx),
          '',
          `Kotak *${idx + 1}* berisi bom.`,
          `Penalti: *-${PENALTY} coin*`,
          `Coin sekarang: *${rupiah.format(newCoin)} coin*`
        ].join('\n')
      })
    }

    game.opened.add(idx)
    const openedCount = game.opened.size
    const currentReward = REWARDS[openedCount - 1]

    if (openedCount >= SAFE_COUNT) {
      clearGame(game)
      cooldowns.set(lid, Date.now() + COOLDOWN_MS)
      const newCoin = await adjustCoin(lid, game.name, currentReward)
      return reply({
        text: [
          '*MENANG SEMPURNA!*',
          '────────────────',
          renderGrid(game, true),
          '',
          `Semua ${SAFE_COUNT} kotak aman berhasil dibuka!`,
          `Hadiah Maksimal: *+${currentReward} coin*`,
          `Coin sekarang: *${rupiah.format(newCoin)} coin*`
        ].join('\n')
      })
    }

    scheduleTimeout(game, socket, active)
    const nextReward = REWARDS[openedCount]
    const msgText = [
      `*Aman! (${openedCount}/${SAFE_COUNT})*`,
      '────────────────',
      renderGrid(game),
      '',
      `Hadiah sementara: *+${currentReward} coin*`,
      `Kotak berikutnya: *+${nextReward} coin*`,
      '',
      'Balas *1–9* untuk lanjut, atau ketik *ambil* untuk cairkan.'
    ].join('\n')

    try {
      await reply({
        text: msgText,
        footer: 'Lanjut pilih angka atau ambil hadiah',
        buttons: [{ text: `Ambil +${currentReward} coin`, id: `tb:ambil:${game.token}` }]
      })
    } catch {
      await reply({ text: msgText })
    }
  }
}
