import { normalizeMessageContent } from '@itsliaaa/baileys'

export function messageEntry({ key, message, pushName }) {
  const chat = key?.remoteJid
  if (key?.fromMe || !key?.id || !chat || chat.endsWith('@broadcast')) return
  const content = normalizeMessageContent(message)
  if (!content || content.protocolMessage || content.reactionMessage) return
  const text = content.conversation ?? content.extendedTextMessage?.text
  const media = [
    ['imageMessage', 'Foto'], ['videoMessage', 'Video'], ['audioMessage', 'Audio'],
    ['documentMessage', 'Dokumen'], ['stickerMessage', 'Stiker'], ['contactMessage', 'Kontak'],
    ['locationMessage', 'Lokasi']
  ].find(([field]) => content[field])
  const preview = text?.trim() || (media && (content[media[0]].caption?.trim() || '[' + media[1] + ']'))
  if (!preview) return
  const sender = key.participantAlt || key.participant || key.remoteJidAlt || chat
  return {
    id: JSON.stringify([chat, key.id]),
    name: pushName?.slice(0, 100),
    sender: sender.replace(/@s\.whatsapp\.net$/, ''),
    group: chat.endsWith('@g.us') ? chat : undefined,
    preview: preview.slice(0, 300)
  }
}
