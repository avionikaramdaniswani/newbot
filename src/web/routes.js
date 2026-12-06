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
  collections: { groups, profiles, aliases, flashSales, flashSaleOrders, settings, shopOrders },
  modules: { flashSale, coinMarket },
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
    const orders = await shopOrders.find({}).sort({ createdAt: -1 }).limit(100).toArray()
    const escape = value => String(value).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' })[c])
    return reply.type('text/html').send(`<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Permintaan top-up</title><style>body{font:16px system-ui;max-width:680px;margin:auto;padding:24px;color:#302923}li{padding:14px 0;border-bottom:1px solid #eaded6}small{display:block}</style><a href="/">← Dashboard</a><h1>Permintaan top-up</h1>${orders.length ? '<ol>'+orders.map(o => `<li><b>${escape(o.game.toUpperCase())} · ${escape(o.pack)}</b> · ID ${escape(o.account)}<small>${escape(o.createdAt.toLocaleString('id-ID',{timeZone:'Asia/Jakarta'}))} WIB · ${o.verified ? 'Login WhatsApp' : 'Tamu'}</small><a href="https://wa.me/${escape(o.phone)}">Hubungi +${escape(o.phone)}</a></li>`).join('')+'</ol>' : '<p>Belum ada permintaan.</p>'}</html>`)
  })

  app.get('/', async (request, reply) => {
    reply.header('Cache-Control', 'no-store')
    if (!requireAuth(request, reply)) return

    const { status, qr, code, today, events, socket, ownerNumber, publicUrl } = getRuntimeState()
    const view = request.query.view
    const image = view === 'koneksi' && qr && !pairingPhone ? await QRCode.toDataURL(qr) : null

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
      status, image, code, view, activity: { today, events }, ownerNumber, publicUrl,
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
    return reply.redirect('/?view=flashsale&fs=order_updated')
  })

  app.post('/flash-sale/order-delete', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const orderId = String(request.body?.orderId ?? '').trim()
    if (orderId) await flashSaleOrders.deleteOne({ orderId })
    return reply.redirect('/?view=flashsale&fs=order_deleted')
  })

  app.post('/flash-sale/order-clear', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    await flashSaleOrders.deleteMany({})
    return reply.redirect('/?view=flashsale&fs=order_cleared')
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
