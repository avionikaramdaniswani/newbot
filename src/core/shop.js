import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { profileIdentity } from './profile.js'

export const shopItems = {
  detektif: { kind: 'title', name: 'Detektif', price: 40 },
  juara: { kind: 'title', name: 'Juara Suit', price: 60 },
  stiker: { kind: 'title', name: 'Raja Stiker', price: 80 },
  senja: { kind: 'quote', name: 'Senja Peach', price: 45, bubble: '#ffe1c8', ink: '#382117', accent: '#934218' },
  langit: { kind: 'quote', name: 'Langit Pagi', price: 45, bubble: '#e3efff', ink: '#223047', accent: '#284f96' },
  malam: { kind: 'quote', name: 'Midnight', price: 60, bubble: '#27273d', ink: '#fff7ef', accent: '#ffc18f' }
}

export function createShop({ profiles, aliases, getPublicUrl }) {
  const secret = randomBytes(32)
  const sign = value => createHmac('sha256', secret).update('seabot-shop:' + value).digest()
  function identify(token) {
    if (typeof token !== 'string' || token.length > 256) return
    const match = token.match(/^([A-Za-z0-9_-]+)\.(\d+)\.([a-f0-9]{64})$/)
    if (!match || Number(match[2]) < Date.now()) return
    if (!timingSafeEqual(sign(match[1] + '.' + match[2]), Buffer.from(match[3], 'hex'))) return
    const lid = Buffer.from(match[1], 'base64url').toString()
    if (/^\d+@lid$/.test(lid)) return lid
  }
  return {
    identify,
    profile: lid => profiles.findOne({ _id: lid }),
    buy: (lid, id, price) => profiles.updateOne(
      { _id: lid, coin: { $gte: price }, shopOwned: { $ne: id } },
      { $inc: { coin: -price }, $addToSet: { shopOwned: id } }
    ),
    equip: (lid, id, kind) => profiles.updateOne(
      { _id: lid, shopOwned: id }, { $set: { ['shopEquipped.' + kind]: id } }
    ),
    async open(socket, message, active) {
      const chat = message.key.remoteJid
      const group = chat.endsWith('@g.us')
      const reply = text => active() && socket.sendMessage(chat, { text }, { quoted: message })
      const base = URL.canParse(getPublicUrl()) ? new URL(getPublicUrl()) : null
      if (base?.protocol !== 'https:') return reply('Alamat web Shop belum diatur oleh admin SeaBot.')
      const url = new URL('/shop', base)
      if (!group) {
        const lid = await profileIdentity(message.key, socket.signalRepository?.lidMapping, aliases)
        if (!lid || !/^\d+@lid$/.test(lid)) return reply('Identitas akun belum tersedia. Coba .profile di chat pribadi.')
        const value = Buffer.from(lid).toString('base64url') + '.' + (Date.now() + 600000)
        url.searchParams.set('access', value + '.' + sign(value).toString('hex'))
      }
      if (!active()) return
      const text = '*SeaBot Shop*\n' + (group
        ? 'Lihat katalog gelar dan tema stiker. Untuk beli, ketik .shop di chat pribadi SeaBot.'
        : 'Buka toko untuk memakai coin. Link pribadi ini berlaku 10 menit.')
      try {
        await socket.sendMessage(chat, { text, footer: 'SeaBot Shop', nativeFlow: [
          { text: 'Buka Shop', url: url.href, useWebview: true }
        ] }, { quoted: message })
      } catch {
        await reply(text + '\n' + url.href)
      }
    }
  }
}
