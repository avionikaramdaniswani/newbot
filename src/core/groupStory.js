import { downloadContentFromMessage, jidNormalizedUser, proto } from '@itsliaaa/baileys'

export async function handleGroupStory({ socket, message, active }) {
  const key = message.key
  const chat = key?.remoteJid
  if (!chat || key.fromMe || !active()) return
  const content = message.message
  const direct = content?.imageMessage ?? content?.videoMessage
  const command = (direct?.caption ?? content?.conversation ?? content?.extendedTextMessage?.text)?.trim()
  const match = command?.match(/^\.groupstory(?:\s+([\s\S]+))?$/i)
  if (!match) return
  const reply = text => active() && socket.sendMessage(chat, { text }, { quoted: message })
  const inGroup = chat.endsWith('@g.us')
  const args = match[1] ?? ''
  const target = args.match(/^(\d+(?:-\d+)?@g\.us)(?:\s+([\s\S]+))?$/)
  if (!inGroup && !target) {
    await reply('Balas foto atau video dengan .groupstory ID_GRUP caption. ID grup tersedia lewat .group.')
    return
  }
  const jid = target?.[1] ?? chat
  const caption = target ? (target[2] ?? '') : args
  const sender = new Set((inGroup ? [key.participant, key.participantAlt] : [chat, key.remoteJidAlt])
    .filter(Boolean).map(jidNormalizedUser))
  const metadata = await socket.groupMetadata(jid).catch(() => null)
  const admin = metadata?.participants?.some(member =>
    ['admin', 'superadmin'].includes(member.admin) &&
    [member.id, member.lid, member.phoneNumber].filter(Boolean).some(id => sender.has(jidNormalizedUser(id)))
  )
  if (!admin) {
    await reply('Hanya admin grup tujuan yang bisa mengunggah status grup. Pastikan bot juga ada di grup itu.')
    return
  }
  const quoted = content?.extendedTextMessage?.contextInfo?.quotedMessage
  const media = direct ? content : quoted
  const kind = media?.imageMessage ? 'image' : media?.videoMessage ? 'video' : null
  const item = kind && media[kind + 'Message']
  if (!item || item.viewOnce) {
    await reply('Lampirkan atau balas foto atau video biasa dengan .groupstory.')
    return
  }
  let stream
  try {
    stream = await downloadContentFromMessage(item, kind)
    if (!active()) return
    const { StatusSourceType, StatusAudienceMetadata } = proto.ContextInfo
    await socket.sendMessage(jid, {
      [kind]: { stream },
      caption,
      groupStatus: true,
      contextInfo: {
        statusSourceType: kind === 'image' ? StatusSourceType.IMAGE : StatusSourceType.VIDEO,
        statusAttributions: [{
          type: proto.StatusAttribution.Type.GROUP_STATUS,
          groupStatus: {
            authorJid: jidNormalizedUser(socket.user.lid || socket.user.id)
          }
        }],
        statusAudienceMetadata: { audienceType: StatusAudienceMetadata.AudienceType.CLOSE_FRIENDS }
      }
    })
  } catch {
    await reply('Status grup gagal diunggah. Coba kirim ulang medianya.')
    return
  } finally {
    stream?.destroy()
  }
  await reply('Status grup sudah dikirim. Cek apakah bisa dibuka di WhatsApp.')
}
