import Fastify from 'fastify'
import pino from 'pino'
import QRCode from 'qrcode'
import { connectionPage } from './web/connectionPage.js'
import { claimPage } from './web/claimPage.js'
import { messageEntry } from './core/messageEntry.js'
import { replyWithProfile } from './core/profile.js'
import { handleRvo } from './core/rvo.js'
import { handleGroupStory } from './core/groupStory.js'
import { createSpyfail } from './core/spyfail.js'
import { createSuit } from './core/suit.js'
import { showSpyStats } from './core/spyStats.js'
import { handleGroupCommand, parseGroupCommand } from './core/groupCommands.js'
import { handleSticker } from './core/sticker.js'
import { handleStickerExtra } from './core/stickerExtras.js'
import { handleQuoteSticker, rememberQuoteAuthor, rememberQuoteContacts } from './core/quoteSticker.js'
import { createFlashSale } from './core/flashSale.js'
import { createCoinMarket } from './core/coinMarket.js'
import { createTebakBom } from './core/tebakBom.js'
import { createHash, timingSafeEqual } from 'node:crypto'
import { MongoClient } from 'mongodb'
import { Browsers, DisconnectReason, makeWASocket } from '@itsliaaa/baileys'
import { openAuth } from './core/authState.js'

const { MONGODB_URI, ADMIN_TOKEN, PAIRING_PHONE } = process.env
if (!MONGODB_URI || !ADMIN_TOKEN || ADMIN_TOKEN.length < 4) {
  const missing = [
    !MONGODB_URI && 'MONGODB_URI kosong',
    !ADMIN_TOKEN ? 'ADMIN_TOKEN kosong' : ADMIN_TOKEN.length < 4 && 'ADMIN_TOKEN kurang dari 4 karakter'
  ].filter(Boolean).join(', ')
  throw new Error(`Konfigurasi belum lengkap: ${missing}.`)
}
if (PAIRING_PHONE && !/^[1-9]\d{7,14}$/.test(PAIRING_PHONE)) throw new Error('Periksa PAIRING_PHONE.')
const mongo = new MongoClient(MONGODB_URI)
const db = mongo.db(process.env.MONGODB_DB || 'bot_wa')
const spyResults = db.collection('spyfail_results')
const groups = db.collection('groups')
const session = db.collection('wa_session_android_test')
const profiles = db.collection('profiles')
const aliases = db.collection('profile_aliases')
const quoteAuthors = db.collection('quote_authors')
const flashSales = db.collection('flash_sales')
const flashSaleOrders = db.collection('flash_sale_orders')
const settings = db.collection('settings')
let ownerNumber = process.env.OWNER_NUMBER || ''
let publicUrl = process.env.PUBLIC_URL || ''
const flashSale = createFlashSale({
  flashSales,
  flashSaleOrders,
  profiles,
  aliases,
  getOwnerNumber: () => ownerNumber,
  getPublicUrl: () => publicUrl
})
const coinMarket = createCoinMarket({ settings, profiles, aliases })
const tebakBom = createTebakBom({ profiles, aliases })
let profileQueue = Promise.resolve()
let pendingProfiles = 0
const log = pino()
const app = Fastify()
let status = 'Memulai'
const events = []
const seen = new Set()
const dayFormat = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta' })
let messageDay = ''
let todayCount = 0
let qr, code, socket, timer
let attempts = 0
let stopping = false
let writes = Promise.resolve()

const digest = value => createHash('sha256').update(value).digest()
const isAuthorized = request => {
  const expected = 'Basic ' + Buffer.from('admin:' + ADMIN_TOKEN).toString('base64')
  return timingSafeEqual(digest(request.headers.authorization || ''), digest(expected))
}
app.addContentTypeParser('application/x-www-form-urlencoded', { parseAs: 'string' }, (_, body, done) => {
  done(null, Object.fromEntries(new URLSearchParams(body)))
})
app.get('/', async (request, reply) => {
  reply.header('Cache-Control', 'no-store')
  if (!isAuthorized(request)) {
    return reply.header('WWW-Authenticate', 'Basic realm="Admin bot"').code(401).send('Login admin diperlukan.')
  }
  const view = request.query.view
  const image = view === 'koneksi' && qr && !PAIRING_PHONE ? await QRCode.toDataURL(qr) : null
  const today = messageDay === dayFormat.format() ? todayCount : 0
  const flashSalesData = view === 'flashsale' ? {
    items: await flashSales.find({}).sort({ createdAt: -1 }).limit(50).toArray(),
    orders: await flashSaleOrders.find({}).sort({ createdAt: -1 }).limit(30).toArray(),
    fsSaved: request.query.fs,
    editCode: String(request.query.edit ?? '').trim().toLowerCase()
  } : undefined
  let groupsData
  if (view === 'grup') {
    const savedGroups = await groups.find({}).toArray()
    const savedMap = new Map(savedGroups.map(doc => [doc._id, doc]))
    const participating = socket && status === 'Terhubung'
      ? await socket.groupFetchAllParticipating().catch(() => ({}))
      : {}
    const liveList = Object.values(participating).map(g => ({
      id: g.id,
      subject: g.subject || 'Grup tanpa nama',
      size: g.size ?? g.participants?.length ?? 0,
      announce: Boolean(g.announce),
      rvo: Boolean(savedMap.get(g.id)?.rvo),
      live: true
    }))
    const liveIds = new Set(liveList.map(g => g.id))
    const offlineList = savedGroups
      .filter(doc => !liveIds.has(doc._id))
      .map(doc => ({
        id: doc._id,
        subject: doc.subject || doc._id,
        size: null,
        announce: null,
        rvo: Boolean(doc.rvo),
        live: false
      }))
    groupsData = {
      items: [...liveList, ...offlineList].sort((a, b) => a.subject.localeCompare(b.subject, 'id')),
      notice: request.query.grp
    }
  }
  let usersData
  if (view === 'pengguna') {
    const [userDocs, aliasDocs] = await Promise.all([
      profiles.find({}).sort({ createdAt: -1 }).limit(100).toArray(),
      aliases.find({}).toArray()
    ])
    const phoneByLid = new Map(aliasDocs.map(a => [a.lid, String(a._id || '').replace(/@s\.whatsapp\.net$/, '')]))
    usersData = {
      items: userDocs.map(u => ({
        lid: u._id,
        name: u.name || 'Pengguna WhatsApp',
        phone: phoneByLid.get(u._id) || '',
        saldo: Number(u.saldo ?? 0),
        coin: Number(u.coin ?? 0),
        createdAt: u.createdAt
      })),
      notice: request.query.usr
    }
  }
  return reply.type('text/html').send(connectionPage({
    status, image, code, view, activity: { today, events }, ownerNumber, publicUrl, saved: request.query.saved, flashSalesData, groupsData, usersData, coinMarket: coinMarket.getState()
  }))
})
app.post('/users/edit', async (request, reply) => {
  if (!isAuthorized(request)) {
    return reply.header('WWW-Authenticate', 'Basic realm="Admin bot"').code(401).send('Login admin diperlukan.')
  }
  const lid = String(request.body?.lid ?? '').trim()
  const name = String(request.body?.name ?? '').trim().slice(0, 80)
  const saldo = Number.parseInt(String(request.body?.saldo ?? ''), 10)
  const coin = Number.parseInt(String(request.body?.coin ?? ''), 10)
  if (!lid || !name || !Number.isInteger(saldo) || saldo < 0 || !Number.isInteger(coin)) {
    return reply.redirect('/?view=pengguna&usr=invalid')
  }
  await profiles.updateOne({ _id: lid }, { $set: { name, saldo, coin } })
  return reply.redirect('/?view=pengguna&usr=updated')
})
app.post('/users/delete', async (request, reply) => {
  if (!isAuthorized(request)) {
    return reply.header('WWW-Authenticate', 'Basic realm="Admin bot"').code(401).send('Login admin diperlukan.')
  }
  const lid = String(request.body?.lid ?? '').trim()
  if (lid) {
    await Promise.all([
      profiles.deleteOne({ _id: lid }),
      aliases.deleteMany({ lid })
    ])
  }
  return reply.redirect('/?view=pengguna&usr=deleted')
})
app.post('/groups/rvo', async (request, reply) => {
  if (!isAuthorized(request)) {
    return reply.header('WWW-Authenticate', 'Basic realm="Admin bot"').code(401).send('Login admin diperlukan.')
  }
  const jid = String(request.body?.jid ?? '').trim()
  const rvo = request.body?.rvo === '1'
  if (jid.endsWith('@g.us')) {
    await groups.updateOne({ _id: jid }, { $set: { rvo } }, { upsert: true })
  }
  return reply.redirect('/?view=grup&grp=rvo')
})
app.post('/groups/setting', async (request, reply) => {
  if (!isAuthorized(request)) {
    return reply.header('WWW-Authenticate', 'Basic realm="Admin bot"').code(401).send('Login admin diperlukan.')
  }
  const jid = String(request.body?.jid ?? '').trim()
  const setting = String(request.body?.setting ?? '').trim()
  if (!socket || status !== 'Terhubung' || !jid.endsWith('@g.us') || !['announcement', 'not_announcement'].includes(setting)) {
    return reply.redirect('/?view=grup&grp=err')
  }
  try {
    await socket.groupSettingUpdate(jid, setting)
    return reply.redirect('/?view=grup&grp=setting')
  } catch {
    return reply.redirect('/?view=grup&grp=err')
  }
})
app.post('/groups/leave', async (request, reply) => {
  if (!isAuthorized(request)) {
    return reply.header('WWW-Authenticate', 'Basic realm="Admin bot"').code(401).send('Login admin diperlukan.')
  }
  const jid = String(request.body?.jid ?? '').trim()
  if (!socket || status !== 'Terhubung' || !jid.endsWith('@g.us')) {
    return reply.redirect('/?view=grup&grp=err')
  }
  try {
    await socket.groupLeave(jid)
    return reply.redirect('/?view=grup&grp=left')
  } catch {
    return reply.redirect('/?view=grup&grp=err')
  }
})
app.get('/fs-claim', async (request, reply) => {
  reply.header('Cache-Control', 'no-store')
  const token = String(request.query?.token ?? '').trim()
  const found = token ? await flashSale.getClaim(token) : null
  return reply.type('text/html').send(claimPage({ token, item: found?.item }))
})
app.post('/fs-claim', async (request, reply) => {
  reply.header('Cache-Control', 'no-store')
  const token = String(request.body?.token ?? '').trim()
  const userId = String(request.body?.userId ?? '').trim()
  const server = String(request.body?.server ?? '').trim()
  const result = await flashSale.completeClaim({
    token,
    userId,
    server,
    socket,
    active: () => Boolean(socket) && !stopping
  })
  return reply.type('text/html').send(claimPage({ token, order: result.order, error: result.error }))
})
app.post('/flash-sale/add', async (request, reply) => {
  if (!isAuthorized(request)) {
    return reply.header('WWW-Authenticate', 'Basic realm="Admin bot"').code(401).send('Login admin diperlukan.')
  }
  const code = String(request.body?.code ?? '').trim().toLowerCase()
  const name = String(request.body?.name ?? '').trim()
  const normalPrice = Number(request.body?.normalPrice)
  const salePrice = Number(request.body?.salePrice)
  const stock = Number.parseInt(String(request.body?.stock ?? ''), 10)
  const durationMinutes = Number.parseInt(String(request.body?.durationMinutes ?? ''), 10)
  const maxPerUser = Number.parseInt(String(request.body?.maxPerUser ?? '1'), 10)
  const description = String(request.body?.description ?? '').trim()
  if (
    !/^[a-z0-9_-]{2,24}$/.test(code) || !name ||
    !Number.isFinite(normalPrice) || normalPrice <= 0 ||
    !Number.isFinite(salePrice) || salePrice <= 0 ||
    !Number.isInteger(stock) || stock <= 0 ||
    !Number.isInteger(durationMinutes) || durationMinutes <= 0 ||
    !Number.isInteger(maxPerUser) || maxPerUser <= 0
  ) {
    return reply.redirect('/?view=flashsale&fs=invalid')
  }
  const now = Date.now()
  await flashSales.updateOne(
    { code },
    {
      $set: {
        code, name, normalPrice, salePrice, stock, initialStock: stock,
        maxPerUser, description, active: true, createdAt: now, endsAt: now + durationMinutes * 60_000
      }
    },
    { upsert: true }
  )
  return reply.redirect('/?view=flashsale&fs=added')
})
app.post('/flash-sale/toggle', async (request, reply) => {
  if (!isAuthorized(request)) {
    return reply.header('WWW-Authenticate', 'Basic realm="Admin bot"').code(401).send('Login admin diperlukan.')
  }
  const code = String(request.body?.code ?? '').trim().toLowerCase()
  const active = request.body?.active === '1'
  if (code) await flashSales.updateOne({ code }, { $set: { active } })
  return reply.redirect('/?view=flashsale&fs=toggled')
})
app.post('/flash-sale/delete', async (request, reply) => {
  if (!isAuthorized(request)) {
    return reply.header('WWW-Authenticate', 'Basic realm="Admin bot"').code(401).send('Login admin diperlukan.')
  }
  const code = String(request.body?.code ?? '').trim().toLowerCase()
  if (code) await flashSales.deleteOne({ code })
  return reply.redirect('/?view=flashsale&fs=deleted')
})
app.post('/flash-sale/order-status', async (request, reply) => {
  if (!isAuthorized(request)) {
    return reply.header('WWW-Authenticate', 'Basic realm="Admin bot"').code(401).send('Login admin diperlukan.')
  }
  const orderId = String(request.body?.orderId ?? '').trim()
  const nextStatus = String(request.body?.status ?? '').trim()
  if (orderId && ['done', 'cancelled'].includes(nextStatus)) {
    await flashSale.updateOrderStatus({
      orderId,
      nextStatus,
      socket,
      active: () => Boolean(socket) && !stopping
    })
  }
  return reply.redirect('/?view=flashsale&fs=order_updated')
})
app.post('/flash-sale/order-delete', async (request, reply) => {
  if (!isAuthorized(request)) {
    return reply.header('WWW-Authenticate', 'Basic realm="Admin bot"').code(401).send('Login admin diperlukan.')
  }
  const orderId = String(request.body?.orderId ?? '').trim()
  if (orderId) await flashSaleOrders.deleteOne({ orderId })
  return reply.redirect('/?view=flashsale&fs=order_deleted')
})
app.post('/flash-sale/order-clear', async (request, reply) => {
  if (!isAuthorized(request)) {
    return reply.header('WWW-Authenticate', 'Basic realm="Admin bot"').code(401).send('Login admin diperlukan.')
  }
  await flashSaleOrders.deleteMany({})
  return reply.redirect('/?view=flashsale&fs=order_cleared')
})
app.post('/settings', async (request, reply) => {
  if (!isAuthorized(request)) {
    return reply.header('WWW-Authenticate', 'Basic realm="Admin bot"').code(401).send('Login admin diperlukan.')
  }
  const raw = String(request.body?.ownerNumber ?? '').trim().replace(/^\+/, '')
  const rawUrl = String(request.body?.publicUrl ?? '').trim().replace(/\/+$/, '')
  if ((raw && !/^[1-9]\d{7,14}$/.test(raw)) || (rawUrl && !/^https?:\/\/\S+$/i.test(rawUrl))) {
    return reply.redirect('/?view=pengaturan&saved=invalid')
  }
  if (raw) {
    await settings.updateOne({ _id: 'bot_settings' }, { $set: { ownerNumber: raw } }, { upsert: true })
    ownerNumber = raw
  } else {
    await settings.updateOne({ _id: 'bot_settings' }, { $unset: { ownerNumber: '' } })
    ownerNumber = process.env.OWNER_NUMBER || ''
  }
  if (rawUrl) {
    await settings.updateOne({ _id: 'bot_settings' }, { $set: { publicUrl: rawUrl } }, { upsert: true })
    publicUrl = rawUrl
  } else {
    await settings.updateOne({ _id: 'bot_settings' }, { $unset: { publicUrl: '' } })
    publicUrl = process.env.PUBLIC_URL || ''
  }
  return reply.redirect('/?view=pengaturan&saved=1')
})

function retry() {
  if (stopping) return
  status = 'Menunggu untuk menyambung ulang'
  timer = setTimeout(start, Math.min(60000, 1000 * 2 ** Math.min(attempts++, 6)))
}
async function start() {
  try {
    const auth = await openAuth(session)
    if (stopping) return
    const sock = makeWASocket({
      auth: auth.state,
      logger: pino({ level: 'silent' }),
      browser: Browsers.android('13')
    })
    socket = sock
    const spyfail = createSpyfail(sock, () => socket === sock && !stopping, log, { profiles, aliases, results: spyResults })
    const suit = createSuit(sock, () => socket === sock && !stopping, { profiles, aliases })
    const rvoQueue = new Map()
    let requested = false
    sock.ev.on('creds.update', () => {
      if (socket === sock) writes = writes.then(auth.save).catch(() => {
        log.error('Gagal menyimpan sesi')
        sock.end(new Error('Penyimpanan sesi gagal'))
      })
    })
    sock.ev.on('contacts.upsert', list => rememberQuoteContacts(list, quoteAuthors))
    sock.ev.on('contacts.update', list => rememberQuoteContacts(list, quoteAuthors))
    sock.ev.on('messages.upsert', ({ type, messages }) => {
      if (socket !== sock || stopping) return
      for (const message of messages) {
        if (type === 'notify') suit(message).catch(() => log.warn('Gagal memproses suit'))
        if (type === 'notify' || message.message?.pollUpdateMessage) {
          spyfail(message).catch(() => log.warn('Gagal memproses pesan Spyfail'))
        }
      }
      for (const message of messages) rememberQuoteAuthor(message, quoteAuthors)
      for (const message of messages) {
        if (!message.key?.remoteJid?.endsWith('@g.us')) continue
        log.info({
          type, fromMe: Boolean(message.key.fromMe),
          fields: Object.keys(message.message ?? {}),
          stub: message.messageStubType
        }, 'Event grup WhatsApp')
      }
      let count = 0
      if (type === 'notify') {
        for (const message of messages) {
          const key = message.key
          if (!key?.id || !key.remoteJid || key.fromMe) continue
          const command = parseGroupCommand(message)
          if (command) {
            const id = 'group:' + JSON.stringify([key.remoteJid, key.id])
            if (seen.has(id)) continue
            seen.add(id)
            if (seen.size > 5000) seen.delete(seen.values().next().value)
            const active = () => socket === sock && !stopping
            handleGroupCommand({ socket: sock, message, command, active, ownerNumber })
              .catch(async () => {
                log.warn({ command: command.name }, 'Perintah manajemen grup gagal')
                if (active()) await sock.sendMessage(key.remoteJid, { text: 'Perintah gagal. Periksa izin bot dan pengaturan grup.' }, { quoted: message })
              }).catch(() => log.warn('Gagal mengirim balasan manajemen grup'))
            continue
          }
          const fsId = 'fs:' + JSON.stringify([key.remoteJid, key.id])
          if (!seen.has(fsId)) {
            seen.add(fsId)
            if (seen.size > 5000) seen.delete(seen.values().next().value)
            flashSale.handleFlashSale({ socket: sock, message, active: () => socket === sock && !stopping })
              .catch(() => log.warn('Gagal memproses perintah .fs'))
            coinMarket.handleCoinMarket({ socket: sock, message, active: () => socket === sock && !stopping })
              .catch(() => log.warn('Gagal memproses perintah kurs/convert'))
            tebakBom({ socket: sock, message, active: () => socket === sock && !stopping })
              .catch(() => log.warn('Gagal memproses perintah .tebakbom'))
          }
          const body = message.message
          const text = body?.imageMessage?.caption ?? body?.videoMessage?.caption ?? body?.conversation ?? body?.extendedTextMessage?.text
          const statsCommand = text?.trim().toLowerCase()
          if (statsCommand === '.spyboard' || statsCommand === '.spystats') {
            const id = 'spystats:' + JSON.stringify([key.remoteJid, key.id])
            if (seen.has(id)) continue
            seen.add(id)
            if (seen.size > 5000) seen.delete(seen.values().next().value)
            const active = () => socket === sock && !stopping
            showSpyStats({ results: spyResults, aliases, socket: sock, message, active, command: statsCommand })
              .catch(async () => {
                log.warn('Gagal membaca statistik Spyfail')
                if (active()) await sock.sendMessage(key.remoteJid, { text: 'Statistik Spyfail belum bisa dibaca. Coba lagi sebentar.' })
              }).catch(() => {})
            continue
          }
          const stickerCommand = text?.trim().toLowerCase()
          const quoteCommand = /^\.qc(?:\s|$)/.test(stickerCommand ?? '')
          const extra = text?.trim().match(/^\.(meme|brat|bratvid|wm)(?:\s+([\s\S]+))?$/i)
          if (['.sticker', '.s'].includes(stickerCommand) || quoteCommand || extra) {
            const id = 'sticker:' + JSON.stringify([key.remoteJid, key.id])
            if (seen.has(id)) continue
            seen.add(id)
            if (seen.size > 5000) seen.delete(seen.values().next().value)
            const handler = extra ? handleStickerExtra : quoteCommand ? handleQuoteSticker : handleSticker
            handler({ socket: sock, message, command: extra, profiles, aliases, quoteAuthors, active: () => socket === sock && !stopping })
              .catch(() => log.warn('Gagal membalas perintah stiker'))
            continue
          }
          if (!/^\.groupstory(?:\s|$)/i.test(text?.trim() ?? '')) continue
          const id = 'story:' + JSON.stringify([key.remoteJid, key.id])
          if (seen.has(id)) continue
          seen.add(id)
          if (seen.size > 5000) seen.delete(seen.values().next().value)
          handleGroupStory({ socket: sock, message, active: () => socket === sock && !stopping })
            .catch(() => log.error('Gagal memproses .groupstory'))
        }
        for (const message of messages) {
          const entry = messageEntry(message)
          if (!entry || seen.has(entry.id)) continue
          seen.add(entry.id)
          if (seen.size > 5000) seen.delete(seen.values().next().value)
          events.unshift({ ...entry, time: Date.now() })
          if (events.length > 30) events.pop()
          count++
          if (entry.preview.toLowerCase() === '.profile' && pendingProfiles < 25) {
            pendingProfiles++
            const active = () => socket === sock && !stopping
            profileQueue = profileQueue.then(async () => {
              if (active()) await replyWithProfile({ socket: sock, message, profiles, aliases, active })
              await new Promise(resolve => setTimeout(resolve, 750))
            }).catch(() => log.error('Gagal memproses perintah .profile'))
              .finally(() => { pendingProfiles-- })
          }
        }
      }
      if (type === 'notify' || type === 'append') {
        for (const message of messages) {
          const jid = message.key?.remoteJid
          if (!jid?.endsWith('@g.us') || message.key.fromMe || !message.key.id || !message.message) continue
          if (type === 'append') {
            const age = Date.now() - Number(message.messageTimestamp) * 1000
            if (!(age >= -30000 && age <= 120000)) continue
          }
          const id = 'rvo:' + JSON.stringify([jid, message.key.id])
          if (seen.has(id)) continue
          seen.add(id)
          if (seen.size > 5000) seen.delete(seen.values().next().value)
          const active = () => socket === sock && !stopping
          const task = (rvoQueue.get(jid) ?? Promise.resolve())
            .then(() => handleRvo({ socket: sock, message, groups, active, log, allowToggle: type === 'notify' }))
            .catch(() => log.error('Gagal memproses RVO'))
            .finally(() => { if (rvoQueue.get(jid) === task) rvoQueue.delete(jid) })
          rvoQueue.set(jid, task)
        }
      }
      if (type === 'notify') {
        if (count) {
          const time = Date.now()
          const day = dayFormat.format(time)
          if (day !== messageDay) todayCount = 0
          messageDay = day
          todayCount += count
          log.info({ count }, 'Pesan masuk')
        }
      }
    })
    sock.ev.on('connection.update', async update => {
      if (socket !== sock || stopping) return
      if (update.qr) {
        qr = update.qr
        status = 'Buka Perangkat tertaut di WhatsApp'
        if (PAIRING_PHONE && !requested) {
          requested = true
          try {
            const result = await sock.requestPairingCode(PAIRING_PHONE)
            if (socket === sock) code = result
          } catch { requested = false }
        }
      }
      if (update.connection === 'open') {
        status = 'Terhubung'
        qr = code = undefined
        attempts = 0
        log.info(status)
      }
      if (update.connection === 'close') {
        socket = qr = code = undefined
        await writes
        if (update.lastDisconnect?.error?.output?.statusCode === DisconnectReason.loggedOut) {
          try { await session.deleteMany({}) }
          catch { status = 'Gagal membersihkan sesi. Periksa MongoDB lalu restart.'; return }
          attempts = 0
        }
        retry()
      }
    })
  } catch { log.error('Gagal memulai koneksi. Periksa MongoDB dan konfigurasi.'); retry() }
}
async function stop() {
  if (stopping) return
  stopping = true
  clearTimeout(timer)
  coinMarket.stop()
  socket?.end()
  await app.close()
  await writes
  await mongo.close()
}
process.once('SIGTERM', stop)
process.once('SIGINT', stop)
const savedSettings = await settings.findOne({ _id: 'bot_settings' }).catch(() => null)
if (savedSettings?.ownerNumber) ownerNumber = savedSettings.ownerNumber
if (savedSettings?.publicUrl) publicUrl = savedSettings.publicUrl
await coinMarket.init()
const host = process.env.HOST || (process.env.DYNO || process.env.PORT || process.platform === 'linux' ? '0.0.0.0' : '127.0.0.1')
await app.listen({ port: Number(process.env.PORT || 3000), host })
await start()
