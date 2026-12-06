import { createHash, randomUUID } from 'node:crypto'
import { createVipayment, mobileLegendsTarget } from './vipayment.js'

export function createMlCheckout(client, db, env = process.env, vip = createVipayment(env)) {
  const orders = db.collection('shop_topup_requests')
  const profiles = db.collection('profiles')
  const aliases = db.collection('profile_aliases')
  const prices = JSON.parse(env.VIPAYMENT_ML_PRICES || '{}')
  const priceFor = pack => {
    const price = Number(prices[pack])
    return vip.configured && vip.service(pack) && Number.isSafeInteger(price) && price > 0 ? price : 0
  }

  async function pay({ phone, pack, account, checkoutId }) {
    if (!phone) return 'ml_login'
    if (typeof checkoutId !== 'string' || !/^[a-f0-9-]{36}$/.test(checkoutId)) return 'ml_unavailable'
    const target = mobileLegendsTarget(account)
    const price = priceFor(pack)
    if (!price || !target) return 'ml_unavailable'
    const alias = await aliases.findOne({ _id: phone + '@s.whatsapp.net' })
    if (!alias?.lid) return 'ml_balance'
    const service = vip.service(pack)
    const _id = 'ml:' + createHash('sha256').update(phone + ':' + checkoutId).digest('hex')
    const session = client.startSession()
    let outcome
    try {
      outcome = await session.withTransaction(async () => {
        if (await orders.findOne({ _id }, { session })) return 'ml_existing'
        const debit = await profiles.updateOne({ _id: alias.lid, saldo: { $gte: price } }, { $inc: { saldo: -price } }, { session })
        if (!debit.modifiedCount) return 'ml_balance'
        await orders.insertOne({
          _id, game: 'ml', pack, account, phone, verified: true, createdAt: new Date(),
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

  return { pay, priceFor, checkoutId: randomUUID }
}
