import { registerMart } from './web/martRoutes.js'
import { registerRpg } from './web/rpgRoutes.js'
import {registerCinema} from './web/cinemaRoutes.js'
import {registerWatchAccounts} from './web/watchAccounts.js'
import { purgeDramaBox } from './web/dramaCleanup.js'
import { registerAnimeSocial } from './web/animeSocial.js'
import { registerAnime } from './web/animeRoutes.js'
import { registerDrama } from './web/dramaRoutes.js'
import { registerTycoon } from './web/tycoonRoutes.js'
import { registerTunas } from './web/tunasRoutes.js'
import Fastify from 'fastify'
import pino from 'pino'
import { registerWebRoutes } from './web/routes.js'
import { createMlCheckout } from './web/mlCheckout.js'
import { createShopAccess } from './web/shopAccess.js'
import { loadCatalog } from './web/catalog.js'
import { shopBanners } from './web/banners.js'
import { registerShopRoutes } from './web/shopRoutes.js'
import { createShop } from './core/shop.js'
import { attachBotHandlers } from './core/botDispatcher.js'
import { createFlashSale } from './core/flashSale.js'
import { createCoinMarket } from './core/coinMarket.js'
import { createTebakBom } from './core/tebakBom.js'
import { createDaily } from './core/daily.js'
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
const daily = createDaily({ profiles, aliases })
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

const catalog = db.collection('shop_catalog')
const issueMart = await registerMart(app, db)
const issueRpg = await registerRpg(app, db)
const issueTycoon = await registerTycoon(app, db)
const watchAccounts = await registerWatchAccounts(app,db,mongo,()=>status==='Terhubung'?socket:null)
const issueAnime = await registerAnimeSocial(app, db,'anime',watchAccounts)
await purgeDramaBox(db)
const issueDrama = await registerAnimeSocial(app, db, 'drama',watchAccounts)
const issueCinema = await registerAnimeSocial(app,db,'cinema',watchAccounts)
const issueDrakor = await registerAnimeSocial(app,db,'drakor',watchAccounts)
const shop = createShop({ issueMart, issueRpg, issueDrakor, issueCinema, issueAnime, issueDrama, issueTycoon, getPublicUrl: () => publicUrl })
const shopAccess = createShopAccess(db, () => status === 'Terhubung' ? socket : null)
await shopAccess.init()
const banners = shopBanners(settings)
const mlCheckout = createMlCheckout(mongo, db)
mlCheckout.startStatusWorker(app)
registerAnime(app)
registerDrama(app)
await registerCinema(app,{db})
registerTunas(app)
registerShopRoutes(app, flashSale.listShopItems, shopAccess, () => loadCatalog(catalog), banners, mlCheckout, settings)
registerWebRoutes({
  app,
  adminToken: ADMIN_TOKEN,
  pairingPhone: PAIRING_PHONE,
  collections: { groups, profiles, aliases, flashSales, flashSaleOrders, settings, catalog, shopOrders: shopAccess.orders },
  modules: { flashSale, coinMarket, banners, mlCheckout },
  getRuntimeState: () => ({
    status,
    qr,
    code,
    today: messageDay === dayFormat.format() ? todayCount : 0,
    events,
    socket,
    stopping,
    ownerNumber,
    publicUrl
  }),
  setOwnerNumber: value => { ownerNumber = value },
  setPublicUrl: value => { publicUrl = value }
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
    let requested = false
    sock.ev.on('creds.update', () => {
      if (socket === sock) writes = writes.then(auth.save).catch(() => {
        log.error('Gagal menyimpan sesi')
        sock.end(new Error('Penyimpanan sesi gagal'))
      })
    })
    attachBotHandlers({
      sock,
      active: () => socket === sock && !stopping,
      log,
      seen,
      events,
      onMessageCount: count => {
        const day = dayFormat.format(Date.now())
        if (day !== messageDay) todayCount = 0
        messageDay = day
        todayCount += count
        log.info({ count }, 'Pesan masuk')
      },
      collections: { groups, profiles, aliases, spyResults, quoteAuthors },
      modules: { flashSale, coinMarket, tebakBom, daily, shop },
      getOwnerNumber: () => ownerNumber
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
