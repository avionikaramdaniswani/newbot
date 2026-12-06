import { createHash } from 'node:crypto'
import sharp from 'sharp'

export const variantImageId = group => 'ml-image:' + createHash('sha256').update(group).digest('hex')
export const variantImageUrl = group => '/shop/variant-image/' + variantImageId(group).slice(9)

export async function saveVariantImage(settings, group, bytes) {
  const image = sharp(bytes, { limitInputPixels: 24000000 })
  const { format } = await image.metadata()
  if (!['jpeg', 'png', 'webp'].includes(format)) throw new Error('image_format')
  const data = await image.rotate().resize(320, 320, { fit: 'cover' }).webp({ quality: 85 }).toBuffer()
  await settings.updateOne({ _id: variantImageId(group) }, { $set: { data: data.toString('base64') } }, { upsert: true })
}
