import { createHash, randomBytes, randomInt } from 'node:crypto'

const digest = value => createHash('sha256').update(value).digest('hex')
const token = () => randomBytes(32).toString('hex')
export function normalizePhone(value) {
  const digits = String(value ?? '').trim().replace(/[ ()-]/g, '').replace(/^\+/, '').replace(/^0/, '62')
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : ''
}

export function createShopAccess(db, getSocket, purpose='shop') {
  const records = db.collection(purpose+'_access')
  const orders = db.collection('shop_topup_requests')
  const init = () => records.createIndex({ expires: 1 }, { expireAfterSeconds: 0 })
  async function quota(key, limit, period) {
    const window = Math.floor(Date.now() / period)
    const record = await records.findOneAndUpdate({ _id: 'limit:' + key + ':' + window }, {
      $inc: { count: 1 }, $setOnInsert: { expires: new Date((window + 1) * period) }
    }, { upsert: true, returnDocument: 'after' })
    return record.count <= limit
  }
  async function issue(phone, client) {
    const socket = getSocket()
    if (!socket) return { error: 'Bot sedang offline. Coba lagi nanti.' }
    if (!await quota('ip:' + client, 12, 600000) || !await quota(phone, 1, 60000)
      || !await quota('hour:' + phone, 5, 3600000) || !await quota('all', 120, 600000)) {
      return { error: 'Permintaan kode terlalu sering. Coba lagi nanti.' }
    }
    const challenge = token()
    const code = String(randomInt(1000000)).padStart(6, '0')
    const _id = 'otp:' + digest(challenge)
    await records.insertOne({ _id, phone, proof: digest(challenge + code), attempts: 0, expires: new Date(Date.now() + 300000) })
    try {
      await socket.sendMessage(phone + '@s.whatsapp.net', { text: 'Kode masuk ' + (purpose==='watch'?'NoMercy Account Center':'SeaBot Shop') + ': ' + code + '\nBerlaku 5 menit. Masukkan hanya di halaman Profil. Rahasiakan kode ini.' })
    } catch {
      await records.deleteOne({ _id })
      return { error: 'Kode belum terkirim. Periksa nomor dan coba lagi nanti.' }
    }
    return { challenge }
  }
  async function verify(challenge, code) {
    if (!challenge || !/^\d{6}$/.test(code)) return
    const filter = { _id: 'otp:' + digest(challenge), expires: { $gt: new Date() }, attempts: { $lt: 5 } }
    const record = await records.findOneAndDelete({ ...filter, proof: digest(challenge + code) })
    if (!record) {
      await records.updateOne(filter, { $inc: { attempts: 1 } })
      return
    }
    const session = token()
    await records.insertOne({ _id: 'session:' + digest(session), phone: record.phone, expires: new Date(Date.now() + 7 * 86400000) })
    return session
  }
  async function identity(session) {
    if (!session) return
    return (await records.findOne({ _id: 'session:' + digest(session), expires: { $gt: new Date() } }))?.phone
  }
  async function profile(phone) {
    const alias = await db.collection('profile_aliases').findOne({ _id: phone + '@s.whatsapp.net' })
    return alias && db.collection('profiles').findOne({ _id: alias.lid })
  }
  return { init, issue, verify, identity, profile, orders, quota,
    logout: session => records.deleteOne({ _id: 'session:' + digest(session) }) }
}
