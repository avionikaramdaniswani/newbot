import { downloadContentFromMessage, jidNormalizedUser } from '@itsliaaa/baileys'

export function getViewOnceMedia(content) {
  let viewOnce = false
  for (let depth = 0; content && depth < 8; depth++) {
    const wrapped = content.viewOnceMessage ?? content.viewOnceMessageV2 ?? content.viewOnceMessageV2Extension
    if (wrapped) {
      viewOnce = true
      content = wrapped.message
      continue
    }
    const type = ['image', 'video', 'audio'].find(kind => {
      const item = content[kind + 'Message']
      return item && (viewOnce || item.viewOnce === true)
    })
    if (type) return { type, original: content[type + 'Message'] }
    content = content.ephemeralMessage?.message ?? content.deviceSentMessage?.message
  }
}

export async function handleRvo({ socket, message, groups, active, log, allowToggle = true }) {
  const jid = message.key?.remoteJid
  if (!jid?.endsWith('@g.us') || message.key.fromMe || !active()) return
  const content = message.message
  const command = (content?.conversation ?? content?.extendedTextMessage?.text)?.trim().toLowerCase()
  if (allowToggle && command === '.group') {
    const [metadata, settings] = await Promise.all([
      socket.groupMetadata(jid).catch(() => null),
      groups.findOne({ _id: jid })
    ])
    const count = metadata?.size ?? metadata?.participants?.length
    const text = [
      '*Status Grup*',
      '────────────────',
      '│ *ID*  ·  ' + jid,
      '│ *Anggota*  ·  ' + (count ?? 'Belum tersedia'),
      '│ *RVO*  ·  ' + (settings?.rvo ? 'Aktif' : 'Nonaktif'),
      '│ *Anti-delete*  ·  ' + (settings?.antiDelete ? 'Aktif' : 'Nonaktif')
    ].join('\n')
    if (active()) await socket.sendMessage(jid, { text }, { quoted: message })
    return
  }
  if (allowToggle && command === '.rvo') {
    const reply = text => active() && socket.sendMessage(jid, { text }, { quoted: message })
    const metadata = await socket.groupMetadata(jid).catch(() => null)
    if (!metadata?.participants) {
      await reply('Daftar admin grup belum bisa diperiksa. Coba lagi sebentar.')
      return
    }
    const sender = new Set([message.key.participant, message.key.participantAlt].filter(Boolean).map(jidNormalizedUser))
    const isAdmin = metadata.participants.some(member =>
      ['admin', 'superadmin'].includes(member.admin) &&
      [member.id, member.lid, member.phoneNumber].filter(Boolean).some(id => sender.has(jidNormalizedUser(id)))
    )
    if (!isAdmin) {
      await reply('Hanya admin grup yang bisa mengubah status RVO.')
      return
    }
    if (!active()) return
    const group = await groups.findOneAndUpdate({ _id: jid }, [{
      $set: { rvo: { $not: [{ $ifNull: ['$rvo', false] }] } }
    }], { upsert: true, returnDocument: 'after' })
    const text = group.rvo
      ? '*RVO aktif*\nMedia sekali lihat yang dikirim mulai sekarang akan dikirim ulang ke grup ini.'
      : '*RVO nonaktif*'
    await reply(text)
    return
  }
  const media = getViewOnceMedia(content)
  if (media || Object.keys(content ?? {}).some(key => /image|video|audio|ephemeral|viewonce/i.test(key))) {
    log?.info({ fields: Object.keys(content), detected: media?.type ?? null }, 'Deteksi RVO')
  }
  if (!media || !(await groups.findOne({ _id: jid, rvo: true }))) return
  const { type, original } = media
  let stream
  try {
    stream = await downloadContentFromMessage(original, type)
  } catch {
    if (active()) await socket.sendMessage(jid, { text: 'RVO mendeteksi media sekali lihat, tetapi media gagal diunduh.' }, { quoted: message })
    return
  }
  if (!active()) {
    stream.destroy()
    return
  }
  const outgoing = { [type]: { stream } }
  if (original.mimetype) outgoing.mimetype = original.mimetype
  if (type === 'audio') outgoing.ptt = Boolean(original.ptt)
  else if (original.caption) outgoing.caption = original.caption
  try {
    await socket.sendMessage(jid, outgoing, { quoted: message })
  } catch {
    if (active()) await socket.sendMessage(jid, { text: 'RVO mendeteksi media sekali lihat, tetapi gagal mengirim ulang.' }, { quoted: message })
  } finally {
    stream.destroy()
  }
}
