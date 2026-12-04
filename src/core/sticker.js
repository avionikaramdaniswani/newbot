import { downloadContentFromMessage, generateWAMessageFromContent, prepareWAMessageMedia } from '@itsliaaa/baileys'
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, rmdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import sharp from 'sharp'

const run = promisify(execFile)

export async function convertStickerVideo(buffer) {
  const folder = await mkdtemp(join(tmpdir(), 'seabot-sticker-'))
  const input = join(folder, 'input')
  const image = join(folder, 'sticker.webp')
  const sound = join(folder, 'sound.ogg')
  try {
    await writeFile(input, buffer)
    const convert = (...args) => run(ffmpeg.path, ['-nostdin', '-i', input, '-t', '6', ...args], { timeout: 30000, windowsHide: true })
    await convert('-an', '-vf', 'fps=12,scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,setsar=1', '-c:v', 'libwebp', '-q:v', '45', '-loop', '0', image)
    let audio
    try {
      await convert('-vn', '-map', '0:a:0', '-ac', '1', '-c:a', 'libopus', '-b:a', '48k', sound)
      audio = await readFile(sound)
    } catch (error) {
      if (!String(error.stderr).includes('matches no streams')) throw error
    }
    return { sticker: addStickerMetadata(await readFile(image)), audio }
  } finally {
    await Promise.all([input, image, sound].map(file => rm(file, { force: true })))
    await rmdir(folder)
  }
}

export function addStickerMetadata(webp, { pack = 'Mution', publisher = 'mution.tech', width = 512, height = 512 } = {}) {
  const json = Buffer.from(JSON.stringify({
    'sticker-pack-id': 'mution.tech',
    'sticker-pack-name': pack,
    'sticker-pack-publisher': publisher
  }))
  // WhatsApp stores the pack JSON in a private TIFF tag inside the WebP EXIF chunk.
  const tiff = Buffer.from('49492a00080000000100415707000000000016000000', 'hex')
  tiff.writeUInt32LE(json.length, 14)
  const chunk = Buffer.alloc(8 + tiff.length + json.length + (json.length % 2))
  chunk.write('EXIF')
  chunk.writeUInt32LE(tiff.length + json.length, 4)
  tiff.copy(chunk, 8)
  json.copy(chunk, 8 + tiff.length)

  const header = Buffer.from(webp.subarray(0, 12))
  const parts = []
  for (let offset = 12; offset + 8 <= webp.length;) {
    const size = webp.readUInt32LE(offset + 4)
    const end = offset + 8 + size + size % 2
    if (end > webp.length) throw new Error('WebP tidak lengkap')
    if (webp.toString('ascii', offset, offset + 4) !== 'EXIF') parts.push(webp.subarray(offset, end))
    offset = end
  }
  let image = Buffer.concat(parts)
  if (image.toString('ascii', 0, 4) !== 'VP8X') {
    const extended = Buffer.alloc(18)
    extended.write('VP8X')
    extended.writeUInt32LE(10, 4)
    extended.writeUIntLE(width - 1, 12, 3)
    extended.writeUIntLE(height - 1, 15, 3)
    image = Buffer.concat([extended, image])
  }
  image[8] |= 0x08
  header.writeUInt32LE(4 + image.length + chunk.length, 4)
  return Buffer.concat([header, image, chunk])
}

export async function handleSticker({ socket, message, active }) {
  const body = message.message
  const source = body.imageMessage || body.videoMessage ? body : body.extendedTextMessage?.contextInfo?.quotedMessage
  const video = source?.videoMessage
  const media = video ?? source?.imageMessage
  const reply = text => active() && socket.sendMessage(message.key.remoteJid, { text }, { quoted: message })
  if (!media || media.viewOnce) return reply('Kirim atau balas foto atau video biasa dengan .s atau .sticker.')
  let stream
  try {
    stream = await downloadContentFromMessage(media, video ? 'video' : 'image')
    let size = 0
    const chunks = []
    for await (const chunk of stream) {
      size += chunk.length
      if (size > 10 * 1024 * 1024) return await reply('Ukuran media maksimal 10 MB.')
      chunks.push(chunk)
    }
    if (video) {
      const { sticker, audio } = await convertStickerVideo(Buffer.concat(chunks))
      if (!active()) return
      const jid = message.key.remoteJid
      if (!audio) {
        await socket.sendMessage(jid, { sticker, isAnimated: true }, { quoted: message })
        return
      }
      const upload = socket.waUploadToServer
      const [image, sound] = await Promise.all([
        prepareWAMessageMedia({ sticker }, { upload }),
        prepareWAMessageMedia({ audio, mimetype: 'audio/ogg; codecs=opus', ptt: false }, { upload })
      ])
      const outgoing = generateWAMessageFromContent(jid, {
        audioStickerMessage: { message: {
          stickerMessage: { ...image.stickerMessage, isAnimated: true, premium: 0, audioMessage: sound.audioMessage }
        } }
      }, { userJid: socket.user.id })
      if (active()) await socket.relayMessage(jid, outgoing.message, { messageId: outgoing.key.id })
      return
    }
    const sticker = await sharp(Buffer.concat(chunks), { limitInputPixels: 32_000_000 })
      .rotate()
      .resize(512, 512, { fit: 'contain', background: '#00000000' })
      .webp({ quality: 75 })
      .toBuffer()
    if (active()) await socket.sendMessage(message.key.remoteJid, { sticker: addStickerMetadata(sticker) }, { quoted: message })
  } catch {
    await reply('Media gagal dijadikan stiker. Coba kirim ulang foto atau video pendek.')
  } finally {
    stream?.destroy()
  }
}
