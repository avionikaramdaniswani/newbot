import { createHash, randomUUID } from 'node:crypto'
import { createVipayment, mobileLegendsTarget } from './vipayment.js'

export function createMlCheckout(client, db, env = process.env, vip = createVipayment(env)) {
  const orders = db.collection('shop_topup_requests')
  const profiles = db.collection('profiles')
  const aliases = db.collection('profile_aliases')
  const settings = db.collection('settings')
  let cached
  async function catalog() {
    const config = await settings.findOne({ _id:'vip_ml_pricing' })
    if (!vip.configured) throw new Error('vip_credentials')
    if (!cached || cached.until < Date.now()) {
      const result = await vip.services()
      if (result.result !== true || !Array.isArray(result.data)) throw new Error('vip_rejected')
      cached = { until:Date.now()+30000, items:result.data }
    }
    const visibilityKey = { _id: 'vip_ml_visibility' }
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
      const cost = Number(item.price?.[config?.tier || 'basic'])
      if (!/^Mobile Legends\b/i.test(item.game?.trim()) || typeof item.name !== 'string'
        || !/^[a-z0-9_-]{1,64}$/i.test(item.code)) return []
      const hasCost = Number.isSafeInteger(cost) && cost > 0
      const needsOtherFlow = /\b(?:gift|joki|(?:via|by)\s+login|account|akun)\b/i.test(item.game + ' ' + item.name)
      const custom = config?.custom?.find(entry => entry.code === item.code)?.price
      const price = hasCost ? custom ?? Math.ceil(cost * (1 + (config?.margin ?? 0)/100)) : null
      const visibilityStatus = (Object.hasOwn(visibility?.overrides || {}, item.code) ? visibility.overrides[item.code] : undefined) ?? (baseline.has(item.code) ? 'show' : 'review')
      return [{ visibility:visibilityStatus, code:item.code, name:item.name, group:item.game, cost:hasCost ? cost : null, price, sellable:Boolean(config) && item.status === 'available' && hasCost && price >= cost && !needsOtherFlow }]
    })
  }

  async function savePricing(body) {
    const { tier, margin } = body
    if (!['basic','premium','special'].includes(tier) || margin === '' || !Number.isFinite(Number(margin))
      || Number(margin) < 0 || Number(margin) > 1000) return false
    const previous = await settings.findOne({ _id:'vip_ml_pricing' })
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
    await settings.updateOne({ _id:'vip_ml_pricing' }, { $set:body.variant ? {custom} : {tier,margin:Number(margin),custom} }, {upsert:true})
    return true
  }

  const checks = db.collection('shop_access')
  async function checkAccount(account, variant) {
    const target = mobileLegendsTarget(account)
    if (!target || !vip.nicknameEnabled) return
    const result = await vip.nickname(target[1], target[2])
    if (result.result !== true || typeof result.data !== 'string' || !result.data.trim()) return
    const token = randomUUID()
    await checks.insertOne({ _id:'nickname:' + token, account, variant,
      nickname:result.data.trim().slice(0,80), expires:new Date(Date.now()+900000) })
    return token
  }
  async function verifiedAccount(token, variant) {
    if (!/^[a-f0-9-]{36}$/.test(token)) return
    return checks.findOne({ _id:'nickname:' + token, variant, expires:{ $gt:new Date() } })
  }

  async function pay({ phone, pack, account, variant, checkoutId, quotedPrice }) {
    if (!phone) return 'ml_login'
    if (typeof checkoutId !== 'string' || !/^[a-f0-9-]{36}$/.test(checkoutId)) return 'ml_unavailable'
    const target = mobileLegendsTarget(account)
    const product = (await catalog().catch(() => [])).find(item => item.code === pack && item.group === variant && item.sellable && item.visibility === 'show')
    const price = product?.price
    if (price && price !== Number(quotedPrice)) return 'ml_changed'
    if (!price || !target) return 'ml_unavailable'
    const alias = await aliases.findOne({ _id: phone + '@s.whatsapp.net' })
    if (!alias?.lid) return 'ml_balance'
    const service = product.code
    const _id = 'ml:' + createHash('sha256').update(phone + ':' + checkoutId).digest('hex')
    const session = client.startSession()
    let outcome
    try {
      outcome = await session.withTransaction(async () => {
        if (await orders.findOne({ _id }, { session })) return 'ml_existing'
        const debit = await profiles.updateOne({ _id: alias.lid, saldo: { $gte: price } }, { $inc: { saldo: -price } }, { session })
        if (!debit.modifiedCount) return 'ml_balance'
        await orders.insertOne({
          _id, game: 'ml', pack: product.name, account, phone, verified: true, createdAt: new Date(),
          status: 'review', paidAmount: price, paidWith: 'saldo', vipService: service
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

    let result
    try {
      result = await vip.order(service, target[1], target[2])
    } catch {
      return 'ml_review'
    }
    const trxid = result?.data?.trxid
    if (typeof trxid !== 'string' || !trxid) return 'ml_review'
    await orders.updateOne({ _id, status: 'review' }, {
      $set: { status: 'processing', vipTrxid: trxid, updatedAt: new Date() }
    })
    return 'ml_processing'
  }

  async function setVisibility(codes, status, variant) {
    if (!['show','hide','review'].includes(status) || !codes.length || codes.length > 1000) return false
    const allowed = new Set((await catalog()).filter(item => item.group === variant).map(item => item.code))
    if (!codes.every(code => /^[a-z0-9_-]{1,64}$/i.test(code) && allowed.has(code))) return false
    await settings.updateOne({ _id:'vip_ml_visibility' }, {
      $set: Object.fromEntries(codes.map(code => ['overrides.'+code,status]))
    })
    return true
  }
  return { checkAccount, verifiedAccount, nicknameEnabled:vip.nicknameEnabled, setVisibility, pay, catalog, savePricing, checkoutId: randomUUID }
}
