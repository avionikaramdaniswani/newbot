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

export async function handleRvo({ socket, message, groups, active, log, recentVo, allowToggle = true }) {
  const jid = message.key?.remoteJid
  if (!jid?.endsWith('@g.us') || message.key.fromMe || !active()) return
  const content = message.message?.ephemeralMessage?.message ?? message.message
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
      '│ *VO otomatis*  ·  ' + (settings?.rvo ? 'Aktif' : 'Nonaktif'),
      '│ *Anti-delete*  ·  ' + (settings?.antiDelete ? 'Aktif' : 'Nonaktif')
    ].join('\n')
    if (active()) await socket.sendMessage(jid, { text }, { quoted: message })
    return
  }
  if (allowToggle && command === '.vo') {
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
      await reply('Hanya admin grup yang bisa mengubah status VO otomatis.')
      return
    }
    if (!active()) return
    const group = await groups.findOneAndUpdate({ _id: jid }, [{
      $set: { rvo: { $not: [{ $ifNull: ['$rvo', false] }] } }
    }], { upsert: true, returnDocument: 'after' })
    const text = group.rvo
      ? '*VO otomatis aktif*\nMedia sekali lihat yang dikirim mulai sekarang akan dikirim ulang ke grup ini.'
      : '*VO otomatis nonaktif*'
    await reply(text)
    return
  }
  const manual = command === '.rvo'
  if (manual && !allowToggle) return
  const context = content?.extendedTextMessage?.contextInfo
  const senderIds = key => [key.participant, key.participantAlt].filter(Boolean).map(jidNormalizedUser)
  const reference = JSON.stringify([jid, manual ? context?.stanzaId : message.key.id])
  const cached = manual && recentVo?.get(reference)
  const ownMessage = cached && senderIds(message.key).some(id => cached.senders.includes(id))
  const source = ownMessage ? cached.message : null
  const media = getViewOnceMedia(manual ? source?.message ?? context?.quotedMessage : content)
  if (!manual && recentVo && message.key.id && media?.original.mediaKey?.length &&
      (media.original.directPath || media.original.url)) {
    const previous = recentVo.get(reference)
    if (previous) clearTimeout(previous.timer)
    if (recentVo.size >= 100) {
      const oldest = recentVo.keys().next().value
      clearTimeout(recentVo.get(oldest).timer)
      recentVo.delete(oldest)
    }
    const timer = setTimeout(() => recentVo.delete(reference), 120000)
    timer.unref()
    recentVo.set(reference, { message, senders: senderIds(message.key), timer })
  }
  if (manual && !media) {
    const text = context?.stanzaId
      ? 'Media sekali lihat tidak tersedia di balasan ini.'
      : 'Balas pesan sekali lihat dengan .rvo.'
    if (active()) await socket.sendMessage(jid, { text }, { quoted: message })
    return
  }
  if (!media || (!manual && !(await groups.findOne({ _id: jid, rvo: true })))) return
  if (!active()) return
  const quoted = source ?? (manual && context?.stanzaId ? {
    key: { remoteJid: jid, id: context.stanzaId, participant: context.participant },
    message: context.quotedMessage
  } : message)
  const { type, original } = media
  let stream
  try {
    stream = await downloadContentFromMessage(original, type)
  } catch (error) {
    const complete = Boolean(original.mediaKey?.length && (original.directPath || original.url))
    log?.warn({ type, manual, originalFound: Boolean(source), complete,
      status: error?.output?.statusCode ?? error?.response?.status ?? error?.statusCode
    }, 'Unduhan VO gagal')
    const text = complete ? 'Unduhan media gagal. Coba lagi sebentar.' :
      'Data unduhan tidak lengkap. Minta pengirim membalas kiriman sendiri dengan .rvo segera setelah mengirim.'
    if (active()) await socket.sendMessage(jid, { text }, { quoted: message })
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
    await socket.sendMessage(jid, outgoing, { quoted })
  } catch {
    if (active()) await socket.sendMessage(jid, { text: 'RVO mendeteksi media sekali lihat, tetapi gagal mengirim ulang.' }, { quoted: message })
  } finally {
    stream.destroy()
  }
}
