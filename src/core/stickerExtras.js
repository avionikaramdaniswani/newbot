import sharp from 'sharp'
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, rmdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import { openSync } from 'fontkit'
import { createRequire } from 'node:module'
import { downloadContentFromMessage, generateWAMessageFromContent, normalizeMessageContent } from '@itsliaaa/baileys'
import { addStickerMetadata } from './sticker.js'

const svg = content => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${content}</svg>`)
const require = createRequire(import.meta.url)
const bratFont = openSync(require.resolve('@fontsource/arimo/files/arimo-latin-400-normal.woff2'))
const memeFont = openSync(require.resolve('@fontsource/inter/files/inter-latin-700-normal.woff2'))

function lines(text, width) {
  return text.trim().split(/\r?\n/).flatMap(line =>
    line.match(new RegExp(`.{1,${width}}(?:\\s|$)|.{1,${width}}`, 'gu')) ?? [''])
}

export async function renderBrat(text) {
  const rows = lines(text.toLowerCase(), 15)
  if (rows.length > 8) throw new Error('Teks terlalu panjang')
  const layouts = rows.map(line => bratFont.layout(line))
  const units = bratFont.unitsPerEm
  const longest = Math.max(...rows.map(line => Array.from(line).length))
  const size = Math.min(132, Math.floor(430 / (Math.max(1, longest) * 0.65)), Math.floor(430 / (1.08 * rows.length)))
  const scale = size / units
  const paths = layouts.map(({ glyphs, positions }, row) => {
    let x = 8
    const baseline = size + row * size * 1.08
    return glyphs.map((glyph, index) => {
      const { xOffset, yOffset, xAdvance } = positions[index]
      const path = `<path d="${glyph.path.toSVG()}" transform="translate(${x + xOffset * scale} ${baseline - yOffset * scale}) scale(${scale} ${-scale})"/>`
      x += xAdvance * scale
      return path
    }).join('')
  }).join('')
  const ink = await sharp(svg(paths)).trim({ background: '#00000000', threshold: 2 }).png().toBuffer()
  const verticalMargin = rows.length === 1 ? 126 : 24
  return sharp(ink)
    .resize(492, 512 - 2 * verticalMargin, { fit: 'fill' })
    .extend({ top: verticalMargin, bottom: verticalMargin, left: 10, right: 10, background: '#fff' })
    .flatten({ background: '#fff' }).blur(0.55).webp().toBuffer()
}

export async function renderBratVideo(text) {
  const words = text.trim().split(/\s+/)
  const folder = await mkdtemp(join(tmpdir(), 'seabot-brat-'))
  const frames = words.map((_, i) => join(folder, 'frame-' + i + '.png'))
  const output = join(folder, 'brat.webp')
  try {
    for (const [i, path] of frames.entries()) {
      await writeFile(path, await sharp(await renderBrat(words.slice(0, i + 1).join(' '))).png().toBuffer())
    }
    await promisify(execFile)(ffmpeg.path, [
      '-nostdin', '-framerate', '3', '-start_number', '0', '-i', join(folder, 'frame-%d.png'),
      '-vf', 'tpad=stop_mode=clone:stop_duration=1', '-c:v', 'libwebp', '-quality', '70', '-loop', '0', output
    ], { timeout: 30000, windowsHide: true })
    return readFile(output)
  } finally {
    await Promise.all([...frames, output].map(path => rm(path, { force: true })))
    await rmdir(folder)
  }
}

export async function renderMeme(photo, top, bottom) {
  const label = (text, atBottom) => {
    if (!text) return ''
    const rows = lines(text.toUpperCase(), 23)
    if (rows.length > 4) throw new Error('Teks terlalu panjang')
    const layouts = rows.map(line => memeFont.layout(line))
    const widest = Math.max(1, ...layouts.map(row => row.advanceWidth))
    const scale = Math.min(40 / memeFont.unitsPerEm, 464 / widest)
    const step = Math.ceil(scale * memeFont.unitsPerEm * 1.18)
    return layouts.map(({ glyphs, positions, advanceWidth }, i) => {
      let x = (512 - advanceWidth * scale) / 2
      const y = (atBottom ? 483 - (rows.length - 1) * step : 52) + i * step
      return glyphs.map((glyph, index) => {
        const { xOffset, yOffset, xAdvance } = positions[index]
        const path = `<path d="${glyph.path.toSVG()}" transform="translate(${x + xOffset * scale} ${y - yOffset * scale}) scale(${scale} ${-scale})" fill="white" stroke="black" stroke-width="5" vector-effect="non-scaling-stroke" stroke-linejoin="round" paint-order="stroke"/>`
        x += xAdvance * scale
        return path
      }).join('')
    }).join('')
  }
  const background = await sharp(photo, { limitInputPixels: 32_000_000 }).rotate()
    .resize(512, 512, { fit: 'cover' }).png().toBuffer()
  return sharp(background).composite([{ input: svg(label(top, false) + label(bottom, true)) }]).webp().toBuffer()
}

async function download(item, type, maxBytes) {
  const stream = await downloadContentFromMessage(item, type)
  const chunks = []
  let size = 0
  for await (const chunk of stream) {
    size += chunk.length
    if (size > maxBytes) throw new Error('Media terlalu besar')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

export async function handleStickerExtra({ socket, message, active, command }) {
  const [, name, input = ''] = command
  const jid = message.key.remoteJid
  const body = message.message
  const quoted = body.extendedTextMessage?.contextInfo?.quotedMessage
  const reply = content => active() && socket.sendMessage(jid, content, { quoted: message })
  const [first, second = ''] = input.split(/\s*\|\s*/, 2).map(part => part.trim())
  try {
    if (name.toLowerCase() === 'bratvid') {
      if (!input.trim() || input.length > 110 || input.trim().split(/\s+/).length > 12) {
        return reply({ text: 'Pakai .bratvid <teks>, maksimal 110 karakter dan 12 kata.' })
      }
      const sticker = addStickerMetadata(await renderBratVideo(input))
      return await reply({ sticker, isAnimated: true })
    }
    if (name.toLowerCase() === 'brat') {
      if (!input.trim() || input.length > 110) return reply({ text: 'Pakai .brat <teks>, maksimal 110 karakter.' })
      return await reply({ sticker: addStickerMetadata(await renderBrat(input)) })
    }
    if (name.toLowerCase() === 'meme') {
      const photo = body.imageMessage ?? quoted?.imageMessage
      if (!photo || photo.viewOnce || !(first || second) || first.length > 80 || second.length > 80) {
        return reply({ text: 'Kirim atau balas foto biasa dengan .meme teks atas | teks bawah. Maksimal 80 karakter per bagian.' })
      }
      const image = await download(photo, 'image', 10 * 1024 * 1024)
      return await reply({ sticker: addStickerMetadata(await renderMeme(image, first, second)) })
    }
    const source = normalizeMessageContent(quoted)?.stickerMessage
    if (!source || !first || !second || first.length > 64 || second.length > 64) {
      return reply({ text: 'Balas stiker dengan .wm nama paket | pembuat. Maksimal 64 karakter per bagian.' })
    }
    if (source.isLottie) return reply({ text: '.wm mendukung stiker WebP statis atau animasi.' })
    const original = await download(source, 'sticker', 2 * 1024 * 1024)
    const { format, width, height, pageHeight } = await sharp(original).metadata()
    if (format !== 'webp') return reply({ text: '.wm mendukung stiker WebP.' })
    const sticker = addStickerMetadata(original, { pack: first, publisher: second, width, height: pageHeight ?? height })
    if (!source.audioMessage) return await reply({ sticker, isAnimated: Boolean(source.isAnimated) })
    if (!active()) return
    const { prepareWAMessageMedia } = await import('@itsliaaa/baileys')
    const media = await prepareWAMessageMedia({ sticker }, { upload: socket.waUploadToServer })
    const outgoing = generateWAMessageFromContent(jid, {
      audioStickerMessage: { message: { stickerMessage: {
        ...media.stickerMessage, isAnimated: Boolean(source.isAnimated), premium: 0, audioMessage: source.audioMessage
      } } }
    }, { userJid: socket.user.id })
    if (active()) await socket.relayMessage(jid, outgoing.message, { messageId: outgoing.key.id })
  } catch {
    await reply({ text: 'Stiker gagal dibuat. Coba teks lebih pendek atau kirim ulang medianya.' })
  }
}
