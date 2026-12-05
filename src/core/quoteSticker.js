import sharp from 'sharp'
import { openSync } from 'fontkit'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { jidNormalizedUser } from '@itsliaaa/baileys'
import { addStickerMetadata } from './sticker.js'
import { shopItems } from './shop.js'
import { profileIdentity } from './profile.js'

const xml = value => value.replace(/[&<>]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[char])
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')

const names = new Map()
const authors = new Map()
const require = createRequire(import.meta.url)
const regular = openSync(require.resolve('@fontsource/inter/files/inter-latin-400-normal.woff2'))
const bold = openSync(require.resolve('@fontsource/inter/files/inter-latin-700-normal.woff2'))
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
const graphemes = text => [...segmenter.segment(text)].map(item => item.segment)
const emojiFolder = join(dirname(require.resolve('emoji-datasource-twitter/package.json')), 'img', 'twitter', '64')
const emojiPattern = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u
const emojiImages = new Map()

function emojiImage(char) {
  if (emojiImages.has(char)) return emojiImages.get(char)
  const code = value => Array.from(value, point => point.codePointAt(0).toString(16)).join('-')
  let data
  for (const filename of new Set([code(char), code(char.replaceAll('\uFE0F', ''))])) {
    try {
      data = readFileSync(join(emojiFolder, filename + '.png')).toString('base64')
      break
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }
  emojiImages.set(char, data)
  if (emojiImages.size > 512) emojiImages.delete(emojiImages.keys().next().value)
  return data
}

function lettering(font, text, x, y, size, fill) {
  const runs = []
  for (const char of graphemes(text)) {
    const fallback = emojiPattern.test(char) ||
      Array.from(char).some(point => !font.hasGlyphForCodePoint(point.codePointAt(0)))
    if (!fallback && runs.at(-1)?.fallback === false) runs.at(-1).text += char
    else runs.push({ text: char, fallback })
  }
  return runs.map(run => {
    if (run.fallback) {
      const image = emojiPattern.test(run.text) && emojiImage(run.text)
      const glyph = image
        ? `<image x="${x}" y="${y - size * 0.83}" width="${size}" height="${size}" href="data:image/png;base64,${image}"/>`
        : `<text x="${x}" y="${y}" fill="${fill}" font-family="sans-serif" font-size="${size}">${xml(run.text)}</text>`
      x += size
      return glyph
    }
    return drawRun(run.text)
  }).join('')

  function drawRun(text) {
  const { glyphs, positions } = font.layout(text)
  const scale = size / font.unitsPerEm
  return glyphs.map((glyph, index) => {
    const { xOffset, yOffset, xAdvance } = positions[index]
    const path = `<path fill="${fill}" transform="translate(${x + xOffset * scale} ${y - yOffset * scale}) scale(${scale} ${-scale})" d="${glyph.path.toSVG()}"/>`
    x += xAdvance * scale
    return path
  }).join('')
  }
}

export function rememberQuoteAuthor({ key, pushName }, quoteAuthors) {
  const id = key?.id
  const chat = key?.remoteJid
  const cleanName = pushName?.trim()
  if (!id || !chat || !cleanName) return
  names.set(JSON.stringify([chat, id]), cleanName)
  if (names.size > 2000) names.delete(names.keys().next().value)
  const addresses = chat.endsWith('@g.us') ? [key.participant, key.participantAlt]
    : key.fromMe ? [] : [chat, key.remoteJidAlt]
  const toSave = []
  for (const address of addresses.filter(Boolean)) {
    const jid = jidNormalizedUser(address)
    if (authors.get(jid) !== cleanName) toSave.push(jid)
    authors.set(jid, cleanName)
  }
  while (authors.size > 2000) authors.delete(authors.keys().next().value)
  if (quoteAuthors && toSave.length) {
    const now = Date.now()
    quoteAuthors.bulkWrite(
      toSave.map(jid => ({
        updateOne: {
          filter: { _id: jid },
          update: { $set: { name: cleanName, updatedAt: now } },
          upsert: true
        }
      })),
      { ordered: false }
    ).catch(() => {})
  }
}

export function rememberQuoteContacts(contacts, quoteAuthors) {
  if (!Array.isArray(contacts) || !contacts.length) return
  const ops = []
  const now = Date.now()
  for (const contact of contacts) {
    const cleanName = (contact.notify || contact.name || contact.verifiedName || '').trim()
    if (!cleanName) continue
    for (const raw of [contact.id, contact.lid, contact.phoneNumber].filter(Boolean)) {
      const jid = jidNormalizedUser(raw)
      if (authors.get(jid) !== cleanName) {
        ops.push({
          updateOne: {
            filter: { _id: jid },
            update: { $set: { name: cleanName, updatedAt: now } },
            upsert: true
          }
        })
      }
      authors.set(jid, cleanName)
    }
  }
  while (authors.size > 2000) authors.delete(authors.keys().next().value)
  if (quoteAuthors && ops.length) {
    quoteAuthors.bulkWrite(ops, { ordered: false }).catch(() => {})
  }
}

export async function renderQuote(text, author, avatar, theme) {
  const maxChars = 28
  const lines = text.split(/\r?\n/).flatMap(line => {
    const chars = graphemes(line)
    const rows = []
    while (chars.length > maxChars) {
      const end = chars.slice(0, maxChars).findLastIndex(char => /\s/u.test(char))
      rows.push(chars.splice(0, end > 0 ? end + 1 : maxChars).join('').trimEnd())
    }
    rows.push(chars.join(''))
    return rows
  })
  const shown = lines.slice(0, 10)
  if (lines.length > 10) shown[9] = shown[9].trimEnd() + '…'
  const label = graphemes(author).slice(0, 23).join('')
  const left = avatar ? 76 : 4
  const maxBubbleWidth = 512 - left - 6
  const width = Math.min(maxBubbleWidth, Math.max(126, 48 + 26 * Math.max(...shown.map(line => graphemes(line).reduce(
    (width, char) => width + (emojiPattern.test(char) ? 1 : 0.62), 0))),
    48 + 16 * graphemes(label).length))
  const lineStep = 35
  const height = 62 + shown.length * lineStep
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${left + width + 4}" height="${height + 8}">
    <rect x="${left}" y="4" width="${width}" height="${height}" rx="25" fill="${theme?.bubble ?? '#fffdf9'}"/>
    ${avatar ? `<defs><clipPath id="avatar"><circle cx="33" cy="33" r="29"/></clipPath></defs>
      <image x="4" y="4" width="58" height="58" clip-path="url(#avatar)" href="data:image/png;base64,${avatar.toString('base64')}"/>` : ''}
    ${lettering(bold, label, left + 24, 40, 24, theme?.accent ?? '#b84a14')}
    ${shown.map((line, i) => lettering(regular, line, left + 24, 75 + i * lineStep, 26, theme?.ink ?? '#252220')).join('')}
  </svg>`
  const sticker = await sharp(Buffer.from(svg))
    .resize(512, 512, { fit: 'contain', background: '#00000000' })
    .webp({ quality: 85 }).toBuffer()
  return addStickerMetadata(sticker)
}

export async function handleQuoteSticker({ socket, message, profiles, aliases, quoteAuthors, active }) {
  const context = message.message?.extendedTextMessage?.contextInfo
  const quoted = context?.quotedMessage
  const command = message.message?.conversation ?? message.message?.extendedTextMessage?.text ?? ''
  const trimmedCmd = command.trim()
  const customName = quoted ? trimmedCmd.match(/^\.qc\s+-n\s+([\s\S]+)$/i)?.[1]?.trim() : undefined
  const ownText = customName ? undefined : trimmedCmd.match(/^\.qc\s+([\s\S]+)$/i)?.[1]?.trim()
  const text = ownText || (quoted?.conversation ?? quoted?.extendedTextMessage?.text)?.trim()
  const jid = message.key.remoteJid
  if (!text) {
    if (active()) await socket.sendMessage(jid, { text: 'Ketik .qc teks kamu atau balas pesan teks dengan .qc (atau .qc -n Nama).' }, { quoted: message })
    return
  }
  const isGroup = jid.endsWith('@g.us')
  const participant = jidNormalizedUser(ownText ? (isGroup ? message.key.participant : jid)
    : context.participant || (isGroup ? undefined : jid))
  const mapping = socket.signalRepository?.lidMapping
  const alternate = participant?.endsWith('@lid')
    ? await mapping?.getPNForLID(participant).catch(() => undefined)
    : participant?.endsWith('@s.whatsapp.net')
      ? await mapping?.getLIDForPN(participant).catch(() => undefined) : undefined
  const idSet = new Set([participant, jidNormalizedUser(alternate)].filter(Boolean))

  let groupMember
  if (isGroup && idSet.size) {
    const metadata = await socket.groupMetadata(jid).catch(() => null)
    groupMember = metadata?.participants?.find(member =>
      [member.id, member.lid, member.phoneNumber].filter(Boolean).some(id => idSet.has(jidNormalizedUser(id)))
    )
    if (groupMember) {
      for (const id of [groupMember.id, groupMember.lid, groupMember.phoneNumber].filter(Boolean)) {
        idSet.add(jidNormalizedUser(id))
      }
    }
  }

  if (aliases && idSet.size) {
    const idList = [...idSet]
    const alias = await aliases.findOne({ $or: [{ _id: { $in: idList } }, { lid: { $in: idList } }] }).catch(() => null)
    if (alias?._id) idSet.add(jidNormalizedUser(alias._id))
    if (alias?.lid) idSet.add(jidNormalizedUser(alias.lid))
  }

  const ids = [...idSet]
  let author = customName
    || (ownText ? message.pushName?.trim() : names.get(JSON.stringify([jid, context.stanzaId])))
    || ids.map(id => authors.get(id)).find(Boolean)
  if (!author && quoteAuthors && ids.length) {
    const cached = await quoteAuthors.findOne({ _id: { $in: ids } }).catch(() => null)
    author = cached?.name?.trim()
  }
  if (!author && profiles && ids.length) {
    const profile = await profiles.findOne({ _id: { $in: ids } }).catch(() => null)
    author = profile?.name?.trim()
  }
  if (!author && ids.includes(jidNormalizedUser(socket.user?.id))) {
    author = socket.user?.name
  }
  if (!author) {
    author = 'Pengirim'
  }
  let avatar
  for (const id of ids) {
    if (!active()) return
    try {
      const url = await socket.profilePictureUrl(id, 'preview', 2500)
      if (url) {
        const response = await fetch(url, { signal: AbortSignal.timeout(3500) })
        if (response.ok) avatar = await sharp(Buffer.from(await response.arrayBuffer()), { limitInputPixels: 4_000_000 }).resize(72, 72).png().toBuffer()
      }
    } catch {
      // WhatsApp may hide the profile photo through privacy settings.
    }
    if (avatar) break
  }
  if (!avatar) {
    const initial = author.match(/[\p{L}\p{N}]/u)?.[0]?.toUpperCase() || '?'
    avatar = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72"><rect width="72" height="72" fill="#f4c6a5"/><text x="36" y="49" text-anchor="middle" font-family="sans-serif" font-size="36" fill="#71371d">${xml(initial)}</text></svg>`)).png().toBuffer()
  }
  const lid = await profileIdentity(message.key, socket.signalRepository?.lidMapping, aliases).catch(() => undefined)
  const buyer = lid ? await profiles?.findOne({ _id: lid }).catch(() => null) : null
  const theme = shopItems[buyer?.shopEquipped?.quote]
  const sticker = await renderQuote(text.slice(0, 1000), author, avatar, theme?.kind === 'quote' ? theme : undefined)
  if (active()) await socket.sendMessage(jid, { sticker }, { quoted: message })
}
