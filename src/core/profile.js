import { jidNormalizedUser } from '@itsliaaa/baileys'
import { shopItems } from './shop.js'

export async function profileIdentity(key, mapping, aliases) {
  const group = key.remoteJid.endsWith('@g.us')
  const candidates = (group
    ? [key.participant, key.participantAlt]
    : [key.remoteJid, key.remoteJidAlt]).filter(Boolean).map(jidNormalizedUser)
  const phone = candidates.find(jid => jid.endsWith('@s.whatsapp.net'))
  let lid = candidates.find(jid => jid.endsWith('@lid'))
  if (phone && !lid) {
    lid = (await aliases.findOne({ _id: phone }))?.lid
      || await mapping?.getLIDForPN(phone)
  }
  if (!lid?.endsWith('@lid')) return
  lid = jidNormalizedUser(lid)
  if (phone) await aliases.updateOne({ _id: phone }, { $set: { lid } }, { upsert: true })
  return lid
}

export async function replyWithProfile({ socket, message, profiles, aliases, active }) {
  const mapping = socket.signalRepository?.lidMapping
  const lid = await profileIdentity(message.key, mapping, aliases)
  let text = 'Identitas WhatsApp belum terpetakan. Coba lagi setelah menggunakan .profile di chat lainnya.'
  let mentions = []
  if (lid) {
    const name = message.pushName?.trim().replace(/[\r\n*_`~]/g, '').slice(0, 80)
    const profile = await profiles.findOneAndUpdate({ _id: lid }, [{
      $set: {
        createdAt: { $ifNull: ['$createdAt', '$$NOW'] },
        name: name ? { $literal: name } : { $ifNull: ['$name', 'Pengguna WhatsApp'] },
        coin: { $ifNull: ['$coin', 0] },
        saldo: { $ifNull: ['$saldo', 0] }
      }
    }], { upsert: true, returnDocument: 'after' })
    const jid = (await aliases.findOne({ lid }))?._id || await mapping?.getPNForLID(lid)
    const phone = jid?.match(/^(\d+)@s\.whatsapp\.net$/)?.[1]
    const group = message.key.remoteJid.endsWith('@g.us')
    const mention = jidNormalizedUser((group ? message.key.participant : message.key.remoteJid) || lid)
    mentions = [mention]
    const joined = new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'long', timeZone: 'Asia/Jakarta'
    }).format(profile.createdAt)
    text = [
      '*Profil SeaBot*',
      '────────────────',
      '',
      '│ *Username*  ·  ' + profile.name,
      ...(shopItems[profile.shopEquipped?.title]?.kind === 'title'
        ? ['│ *Gelar*  ·  ' + shopItems[profile.shopEquipped.title].name] : []),
      '│ *Nomor*  ·  ' + (phone ? '+' + phone : 'Belum tersedia'),
      '│ *Tag*  ·  @' + mention.split('@')[0],
      '│ *Bergabung*  ·  ' + joined,
      '',
      '────────────────',
      '*Saldo*  ·  Rp' + new Intl.NumberFormat('id-ID').format(profile.saldo ?? 0),
      '*Coin*   ·  ' + new Intl.NumberFormat('id-ID').format(profile.coin ?? 0) + ' coin'
    ].join('\n')
  }
  if (active()) await socket.sendMessage(message.key.remoteJid, { text, mentions }, { quoted: message })
}
