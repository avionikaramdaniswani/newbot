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
    const voucher = String(body.voucher || '').trim().toUpperCase()
    const discount = Number(body.discount || 0)
    if (!body.variant && (voucher && !/^[A-Z0-9_-]{3,24}$/.test(voucher) ||
        !Number.isSafeInteger(discount) || discount < 0 || Boolean(voucher) !== Boolean(discount))) return false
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
    await settings.updateOne({ _id:'melo_ml_pricing' }, { $set:body.variant ? {custom} : {tier,margin:Number(margin),custom,voucher,discount} }, {upsert:true})
    return true
  }

  const checks = db.collection('shop_access')
  async function checkAccount(account, variant) {
    const target = mobileLegendsTarget(account)
    if (!target || !melo.configured) return
    const products = variant ? (await catalog()).filter(item => item.group === variant && item.visibility === 'show') : []
    if (variant && !products.length) return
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

  const orderId = (phone,id) => 'ml:' + createHash('sha256').update(phone + ':' + id).digest('hex')
  async function quote({pack,variant,region,quotedPrice,voucher}) {
    const items = await catalog().catch(() => null)
    if (!items) return {error:'ml_catalog'}
    const product = items.find(p => p.code === pack && p.group === variant && p.sellable && p.visibility === 'show')
    if (!product) return {error:'ml_unavailable'}
    if (product.region && product.region !== region) return {error:'ml_region'}
    if (product.price !== Number(quotedPrice)) return {error:'ml_changed'}
    const config = voucher ? await settings.findOne({_id:'melo_ml_pricing'}) : null
    const discount = config?.discount || 0
    if (voucher && (voucher !== config?.voucher || !Number.isSafeInteger(discount) || discount <= 0 ||
        product.price - discount < product.cost)) return {error:'ml_voucher'}
    return {product,discount,total:product.price-discount}
  }

  async function pay(draft) {
    const {phone,account,variant,checkoutId,nickname,voucher} = draft
    if (draft.sandbox !== melo.sandbox) return 'ml_form'
    if (!phone) return 'ml_login'
    if (typeof checkoutId !== 'string' || !/^[a-f0-9-]{36}$/.test(checkoutId)) return 'ml_form'
    const target = mobileLegendsTarget(account)
    if (!target) return 'ml_nickname'
    const {product,discount,total:price,error} = await quote(draft)
    if (error) return error
    if (price !== draft.total || product.name !== draft.name) return 'ml_changed'
    if (!melo.sandbox) {
      const balance = await melo.balance().catch(() => null)
      const funds = balance?.h2h_balance
      if (!['number','string'].includes(typeof funds) || !String(funds).trim() || !Number.isFinite(Number(funds))) return 'ml_provider'
      if (Number(funds) < product.cost) return 'ml_funds'
    }
    const alias = await aliases.findOne({ _id: phone + '@s.whatsapp.net' })
    if (!melo.sandbox && !alias?.lid) return 'ml_balance'
    const service = product.code
    const _id = orderId(phone,checkoutId)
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
          provider:'melo', meloSandbox:melo.sandbox, meloReference:_id.slice(3), subtotal:product.price, discount, voucher, total:price, region:draft.region, meloSku:service, profileId:alias?.lid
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
    if (typeof result?.id !== 'string') return false
    const status = {success:'done',failed:'failed',pending:'processing',processing:'processing'}[result.status]
    if (!['done','failed','processing'].includes(status)) return false
    const session = client.startSession()
    try {
      return await session.withTransaction(async () => {
        const order = await orders.findOne({ _id:id, provider:'melo', status:{ $in:openStatuses } }, { session })
        if (!order || result.buyer_trx_id !== (order.meloReference || id) || result.is_sandbox !== order.meloSandbox || result.sku_code !== order.meloSku) return false
        const updatedAt = new Date()
        const refundedAmount = status === 'failed' && order.paidAmount > 0 ? order.paidAmount : 0
        const fields = { status,meloTrxid:result.id,updatedAt,nextStatusAt:new Date(Date.now()+15000),meloError:null }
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
    const order = await orders.findOne({_id:id,provider:'melo'})
    if (!order) return false
    return applyStatus(id, await melo.status(order.meloReference || id))
  }

  async function reconcileNext(onlyId) {
    if (!melo.configured) return false
    const now = new Date()
    const order = await orders.findOneAndUpdate({
      ...(onlyId ? {_id:onlyId} : {}),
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
      const result = await melo.order(order.meloSku,target[1],target[2],order.meloReference || order._id,order.meloMaxPrice)
      if (!await applyStatus(order._id,result)) {
        await orders.updateOne({_id:order._id,status:'queued'},{$set:{status:'review',meloError:'invalid_response'}})
      }
    } catch (error) {
      const meloError = error.statusCode ? 'HTTP '+error.statusCode : 'network'
      await orders.updateOne({_id:order._id,status:order.status},{$set:{meloError}})
      // A timeout can mean Melo already accepted the order. Look it up
      // before the next retry, always keeping the same buyer reference.
      if (order.status === 'queued' && (!error.statusCode || error.statusCode === 409 || error.statusCode >= 500)) {
        if (await refresh(order._id).catch(()=>false)) return true
      }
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
    },5000)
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
  return { quote, orderId, checks, checkAccount, verifiedAccount, nicknameEnabled:melo.configured, sandbox:melo.sandbox, startStatusWorker, reconcileNext, refresh, setVisibility, pay, catalog, savePricing, checkoutId: randomUUID }
}
