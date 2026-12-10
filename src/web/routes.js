import { saveVariantImage, variantImageId } from './variantImages.js'
import { createVipayment, mobileLegendsTarget } from './vipayment.js'
import { ObjectId } from 'mongodb'
import { loadCatalog } from './catalog.js'
import QRCode from 'qrcode'
import { createHash, timingSafeEqual } from 'node:crypto'
import { connectionPage } from './connectionPage.js'
import { claimPage } from './claimPage.js'

const digest = value => createHash('sha256').update(value).digest()
const groupView = (notice, jid, tab) => '/?' + new URLSearchParams({
  view: 'grup', grp: notice, ...(jid ? { group: jid, tab } : {})
})
const userSettings = (notice, lid) => '/?' + new URLSearchParams({
  view: 'pengguna', usr: notice, ...(lid ? { user: lid, tab: 'pengaturan' } : {})
})

export function registerWebRoutes({
  app,
  adminToken,
  pairingPhone,
  collections: { groups, profiles, aliases, flashSales, flashSaleOrders, settings, catalog, shopOrders },
  modules: { flashSale, coinMarket, banners, mlCheckout },
  getRuntimeState,
  setOwnerNumber,
  setPublicUrl
}) {
  const expectedAuth = 'Basic ' + Buffer.from('admin:' + adminToken).toString('base64')
  const isAuthorized = request => timingSafeEqual(digest(request.headers.authorization || ''), digest(expectedAuth))

  function requireAuth(request, reply) {
    if (isAuthorized(request)) return true
    reply.header('WWW-Authenticate', 'Basic realm="Admin bot"').code(401).send('Login admin diperlukan.')
    return false
  }

  app.addContentTypeParser('application/x-www-form-urlencoded', { parseAs: 'string' }, (_, body, done) => {
    done(null, Object.fromEntries(new URLSearchParams(body)))
  })

  app.get('/admin/topup', async (request, reply) => {
    reply.header('Cache-Control', 'no-store')
    if (!requireAuth(request, reply)) return
    return reply.redirect('/?view=pesanan')
  })

  app.post('/admin/catalog/vip/image', { bodyLimit: 5500000 }, async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const { group, data } = request.body || {}
    if (typeof group !== 'string' || !/^Mobile Legends\b/i.test(group) || group.length > 160
      || typeof data !== 'string' || !data.length || data.length > 5461336) {
      return reply.code(400).send('Pilih varian dan gambar maksimal 4 MB.')
    }
    try {
      await saveVariantImage(settings, group, Buffer.from(data, 'base64'))
    } catch (error) {
      if (error.name?.startsWith('Mongo')) throw error
      return reply.code(400).send('Gunakan gambar JPG, PNG, atau WebP yang valid.')
    }
    return reply.code(204).send()
  })
  app.post('/admin/catalog/vip/image/remove', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const group = request.body?.group
    if (typeof group !== 'string' || group.length > 160) return reply.code(400).send('Varian tidak valid.')
    await settings.deleteOne({ _id: variantImageId(group) })
    return reply.redirect('/?view=katalog&tab=game&detail=settings&variant=' + encodeURIComponent(group),303)
  })
  app.post('/admin/banners/upload', { bodyLimit: 5500000 }, async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const data = request.body?.data
    if (typeof data !== 'string' || !data.length || data.length > 5461336) return reply.code(400).send('Pilih gambar maksimal 4 MB.')
    try {
      if (!await banners.add(Buffer.from(data,'base64'))) return reply.code(409).send('Sudah ada 8 banner. Hapus salah satu terlebih dahulu.')
    } catch (error) {
      if (error.name?.startsWith('Mongo')) throw error
      return reply.code(400).send('Gambar tidak bisa dibaca. Gunakan JPG, PNG, atau WebP hingga 24 megapiksel.')
    }
    return reply.code(204).send()
  })
  app.post('/admin/banners/change', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const changed = await banners.change(request.body?.id,request.body?.action)
    return reply.redirect('/?view=banner' + (changed ? '' : '&saved=refresh'),303)
  })

  app.post('/admin/catalog/vip/visibility', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const { codes, visibility, variant } = request.body || {}
    const selected = typeof codes === 'string' ? codes.split(',').filter(Boolean) : []
    if (!await mlCheckout.setVisibility(selected, visibility, variant)) return reply.code(400).send('Pilih layanan dan status yang valid.')
    return reply.redirect('/?view=katalog&tab=game&variant=' + encodeURIComponent(variant),303)
  })
  app.post('/admin/catalog/vip', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    if (!await mlCheckout.savePricing(request.body || {})) return reply.code(400).send('Periksa margin, harga khusus, kode voucher dan potongannya.')
    const variant = request.body?.variant
    return reply.redirect('/?view=katalog&tab=game' + (typeof variant === 'string' && variant ? '&variant=' + encodeURIComponent(variant) : ''),303)
  })
  app.post('/admin/catalog', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const { id, name, currency, category, quantities } = request.body || {}
    const packs = [...new Set(String(quantities || '').split(',').map(Number))]
    if (typeof id !== 'string' || !/^[a-z][a-z0-9_-]{1,23}$/.test(id) || Object.hasOwn(Object.prototype,id)
      || !['game','sosmed'].includes(category) || typeof name !== 'string' || !name.trim() || name.length > 60
      || typeof currency !== 'string' || !currency.trim() || currency.length > 32
      || packs.length > 50 || packs.some(n => !Number.isSafeInteger(n) || n <= 0)) {
      return reply.code(400).send('Periksa kode, nama produk, satuan, dan daftar nominal.')
    }
    await catalog.updateOne({ _id:id }, { $set:{ category, name:name.trim(), currency:currency.trim(), mark:id.toUpperCase().slice(0,4), packs } }, { upsert:true })
    return reply.redirect('/?view=katalog&tab='+category,303)
  })
  const vip = createVipayment()
  const topupPage = '/?view=pesanan'
  app.post('/admin/topup/melo', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const id = request.body?.id
    if (typeof id !== 'string' || !/^ml:[a-f0-9]{64}$/.test(id)) return reply.code(400).send('ID pesanan tidak valid.')
    const order = await shopOrders.findOne({ _id:id, provider:'melo', status:{ $in:['review','processing'] } })
    if (!order) return reply.code(404).send('Pesanan Melo tidak ditemukan.')
    const updated = await mlCheckout.refresh(id).catch(() => false)
    return reply.redirect(topupPage + (updated ? '' : '&saved=melo_status'),303)
  })
  app.post('/admin/topup/vipayment', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const { id, action } = request.body || {}
    if (typeof id !== 'string' || !(ObjectId.isValid(id) || /^ml:[a-f0-9]{64}$/.test(id))) return reply.code(400).send('ID pesanan tidak valid.')
    const filter = { _id: id.startsWith('ml:') ? id : new ObjectId(id), game: 'ml' }
    const order = await shopOrders.findOne(filter)
    if (!order || !vip.configured) return reply.redirect(topupPage + '&saved=vip_config',303)
    const target = mobileLegendsTarget(order.account)
    const service = vip.service(order.pack)
    if (action === 'status' && order.vipTrxid && order.status === 'processing') {
      try {
        const result = await vip.status(order.vipTrxid)
        const transaction = result.result === true && Array.isArray(result.data)
          && result.data.find(item => item.trxid === order.vipTrxid)
        if (!transaction) throw new Error('Missing transaction')
        const status = { success:'done', error:'failed', waiting:'processing', processing:'processing' }[transaction.status]
        if (!['done','failed','processing'].includes(status)) throw new Error('Unknown status')
        await shopOrders.updateOne({ ...filter, status:'processing', vipTrxid:order.vipTrxid }, { $set:{ status, updatedAt:new Date() } })
        return reply.redirect(topupPage,303)
      } catch {
        return reply.redirect(topupPage + '&saved=vip_status',303)
      }
    }
    if (!target || !service || order.status !== 'pending') return reply.redirect(topupPage + '&saved=vip_config',303)
    if (action === 'nickname' && vip.nicknameEnabled) {
      try {
        const result = await vip.nickname(target[1],target[2])
        if (result.result !== true || typeof result.data !== 'string') throw new Error('Invalid nickname')
        await shopOrders.updateOne({ ...filter, status:'pending' }, { $set:{ nickname:result.data.slice(0,80) } })
        return reply.redirect(topupPage,303)
      } catch {
        return reply.redirect(topupPage + '&saved=vip_nickname',303)
      }
    }
    if (action !== 'send') return reply.code(400).send('Aksi tidak valid.')
    const reserved = await shopOrders.updateOne({ ...filter, status:'pending' }, { $set:{ status:'review', vipService:service, updatedAt:new Date() } })
    if (!reserved.modifiedCount) return reply.redirect(topupPage,303)
    let result
    try {
      result = await vip.order(service,target[1],target[2])
    } catch {
      return reply.redirect(topupPage + '&saved=vip_review',303)
    }
    const trxid = result?.data?.trxid
    if (typeof trxid === 'string' && trxid) {
      await shopOrders.updateOne({ ...filter, status:'review' }, { $set:{status:'processing', vipTrxid:trxid, updatedAt:new Date()} })
    }
    return reply.redirect(topupPage + (trxid ? '' : '&saved=vip_review'),303)
  })

  app.post('/admin/topup/complete', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const id = request.body?.id
    if (!ObjectId.isValid(id)) return reply.code(400).send('ID pesanan tidak valid.')
    await shopOrders.updateOne({ _id:new ObjectId(id), status:'pending' }, { $set:{status:'done',updatedAt:new Date()} })
    return reply.redirect('/?view=pesanan',303)
  })
  app.post('/admin/test-message', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const {socket,status} = getRuntimeState()
    const phone = String(request.body?.phone || '').replace(/^\+/, '')
    if (!/^[1-9]\d{7,14}$/.test(phone)) return reply.code(400).send('Gunakan nomor dengan kode negara.')
    if (!socket || status !== 'Terhubung') return reply.code(503).send('Bot sedang offline.')
    await socket.sendMessage(phone+'@s.whatsapp.net',{text:'Pesan tes dari panel admin SeaBot.'})
    return reply.redirect('/?view=koneksi&saved=test',303)
  })

  app.get('/', async (request, reply) => {
    reply.header('Cache-Control', 'no-store')
    if (!requireAuth(request, reply)) return

    const { status, qr, code, today, events, socket, ownerNumber, publicUrl } = getRuntimeState()
    const view = request.query.view === 'tes' ? 'koneksi' : request.query.view
    const tab = request.query.tab
    const [pendingTopup, pendingFlash] = await Promise.all([
      shopOrders.countDocuments({status:{ $in:['pending','queued','review','processing','failed'] }}), flashSaleOrders.countDocuments({status:{$in:['pending','paid']}})
    ])
    const orderTab = ['topup','flash','riwayat'].includes(tab) ? tab : pendingFlash && !pendingTopup ? 'flash' : 'topup'
    const orders = view === 'pesanan' && orderTab !== 'flash'
      ? await shopOrders.find({status:orderTab === 'riwayat' ? 'done' : { $in:['pending','queued','review','processing','failed'] }}).sort({createdAt:orderTab === 'riwayat' ? -1 : 1}).limit(100).toArray() : []
    const vipCatalog = view === 'katalog' && tab !== 'sosmed' ? {
      variant: request.query.variant,
      detail: request.query.detail,
      result: await mlCheckout.catalog().then(items => ({ items })).catch(error => ({
        providerMessage: error.providerMessage,
        error: ({
          melo_credentials: 'API key atau secret Melo belum disetel di environment SeaBot.',
          melo_http_401: 'Melo HTTP 401. Periksa API Key dan Secret Key setelah rotasi.',
          melo_http_403: 'Melo HTTP 403. Periksa status akun H2H dan whitelist IP keluar server SeaBot.',
          melo_http_429: 'Melo HTTP 429. Batas permintaan tercapai. Tunggu sebentar lalu muat ulang.',
          melo_rejected: 'Format respons katalog atau pagination Melo tidak sesuai.'
        })[error.message] || (/^melo_http_\d{3}$/.test(error.message) ? 'Katalog Melo gagal dimuat (HTTP ' + error.message.slice(-3) + ').' : 'Server SeaBot gagal membaca katalog Melo. Periksa koneksi server dan coba muat ulang.')
      })),
      pricing: await settings.findOne({ _id:'melo_ml_pricing' })
    } : null
    const products = view === 'katalog' ? await loadCatalog(catalog) : {}

    const image = view === 'koneksi' && qr && !pairingPhone ? await QRCode.toDataURL(qr) : null

    const flashSalesData = (view === 'flashsale' || view === 'pesanan' && orderTab === 'flash') ? {
      items: view !== 'flashsale' ? [] : await flashSales.find({}).sort({ createdAt: -1 }).limit(50).toArray(),
      orders: view !== 'pesanan' ? [] : await flashSaleOrders.aggregate([
        { $addFields:{ actionable:{ $in:['$status',['pending','paid']] } } },
        { $sort:{ actionable:-1, createdAt:-1 } }, { $limit:100 }
      ]).toArray(),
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
        antiDelete: Boolean(savedMap.get(g.id)?.antiDelete),
        warnLimit: savedMap.get(g.id)?.warnLimit ?? 3,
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
          antiDelete: Boolean(doc.antiDelete),
          warnLimit: doc.warnLimit ?? 3,
          live: false
        }))
      groupsData = {
        items: [...liveList, ...offlineList].sort((a, b) => a.subject.localeCompare(b.subject, 'id')),
        notice: request.query.grp,
        selected: request.query.group,
        tab: request.query.tab
      }
    }

    let usersData
    if (view === 'pengguna') {
      const selected = typeof request.query.user === 'string' ? request.query.user : ''
      const [userDocs, aliasDocs] = await Promise.all([
        selected ? profiles.find({ _id: selected }).toArray() : profiles.find({}).sort({ createdAt: -1 }).limit(100).toArray(),
        aliases.find(selected ? { lid: selected } : {}).toArray()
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
        notice: selected && !userDocs.length ? 'missing' : request.query.usr,
        selected,
        tab: request.query.tab
      }
    }

    return reply.type('text/html').send(connectionPage({
      bannerIds: view === 'banner' ? await banners.list() : [], vip, vipCatalog, pendingTopup, pendingFlash, orders, orderTab, products, tab, status, image, code, view, activity: { today, events }, ownerNumber, publicUrl,
      saved: request.query.saved, flashSalesData, groupsData, usersData, coinMarket: coinMarket.getState()
    }))
  })

  app.post('/users/edit', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const lid = String(request.body?.lid ?? '').trim()
    const name = String(request.body?.name ?? '').trim().slice(0, 80)
    const saldo = Number.parseInt(String(request.body?.saldo ?? ''), 10)
    const coin = Number.parseInt(String(request.body?.coin ?? ''), 10)
    if (!lid || !name || !Number.isInteger(saldo) || saldo < 0 || !Number.isInteger(coin)) {
      return reply.redirect(userSettings('invalid', lid))
    }
    await profiles.updateOne({ _id: lid }, { $set: { name, saldo, coin } })
    return reply.redirect(userSettings('updated', lid))
  })

  app.post('/users/delete', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const lid = String(request.body?.lid ?? '').trim()
    if (lid) {
      await Promise.all([profiles.deleteOne({ _id: lid }), aliases.deleteMany({ lid })])
    }
    return reply.redirect('/?view=pengguna&usr=deleted')
  })

  app.post('/groups/rvo', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const jid = String(request.body?.jid ?? '').trim()
    const rvo = request.body?.rvo === '1'
    if (jid.endsWith('@g.us')) {
      await groups.updateOne({ _id: jid }, { $set: { rvo } }, { upsert: true })
    }
    return reply.redirect(groupView('rvo', jid, 'moderasi'))
  })

  app.post('/groups/moderation', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const { jid, antiDelete, warnLimit } = request.body ?? {}
    const validJid = typeof jid === 'string' && /^\d+(?:-\d+)?@g\.us$/.test(jid)
    const validToggle = antiDelete === '0' || antiDelete === '1'
    const validLimit = typeof warnLimit === 'string' && /^(?:[1-9]|[1-9]\d|100)$/.test(warnLimit)
    if (!validJid || validToggle === validLimit || (antiDelete !== undefined && warnLimit !== undefined)) {
      return reply.redirect(groupView('moderation_error', validJid ? jid : '', 'moderasi'))
    }
    if (validToggle) {
      await groups.updateOne({ _id: jid }, {
        $set: { antiDelete: antiDelete === '1' }, $currentDate: { antiDeleteChangedAt: true }
      }, { upsert: true })
    } else {
      await groups.updateOne({ _id: jid }, { $set: { warnLimit: Number(warnLimit) } }, { upsert: true })
    }
    return reply.redirect(groupView('moderation', jid, 'moderasi'))
  })

  app.post('/groups/setting', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const { socket, status } = getRuntimeState()
    const jid = String(request.body?.jid ?? '').trim()
    const setting = String(request.body?.setting ?? '').trim()
    if (!socket || status !== 'Terhubung' || !jid.endsWith('@g.us') || !['announcement', 'not_announcement'].includes(setting)) {
      return reply.redirect(groupView('err', jid, 'pengaturan'))
    }
    try {
      await socket.groupSettingUpdate(jid, setting)
      return reply.redirect(groupView('setting', jid, 'pengaturan'))
    } catch {
      return reply.redirect(groupView('err', jid, 'pengaturan'))
    }
  })

  app.post('/groups/leave', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const { socket, status } = getRuntimeState()
    const jid = String(request.body?.jid ?? '').trim()
    if (!socket || status !== 'Terhubung' || !jid.endsWith('@g.us')) {
      return reply.redirect(groupView('err', jid, 'pengaturan'))
    }
    try {
      await socket.groupLeave(jid)
      return reply.redirect('/?view=grup&grp=left')
    } catch {
      return reply.redirect(groupView('err', jid, 'pengaturan'))
    }
  })

  app.get('/fs-claim', async (request, reply) => {
    reply.header('Cache-Control', 'no-store')
    const token = String(request.query?.token ?? '').trim()
    const found = token ? await flashSale.getClaim(token) : null
    const item = found?.item ? { ...found.item, formFields: found.claim.fields } : null
    return reply.type('text/html').send(claimPage({ token, item }))
  })

  app.post('/fs-claim', async (request, reply) => {
    reply.header('Cache-Control', 'no-store')
    const { socket, stopping } = getRuntimeState()
    const token = String(request.body?.token ?? '').trim()
    const found = token ? await flashSale.getClaim(token) : null
    const fields = found?.claim?.fields ?? []
    const formValues = fields.map((_, i) => String(request.body?.[`field_${i}`] ?? '').trim())
    const result = await flashSale.completeClaim({
      token,
      formValues,
      socket,
      active: () => Boolean(socket) && !stopping
    })
    return reply.type('text/html').send(claimPage({ token, order: result.order, error: result.error }))
  })

  app.post('/flash-sale/add', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const code = String(request.body?.code ?? '').trim().toLowerCase()
    const name = String(request.body?.name ?? '').trim()
    const normalPrice = Number(request.body?.normalPrice)
    const salePrice = Number(request.body?.salePrice)
    const stock = Number.parseInt(String(request.body?.stock ?? ''), 10)
    const durationMinutes = Number.parseInt(String(request.body?.durationMinutes ?? ''), 10)
    const maxPerUser = Number.parseInt(String(request.body?.maxPerUser ?? '1'), 10)
    const rawFields = String(request.body?.formFields ?? '').trim()
    const formFields = !rawFields || rawFields === '-' || rawFields.toLowerCase() === 'none'
      ? []
      : rawFields.split(',').map(s => s.trim().slice(0, 32)).filter(Boolean).slice(0, 5)
    const description = String(request.body?.description ?? '').trim()
    if (
      !/^[a-z0-9_-]{2,24}$/.test(code) || !name ||
      !Number.isFinite(normalPrice) || normalPrice <= 0 ||
      !Number.isFinite(salePrice) || salePrice <= 0 ||
      !Number.isInteger(stock) || stock <= 0 ||
      !Number.isInteger(durationMinutes) || durationMinutes < 0 ||
      !Number.isInteger(maxPerUser) || maxPerUser <= 0
    ) {
      return reply.redirect('/?view=flashsale&fs=invalid')
    }
    const now = Date.now()
    const endsAt = durationMinutes === 0 ? null : now + durationMinutes * 60_000
    await flashSales.updateOne(
      { code },
      {
        $set: {
          code, name, normalPrice, salePrice, stock, initialStock: stock,
          maxPerUser, formFields, description, active: true, createdAt: now, endsAt
        }
      },
      { upsert: true }
    )
    return reply.redirect('/?view=flashsale&fs=added')
  })

  app.post('/flash-sale/toggle', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const code = String(request.body?.code ?? '').trim().toLowerCase()
    const active = request.body?.active === '1'
    if (code) await flashSales.updateOne({ code }, { $set: { active } })
    return reply.redirect('/?view=flashsale&fs=toggled')
  })

  app.post('/flash-sale/delete', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const code = String(request.body?.code ?? '').trim().toLowerCase()
    if (code) await flashSales.deleteOne({ code })
    return reply.redirect('/?view=flashsale&fs=deleted')
  })

  app.post('/flash-sale/order-status', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const { socket, stopping } = getRuntimeState()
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
    return reply.redirect('/?view=pesanan&tab=flash&fs=order_updated')
  })

  app.post('/flash-sale/order-delete', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const orderId = String(request.body?.orderId ?? '').trim()
    if (orderId) await flashSaleOrders.deleteOne({ orderId })
    return reply.redirect('/?view=pesanan&tab=flash&fs=order_deleted')
  })

  app.post('/flash-sale/order-clear', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    await flashSaleOrders.deleteMany({})
    return reply.redirect('/?view=pesanan&tab=flash&fs=order_cleared')
  })

  app.post('/settings', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const raw = String(request.body?.ownerNumber ?? '').trim().replace(/^\+/, '')
    const rawUrl = String(request.body?.publicUrl ?? '').trim().replace(/\/+$/, '')
    if ((raw && !/^[1-9]\d{7,14}$/.test(raw)) || (rawUrl && !/^https?:\/\/\S+$/i.test(rawUrl))) {
      return reply.redirect('/?view=pengaturan&saved=invalid')
    }
    if (raw) {
      await settings.updateOne({ _id: 'bot_settings' }, { $set: { ownerNumber: raw } }, { upsert: true })
      setOwnerNumber(raw)
    } else {
      await settings.updateOne({ _id: 'bot_settings' }, { $unset: { ownerNumber: '' } })
      setOwnerNumber(process.env.OWNER_NUMBER || '')
    }
    if (rawUrl) {
      await settings.updateOne({ _id: 'bot_settings' }, { $set: { publicUrl: rawUrl } }, { upsert: true })
      setPublicUrl(rawUrl)
    } else {
      await settings.updateOne({ _id: 'bot_settings' }, { $unset: { publicUrl: '' } })
      setPublicUrl(process.env.PUBLIC_URL || '')
    }
    return reply.redirect('/?view=pengaturan&saved=1')
  })
}
