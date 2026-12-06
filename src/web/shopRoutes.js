import { shopPage } from './shopPage.js'

export function registerShopRoutes(app) {
  app.get('/shop', async (request, reply) => reply
    .header('Cache-Control', 'no-store')
    .header('Referrer-Policy', 'no-referrer')
    .header('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
    .type('text/html').send(shopPage(request.query.game, request.query.q)))
}
