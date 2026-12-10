import { createHash, randomUUID } from 'node:crypto'
import { createMelo } from './melo.js'
import { mobileLegendsTarget } from './vipayment.js'

export function createMlCheckout(client, db, env = process.env, melo = createMelo(env)) {
  const orders = db.collection('shop_topup_requests')
  const profiles = db.collection('profiles')
  const aliases = db.collection('profile_aliases')
  const settings = db.collection('settings')
  let cached, loading
  async function catalog() {
    const config = await settings.findOne({ _id:'melo_ml_pricing' })
    if (!melo.configured) throw new Error('melo_credentials')
    if (!cached || cached.until < Date.now()) {
      loading ??= melo.services().then(items => { cached = { until:Date.now()+300000, items } })
        .finally(() => { loading = undefined })
      await loading
    }
    const visibilityKey = { _id: 'melo_ml_visibility' }
    let visibility = await settings.findOne(visibilityKey)
    if (!visibility) {
      const baseline = cached.items.filter(item => /^Mobile Legends\b/i.test(item.game?.trim())
        && /^[a-z0-9_-]{1,64}$/i.test(item.code)).map(item => item.code)
      if (baseline.length) {
        await settings.updateOne(visibilityKey, { $setOnInsert: { baseline } }, { upsert:true })
        visibility = await settings.findOne(visibilityKey)
      }
    }
    const baseline = new Set(visibility?.baseline)
    return cached.items.flatMap(item => {
      const cost = Number(item.price)
      if (!/^Mobile Legends\b/i.test(item.game?.trim()) || typeof item.name !== 'string'
        || !/^[a-z0-9_-]{1,64}$/i.test(item.code)) return []
      const hasCost = Number.isSafeInteger(cost) && cost > 0
      const needsOtherFlow = /\b(?:gift|joki|(?:via|by)\s+login|account|akun)\b/i.test(item.game + ' ' + item.name)
      const custom = config?.custom?.find(entry => entry.code === item.code)?.price
      const price = hasCost ? custom ?? cost + Math.ceil(cost * (config?.margin ?? 0) / 100) : null
      const visibilityStatus = (Object.hasOwn(visibility?.overrides || {}, item.code) ? visibility.overrides[item.code] : undefined) ?? (baseline.has(item.code) ? 'show' : 'review')
      let checkoutReason = ''
      if (!config) checkoutReason = 'Harga jual belum disimpan di admin'
      else if (item.status !== 'active') checkoutReason = 'Stok Melo tidak tersedia'
      else if (!hasCost || price < cost) checkoutReason = 'Harga jual atau modal perlu diperiksa'
      else if (!item.simple || needsOtherFlow) checkoutReason = 'Form akun paket belum didukung'
      else if (item.region === null) checkoutReason = 'Region paket belum didukung'
      return [{
        visibility:visibilityStatus, region:item.region, code:item.code, name:item.name,
        group:item.game, thumbnail:item.thumbnail, cost:hasCost ? cost : null, price, sellable:!checkoutReason, checkoutReason
      }]
    })
  }

  async function savePricing(body) {
    const { tier, margin } = body
    if (!['basic','premium','special'].includes(tier) || margin === '' || !Number.isFinite(Number(margin))
      || Number(margin) < 0 || Number(margin) > 1000) return false
    const previous = await settings.findOne({ _id:'melo_ml_pricing' })
    const overrides = new Map((previous?.custom || []).map(entry => [entry.code, entry.price]))
    for (const [field, raw] of Object.entries(body)) {
      if (!field.startsWith('price_')) continue
      const code = field.slice(6)
      if (!/^[a-z0-9_-]{1,64}$/i.test(code)) return false
      if (!raw) overrides.delete(code)
      else if (!Number.isSafeInteger(Number(raw)) || Number(raw) <= 0) return false
      else overrides.set(code, Number(raw))
    }
    const custom = Array.from(overrides, ([code, price]) => ({ code, price }))
    await settings.updateOne({ _id:'melo_ml_pricing' }, { $set:body.variant ? {custom} : {tier,margin:Number(margin),custom} }, {upsert:true})
    return true
  }

  const checks = db.collection('shop_access')
  async function checkAccount(account, variant) {
    const target = mobileLegendsTarget(account)
    if (!target || !melo.configured) return
    const products = variant ? (await catalog()).filter(item => item.group === variant && item.visibility === 'show') : []
    if ((variant && !products.length) || (await melo.balance()).is_sandbox_mode !== melo.sandbox) return
    const result = await melo.nickname(target[1], target[2])
    if (typeof result?.username !== 'string' || !result.username.trim()) return
    const region = result.region_type === 'country' ? result.region?.toUpperCase() : null
    if (variant && !products.some(item => item.region === '' || item.region === region)) return
    const token = randomUUID()
    await checks.insertOne({ _id:'nickname:' + token, provider:'melo', account, variant, region,
      nickname:result.username.trim().slice(0,80), expires:new Date(Date.now()+900000) })
    return token
  }
  async function verifiedAccount(token, variant) {
    if (!/^[a-f0-9-]{36}$/.test(token)) return
    return checks.findOne({ _id:'nickname:' + token, variant, provider:'melo', expires:{ $gt:new Date() } })
  }

  async function pay({ phone, pack, account, variant, checkoutId, quotedPrice, region, nickname }) {
    if (!phone) return 'ml_login'
    if (typeof checkoutId !== 'string' || !/^[a-f0-9-]{36}$/.test(checkoutId)) return 'ml_form'
    const target = mobileLegendsTarget(account)
    const items = await catalog().catch(() => null)
    if (!items) return 'ml_catalog'
    const product = items.find(item => item.code === pack && item.group === variant && item.sellable && item.visibility === 'show')
    const price = product?.price
    if (price && price !== Number(quotedPrice)) return 'ml_changed'
    if (!price) return 'ml_unavailable'
    if (!target) return 'ml_nickname'
    if (product.region && product.region !== region) return 'ml_region'
    const balance = await melo.balance().catch(() => null)
    if (typeof balance?.is_sandbox_mode !== 'boolean') return 'ml_provider'
    if (balance.is_sandbox_mode !== melo.sandbox) return 'ml_mode'
    if (!melo.sandbox) {
      const funds = balance.h2h_balance
      if (!['number','string'].includes(typeof funds) || !String(funds).trim() || !Number.isFinite(Number(funds))) return 'ml_provider'
      if (Number(funds) < product.cost) return 'ml_funds'
    }
    const alias = await aliases.findOne({ _id: phone + '@s.whatsapp.net' })
    if (!melo.sandbox && !alias?.lid) return 'ml_balance'
    const service = product.code
    const _id = 'ml:' + createHash('sha256').update(phone + ':' + checkoutId).digest('hex')
    const session = client.startSession()
    let outcome
    try {
      outcome = await session.withTransaction(async () => {
        if (await orders.findOne({ _id }, { session })) return 'ml_existing'
        if (!melo.sandbox) {
          const debit = await profiles.updateOne({ _id: alias.lid, saldo: { $gte: price } }, { $inc: { saldo: -price } }, { session })
          if (!debit.modifiedCount) return 'ml_balance'
        }
        await orders.insertOne({
          _id, game: 'ml', pack: product.name, account, phone, verified: true, createdAt: new Date(),
          status: 'queued', nickname, variant, meloMaxPrice:product.cost, nextStatusAt:new Date(), paidAmount: melo.sandbox ? 0 : price, paidWith: melo.sandbox ? 'sandbox' : 'saldo',
          provider:'melo', meloSandbox:melo.sandbox, meloReference:_id, meloSku:service, profileId:alias?.lid
        }, { session })
        return 'paid'
      })
    } catch (error) {
      if (error.code === 11000) return 'ml_existing'
      throw error
    } finally {
      await session.endSession()
    }
    if (outcome !== 'paid') return outcome

    // The worker can recover this durable order if the server stops after the debit.
    return melo.sandbox ? 'ml_sandbox' : 'ml_processing'
  }

  const openStatuses = ['queued','review','processing']

  async function applyStatus(id, result) {
    if (result?.buyer_trx_id !== id || typeof result.id !== 'string') return false
    const status = {success:'done',failed:'failed',pending:'processing',processing:'processing'}[result.status]
    if (!['done','failed','processing'].includes(status)) return false
    const session = client.startSession()
    try {
      return await session.withTransaction(async () => {
        const order = await orders.findOne({ _id:id, provider:'melo', status:{ $in:openStatuses } }, { session })
        if (!order || result.is_sandbox !== order.meloSandbox || result.sku_code !== order.meloSku) return false
        const updatedAt = new Date()
        const refundedAmount = status === 'failed' && order.paidAmount > 0 ? order.paidAmount : 0
        const fields = { status,meloTrxid:result.id,updatedAt }
        if (status === 'failed') Object.assign(fields,{refundedAmount, finishedAt:updatedAt})
        if (status === 'done') fields.finishedAt = updatedAt
        await orders.updateOne({ _id:id }, { $set:fields }, { session })
        if (status === 'failed' && order.paidAmount > 0) {
          const refund = await profiles.updateOne({ _id:order.profileId }, { $inc:{ saldo:order.paidAmount } }, { session })
          if (!refund.matchedCount) throw new Error('Missing refund profile')
        }
        return true
      })
    } finally { await session.endSession() }
  }

  async function refresh(id) {
    return applyStatus(id, await melo.status(id))
  }

  async function reconcileNext() {
    if (!melo.configured) return false
    const now = new Date()
    const order = await orders.findOneAndUpdate({
      provider:'melo', status:{ $in:openStatuses },
      $or:[{nextStatusAt:{ $lte:now }},{nextStatusAt:{ $exists:false }}]
    }, { $set:{ nextStatusAt:new Date(now.getTime()+60000) } }, {
      sort:{ nextStatusAt:1, createdAt:1 }, returnDocument:'after'
    })
    if (!order) return false

    try {
      if (order.status !== 'queued') {
        await refresh(order._id)
        return true
      }
      const target = mobileLegendsTarget(order.account)
      if (!target || order.meloSandbox !== melo.sandbox || !order.meloMaxPrice) {
        await orders.updateOne({ _id:order._id, status:'queued' }, { $set:{status:'review'} })
        return true
      }
      const result = await melo.order(order.meloSku,target[1],target[2],order._id,order.meloMaxPrice)
      await applyStatus(order._id,result)
    } catch (error) {
      const elapsed = now - order.createdAt
      const stopSubmitting = order.status === 'queued' && (
        [400,401,402,403,404,409,422].includes(error.statusCode) || elapsed > 600000
      )
      if (stopSubmitting) {
        await orders.updateOne({ _id:order._id, status:'queued' }, { $set:{status:'review'} })
      }
    }
    return true
  }

  function startStatusWorker(app) {
    if (!melo.configured) return
    let running
    const timer = setInterval(() => {
      if (running) return
      running = (async () => {
        for (let count = 0; count < 5 && await reconcileNext(); count++) {}
      })().catch(() => app.log.warn('Melo reconciliation failed')).finally(() => { running = undefined })
    },15000)
    timer.unref()
    app.addHook('onClose', async () => {
      clearInterval(timer)
      await running
    })
  }

  async function setVisibility(codes, status, variant) {
    if (!['show','hide','review'].includes(status) || !codes.length || codes.length > 1000) return false
    const allowed = new Set((await catalog()).filter(item => item.group === variant).map(item => item.code))
    if (!codes.every(code => /^[a-z0-9_-]{1,64}$/i.test(code) && allowed.has(code))) return false
    await settings.updateOne({ _id:'melo_ml_visibility' }, {
      $set: Object.fromEntries(codes.map(code => ['overrides.'+code,status]))
    })
    return true
  }
  return { checkAccount, verifiedAccount, nicknameEnabled:melo.configured, sandbox:melo.sandbox, startStatusWorker, reconcileNext, refresh, setVisibility, pay, catalog, savePricing, checkoutId: randomUUID }
}
