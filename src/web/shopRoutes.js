import { shopPage } from './shopPage.js'
import { readFile } from 'node:fs/promises'

export function registerShopRoutes(app, listFlashSales) {
  app.get('/shop/hero.webp', async (_request, reply) => reply.type('image/webp')
    .send(await readFile(new URL('./shopHero.webp', import.meta.url))))
  app.get('/shop', async (request, reply) => reply
    .header('Cache-Control', 'no-store')
    .header('Referrer-Policy', 'no-referrer')
    .header('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
    .type('text/html').send(shopPage(request.query.game, request.query.q,
      await listFlashSales())))
}
