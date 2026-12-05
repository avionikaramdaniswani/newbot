import { shopItems } from '../core/shop.js'
import { shopPage } from './shopPage.js'

export function registerShopRoutes(app, shop) {
  const privateResponse = reply => reply.header('Cache-Control', 'no-store')
    .header('Referrer-Policy', 'no-referrer')
    .header('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
  app.get('/shop', async (request, reply) => {
    privateResponse(reply)
    const { access, tab, notice, item } = request.query
    const publicCatalog = access === undefined
    const lid = shop.identify(access)
    const profile = lid ? await shop.profile(lid) : null
    return reply.code(lid || publicCatalog ? 200 : 401).type('text/html').send(shopPage({
      access: lid ? access : '', profile, publicCatalog, collection: tab === 'collection', notice, selected: item
    }))
  })
  app.post('/shop', async (request, reply) => {
    privateResponse(reply)
    const { access, action, item } = request.body ?? {}
    const lid = shop.identify(access)
    if (!lid) return reply.code(401).send('Link Shop sudah tidak berlaku. Ketik .shop untuk link baru.')
    if (typeof item !== 'string' || !Object.hasOwn(shopItems, item) || !['buy', 'equip'].includes(action)) {
      return reply.code(400).send('Aksi atau item Shop tidak valid.')
    }
    const entry = shopItems[item]
    const changed = action === 'buy'
      ? (await shop.buy(lid, item, entry.price)).modifiedCount
      : (await shop.equip(lid, item, entry.kind)).matchedCount
    const notice = action === 'buy' ? (changed ? 'bought' : 'unavailable') : (changed ? 'equipped' : 'unowned')
    return reply.code(303).redirect('/shop?' + new URLSearchParams({
      access, tab: changed ? 'collection' : '', notice
    }))
  })
}
