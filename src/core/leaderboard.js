import { profileIdentity } from './profile.js'

const rupiah = new Intl.NumberFormat('id-ID')
const medals = ['🥇', '🥈', '🥉']

export function createLeaderboard({ profiles, aliases }) {
  return async function handleLeaderboard({ socket, message, active }) {
    if (!active()) return
    const chat = message.key?.remoteJid
    if (!chat) return

    const body = message.message
    const text = (
      body?.conversation ??
      body?.extendedTextMessage?.text ??
      body?.imageMessage?.caption ??
      ''
    ).trim().toLowerCase()

    if (text !== '.topcoin' && text !== '.topsaldo') return

    const isCoin = text === '.topcoin'
    const field = isCoin ? 'coin' : 'saldo'
    const reply = msg => active() && socket.sendMessage(chat, { text: msg }, { quoted: message })

    const top = await profiles
      .find({})
      .sort({ [field]: -1, createdAt: 1 })
      .limit(10)
      .toArray()

    if (!top.length) {
      return reply('Belum ada data pengguna. Ketik `.profile` untuk mendaftar.')
    }

    const formatVal = val => (isCoin ? `${rupiah.format(val)} coin` : `Rp${rupiah.format(val)}`)
    const lines = [
      isCoin ? '*Top 10 Coin*' : '*Top 10 Saldo*',
      '────────────────',
      ...top.map((user, i) => {
        const rank = medals[i] || `${i + 1}.`
        const name = user.name || 'Pengguna WhatsApp'
        const val = Number(user[field] ?? 0)
        return `${rank} *${name}* — ${formatVal(val)}`
      })
    ]

    const lid = await profileIdentity(message.key, socket.signalRepository?.lidMapping, aliases).catch(() => null)
    if (lid) {
      const me = await profiles.findOne({ _id: lid }).catch(() => null)
      if (me) {
        const myVal = Number(me[field] ?? 0)
        const ahead = await profiles.countDocuments({ [field]: { $gt: myVal } }).catch(() => null)
        if (ahead !== null) {
          lines.push('────────────────', `Posisi kamu: *#${ahead + 1}* (${formatVal(myVal)})`)
        }
      }
    }

    return reply(lines.join('\n'))
  }
}
