import { profileIdentity } from './profile.js'

const rupiah = new Intl.NumberFormat('id-ID')
const DEFAULT_MIN_RATE = 1   // Rp 1 per 100 coin
const DEFAULT_MAX_RATE = 10  // Rp 10 per 100 coin (Rp 1 per 10 coin)
const DEFAULT_INTERVAL_MS = 5 * 60_000

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function nextMarketRate(current, minRate, maxRate) {
  if (minRate >= maxRate) return minRate
  const mid = (minRate + maxRate) / 2
  const bias = current < mid ? 0.58 : current > mid ? 0.42 : 0.5
  const direction = Math.random() < bias ? 1 : -1
  const stepSize = Math.random() < 0.72 ? 1 : 2
  let next = clamp(current + direction * stepSize, minRate, maxRate)
  if (next === current && maxRate > minRate) {
    next = current === minRate ? minRate + 1 : current === maxRate ? maxRate - 1 : current
  }
  return next
}

function formatCountdown(ms) {
  if (ms <= 0) return 'sebentar lagi'
  const totalSec = Math.ceil(ms / 1000)
  const mins = Math.floor(totalSec / 60)
  const secs = totalSec % 60
  if (mins > 0 && secs > 0) return `${mins} menit ${secs} detik`
  if (mins > 0) return `${mins} menit`
  return `${secs} detik`
}

export function createCoinMarket({ settings, profiles, aliases }) {
  let state = {
    ratePer100: 5,
    prevRatePer100: 5,
    minRate: DEFAULT_MIN_RATE,
    maxRate: DEFAULT_MAX_RATE,
    intervalMs: DEFAULT_INTERVAL_MS,
    updatedAt: Date.now(),
    nextUpdateAt: Date.now() + DEFAULT_INTERVAL_MS,
    history: [5]
  }
  let timer

  async function saveState() {
    await settings.updateOne(
      { _id: 'coin_market' },
      { $set: state },
      { upsert: true }
    ).catch(() => {})
  }

  async function tick() {
    const now = Date.now()
    const nextRate = nextMarketRate(state.ratePer100, state.minRate, state.maxRate)
    const history = [...(state.history || []), nextRate].slice(-10)
    state = {
      ...state,
      prevRatePer100: state.ratePer100,
      ratePer100: nextRate,
      updatedAt: now,
      nextUpdateAt: now + state.intervalMs,
      history
    }
    await saveState()
    return state
  }

  async function init() {
    const saved = await settings.findOne({ _id: 'coin_market' }).catch(() => null)
    const now = Date.now()
    if (saved) {
      state = {
        ratePer100: clamp(Number(saved.ratePer100) || 5, DEFAULT_MIN_RATE, DEFAULT_MAX_RATE),
        prevRatePer100: clamp(Number(saved.prevRatePer100) || 5, DEFAULT_MIN_RATE, DEFAULT_MAX_RATE),
        minRate: Number(saved.minRate) || DEFAULT_MIN_RATE,
        maxRate: Number(saved.maxRate) || DEFAULT_MAX_RATE,
        intervalMs: Number(saved.intervalMs) || DEFAULT_INTERVAL_MS,
        updatedAt: Number(saved.updatedAt) || now,
        nextUpdateAt: Number(saved.nextUpdateAt) || (now + DEFAULT_INTERVAL_MS),
        history: Array.isArray(saved.history) && saved.history.length ? saved.history.slice(-10) : [5]
      }
      if (state.nextUpdateAt <= now) {
        await tick()
      }
    } else {
      await saveState()
    }

    clearInterval(timer)
    timer = setInterval(() => {
      tick().catch(() => {})
    }, state.intervalMs).unref()
  }

  function stop() {
    clearInterval(timer)
  }

  function getState() {
    return { ...state }
  }

  async function handleCoinMarket({ socket, message, active }) {
    if (!active()) return
    const chat = message.key?.remoteJid
    if (!chat) return

    const body = message.message
    const text = (
      body?.conversation ??
      body?.extendedTextMessage?.text ??
      body?.imageMessage?.caption ??
      body?.videoMessage?.caption ??
      ''
    ).trim()

    const match = text.match(/^\.(kurs|market|convert|tukar)(?:\s+([\s\S]+))?$/i)
    if (!match) return

    const cmd = match[1].toLowerCase()
    const arg = (match[2] ?? '').trim()
    const reply = msg => active() && socket.sendMessage(chat, { text: msg }, { quoted: message })

    if (cmd === 'kurs' || cmd === 'market') {
      const now = Date.now()
      const diff = state.ratePer100 - state.prevRatePer100
      const trendIcon = diff > 0 ? `📈 +Rp${diff}` : diff < 0 ? `📉 -Rp${Math.abs(diff)}` : '➖ Stabil'
      const historyLine = state.history.map(v => `Rp${v}`).join(' → ')
      return reply([
        '*Kurs Coin Saat Ini*',
        '────────────────',
        `100 coin = *Rp${rupiah.format(state.ratePer100)}* (${trendIcon})`,
        `1.000 coin = *Rp${rupiah.format(state.ratePer100 * 10)}*`,
        '',
        `Riwayat: ${historyLine}`,
        `Update berikutnya: ${formatCountdown(state.nextUpdateAt - now)}`,
        '',
        'Ketik `.convert <jumlah_coin>` untuk tukar ke saldo (kelipatan 100).'
      ].join('\n'))
    }

    // .convert / .tukar
    const amount = Number.parseInt(arg, 10)
    if (!arg || !Number.isInteger(amount) || amount < 100 || amount % 100 !== 0) {
      return reply([
        'Format salah. Jumlah coin harus minimal *100* dan kelipatan *100*.',
        'Contoh: `.convert 500`',
        `Kurs saat ini: *100 coin = Rp${rupiah.format(state.ratePer100)}*`
      ].join('\n'))
    }

    const lid = await profileIdentity(message.key, socket.signalRepository?.lidMapping, aliases)
    if (!lid) {
      return reply('Identitas WhatsApp belum terpetakan. Ketik `.profile` terlebih dahulu lalu coba lagi.')
    }

    const gainedSaldo = (amount / 100) * state.ratePer100
    const updated = await profiles.findOneAndUpdate(
      { _id: lid, coin: { $gte: amount } },
      { $inc: { coin: -amount, saldo: gainedSaldo } },
      { returnDocument: 'after' }
    )

    if (!updated) {
      const current = await profiles.findOne({ _id: lid })
      const currentCoin = current?.coin ?? 0
      return reply(`Coin kamu tidak mencukupi. Coin saat ini: *${rupiah.format(currentCoin)} coin*.`)
    }

    return reply([
      '*Convert Berhasil!*',
      '────────────────',
      `Ditukar: *${rupiah.format(amount)} coin*`,
      `Kurs: Rp${rupiah.format(state.ratePer100)} / 100 coin`,
      `Didapat: *+Rp${rupiah.format(gainedSaldo)}*`,
      '',
      `Sisa Coin: *${rupiah.format(updated.coin ?? 0)} coin*`,
      `Saldo Sekarang: *Rp${rupiah.format(updated.saldo ?? 0)}*`
    ].join('\n'))
  }

  return { init, stop, getState, handleCoinMarket }
}
