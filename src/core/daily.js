import { profileIdentity } from './profile.js'

const DAILY_INTERVAL_MS = 12 * 60 * 60_000
const MIN_COIN = 20
const MAX_COIN = 50
const rupiah = new Intl.NumberFormat('id-ID')

function formatRemaining(ms) {
  if (ms <= 0) return 'sekarang'
  const totalMinutes = Math.ceil(ms / 60_000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours > 0 && minutes > 0) return `${hours} jam ${minutes} menit`
  if (hours > 0) return `${hours} jam`
  return `${minutes} menit`
}

export function createDaily({ profiles, aliases }) {
  return async function handleDaily({ socket, message, active }) {
    if (!active()) return
    const chat = message.key?.remoteJid
    if (!chat) return

    const body = message.message
    const text = (
      body?.conversation ??
      body?.extendedTextMessage?.text ??
      body?.imageMessage?.caption ??
      ''
    ).trim()

    if (!/^\.daily(?:\s|$)/i.test(text)) return

    const reply = msg => active() && socket.sendMessage(chat, { text: msg }, { quoted: message })
    const lid = await profileIdentity(message.key, socket.signalRepository?.lidMapping, aliases)
    if (!lid) {
      return reply('Identitas WhatsApp belum terpetakan. Ketik `.profile` terlebih dahulu lalu coba lagi.')
    }

    const now = Date.now()
    const cutoff = now - DAILY_INTERVAL_MS
    const cleanName = message.pushName?.trim().replace(/[\r\n*_`~]/g, '').slice(0, 80)

    await profiles.updateOne(
      { _id: lid },
      {
        $setOnInsert: {
          createdAt: new Date(now),
          name: cleanName || 'Pengguna WhatsApp',
          saldo: 0,
          coin: 0
        }
      },
      { upsert: true }
    ).catch(err => {
      if (err?.code !== 11000) throw err
    })

    const reward = MIN_COIN + Math.floor(Math.random() * (MAX_COIN - MIN_COIN + 1))
    const updated = await profiles.findOneAndUpdate(
      {
        _id: lid,
        $or: [
          { lastDailyAt: { $exists: false } },
          { lastDailyAt: null },
          { lastDailyAt: { $lte: cutoff } }
        ]
      },
      {
        $inc: { coin: reward },
        $set: { lastDailyAt: now }
      },
      { returnDocument: 'after' }
    )

    if (!updated) {
      const current = await profiles.findOne({ _id: lid })
      const waitMs = (current?.lastDailyAt ?? now) + DAILY_INTERVAL_MS - now
      return reply(`Kamu sudah klaim \`.daily\`. Coba lagi dalam *${formatRemaining(waitMs)}*.`)
    }

    return reply([
      '*Klaim Daily Berhasil!*',
      '────────────────',
      `Hadiah: *+${reward} coin*`,
      `Coin sekarang: *${rupiah.format(updated.coin ?? 0)} coin*`,
      'Klaim berikutnya: 12 jam lagi'
    ].join('\n'))
  }
}
