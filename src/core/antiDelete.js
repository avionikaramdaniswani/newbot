import { downloadContentFromMessage, jidNormalizedUser, proto } from '@itsliaaa/baileys'

const retention = 30 * 60 * 1000
const heading = '*Terdeteksi pesan dihapus*\n────────────────'
const mediaTypes = ['image', 'video', 'audio', 'sticker', 'document']

export function attachAntiDelete({ sock, groups, active, log, markSeen, download = downloadContentFromMessage }) {
  const cache = new Map()
  const pending = new Map()
  const messageId = key => JSON.stringify([key.remoteJid, key.id])
  const isGroup = key => key?.remoteJid?.endsWith('@g.us') && key.id && !key.fromMe

  function queue(jid, task) {
    const next = (pending.get(jid) ?? Promise.resolve()).then(async () => {
      if (active()) await task()
    }).catch(() => log.warn('Gagal memproses anti-delete'))
      .finally(() => { if (pending.get(jid) === next) pending.delete(jid) })
    pending.set(jid, next)
  }

  sock.ev.on('messages.upsert', ({ type, messages }) => {
    if (!active() || type !== 'notify') return
    for (const message of messages) {
      const { key, message: body } = message
      const text = body?.conversation ?? body?.extendedTextMessage?.text
      if (!isGroup(key) || !body || body.ephemeralMessage || body.viewOnceMessage ||
          body.viewOnceMessageV2 || body.viewOnceMessageV2Extension || body.extendedTextMessage?.contextInfo?.expiration) continue
      const type = mediaTypes.find(kind => body[kind + 'Message'])
      const media = type && body[type + 'Message']
      if (media?.viewOnce || media?.contextInfo?.expiration || (!media && !text?.trim())) continue
      const jid = key.remoteJid
      const id = messageId(key)
      queue(jid, async () => {
        if (!media && text.trim().toLowerCase() === '.antidelete') {
          if (!markSeen('antidelete:' + id)) return
          const metadata = await sock.groupMetadata(jid)
          const sender = [key.participant, key.participantAlt].filter(Boolean).map(jidNormalizedUser)
          const admin = metadata.participants.some(member =>
            ['admin', 'superadmin'].includes(member.admin) &&
            [member.id, member.lid, member.phoneNumber].filter(Boolean)
              .some(address => sender.includes(jidNormalizedUser(address))))
          if (!active()) return
          if (!admin) return sock.sendMessage(jid, { text: 'Hanya admin grup yang bisa mengubah anti-delete.' }, { quoted: message })
          const group = await groups.findOneAndUpdate({ _id: jid }, [{
            $set: { antiDelete: { $not: [{ $ifNull: ['$antiDelete', false] }] }, antiDeleteChangedAt: '$$NOW' }
          }], { upsert: true, returnDocument: 'after' })
          if (!group.antiDelete) {
            for (const [entryId, entry] of cache) if (entry.key.remoteJid === jid) cache.delete(entryId)
          }
          if (active()) await sock.sendMessage(jid, { text: group.antiDelete
            ? '*Anti-delete aktif.* Teks dan media biasa yang ditarik dalam 30 menit dapat dikirim ulang.'
            : '*Anti-delete nonaktif.*' }, { quoted: message })
          return
        }
        const settings = await groups.findOne({ _id: jid, antiDelete: true })
        if (!settings) return
        const now = Date.now()
        for (const [entryId, entry] of cache) if (entry.expires <= now) cache.delete(entryId)
        if (cache.has(id)) return
        cache.set(id, {
          key, text: text?.slice(0, 4096), type, media,
          expires: now + retention, revision: Number(settings.antiDeleteChangedAt ?? 0)
        })
        if (cache.size > 1000) cache.delete(cache.keys().next().value)
      })
    }
  })

  sock.ev.on('messages.update', updates => {
    if (!active()) return
    for (const { key, update } of updates) {
      if (update.messageStubType !== proto.WebMessageInfo.StubType.REVOKE || !key?.remoteJid?.endsWith('@g.us') || !key.id) continue
      queue(key.remoteJid, async () => {
        const id = messageId(key)
        const original = cache.get(id)
        cache.delete(id)
        if (!original || original.expires <= Date.now() || !active()) return
        const settings = await groups.findOne({ _id: key.remoteJid, antiDelete: true })
        if (!settings || Number(settings.antiDeleteChangedAt ?? 0) !== original.revision || !active()) return
        if (!original.media) {
          await sock.sendMessage(key.remoteJid, { text: heading + '\n' + original.text }, {
            quoted: { key: original.key, message: { conversation: original.text } }
          })
          return
        }
        const { type, media } = original
        const quoted = { key: original.key, message: { [type + 'Message']: media } }
        let stream
        try {
          stream = await download(media, type)
          const current = await groups.findOne({ _id: key.remoteJid, antiDelete: true })
          if (!active() || !current || Number(current.antiDeleteChangedAt ?? 0) !== original.revision) return
          const outgoing = { [type]: { stream } }
          if (media.mimetype) outgoing.mimetype = media.mimetype
          if (type === 'audio') outgoing.ptt = Boolean(media.ptt)
          if (type === 'sticker') outgoing.isAnimated = Boolean(media.isAnimated)
          if (type === 'document') outgoing.fileName = media.fileName
          if (type === 'audio' || type === 'sticker') {
            await sock.sendMessage(key.remoteJid, { text: heading }, { quoted })
          } else {
            outgoing.caption = media.caption ? heading + '\n' + media.caption : heading
          }
          if (active()) await sock.sendMessage(key.remoteJid, outgoing, { quoted })
        } catch {
          log.warn('Media anti-delete gagal dikirim ulang')
          const current = await groups.findOne({ _id: key.remoteJid, antiDelete: true })
          if (active() && current && Number(current.antiDeleteChangedAt ?? 0) === original.revision) {
            await sock.sendMessage(key.remoteJid, { text: heading + '\nMedia gagal dikirim ulang.' }, { quoted })
          }
        } finally {
          stream?.destroy()
        }
      })
    }
  })
}
