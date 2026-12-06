import { randomUUID } from 'node:crypto'
import sharp from 'sharp'

const key = 'shop_banners'
export const bannerLimit = 8
const validId = id => typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id)

export function shopBanners(settings) {
  async function list() {
    const state = await settings.findOne({ _id: key }, { projection: { 'items.id': 1 } })
    return (state?.items || []).map(item => item.id)
  }
  async function read(id) {
    if (!validId(id)) return
    const state = await settings.findOne({ _id: key, 'items.id': id }, { projection: { 'items.$': 1 } })
    const data = state?.items[0]?.data
    return data && Buffer.from(data, 'base64')
  }
  async function add(bytes) {
    const image = sharp(bytes, { limitInputPixels: 24000000 })
    const meta = await image.metadata()
    if (!['jpeg','png','webp'].includes(meta.format)) throw new Error('format')
    const data = await image.rotate().resize(1200, 490, { fit: 'cover' }).webp({ quality: 82 }).toBuffer()
    await settings.updateOne({ _id: key }, { $setOnInsert: { items: [] } }, { upsert: true })
    const result = await settings.updateOne({ _id: key, ['items.' + (bannerLimit - 1)]: { $exists: false } },
      { $push: { items: { id: randomUUID(), data: data.toString('base64') } } })
    return Boolean(result.modifiedCount)
  }
  async function change(id, action) {
    if (!validId(id)) return false
    if (action === 'remove') {
      const result = await settings.updateOne({ _id: key }, { $pull: { items: { id } } })
      return Boolean(result.modifiedCount)
    }
    if (!['up','down'].includes(action)) return false
    const ids = await list()
    const from = ids.indexOf(id)
    const to = from + (action === 'up' ? -1 : 1)
    if (from < 0 || to < 0 || to >= ids.length) return false
    const positions = ids.map((_, i) => i === from ? to : i === to ? from : i)
    const result = await settings.updateOne({ _id: key, $expr: { $eq: ['$items.id', ids] } },
      [{ $set: { items: { $map: { input: positions, as: 'i', in: { $arrayElemAt: ['$items','$$i'] } } } } }])
    return Boolean(result.modifiedCount)
  }
  return { list, read, add, change }
}
