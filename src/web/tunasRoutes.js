import {readFile} from 'node:fs/promises'

export function registerTunas(app) {
  const files = {
    '/blindbox':['tunas.html','text/html; charset=utf-8'],
    '/blindbox/style.css':['tunas.css','text/css; charset=utf-8'],
    '/blindbox/play.js':['tunasPlay.js','application/javascript; charset=utf-8'],
    '/blindbox/greenhouse.webp':['tunas-home.webp','image/webp'],
    '/blindbox/canopy.webp':['tunas-canopy.webp','image/webp'],
    '/blindbox/house.webp':['tunas-house.webp','image/webp'],
    '/blindbox/plant.webp':['tunas-plant.webp','image/webp'],
    '/blindbox/book.webp':['tunas-book.webp','image/webp'],
    '/blindbox/key.webp':['tunas-key.webp','image/webp'],
    '/blindbox/parcel.webp':['tunas-parcel.webp','image/webp'],
    '/blindbox/unbox.webp':['tunas-unbox.webp','image/webp'],
    '/blindbox/art.webp':['tunas.webp','image/webp']
  }
  for(const [route,[file,type]] of Object.entries(files)) {
    app.get(route,async (_req,reply)=>reply.type(type).header('Cache-Control',route==='/blindbox'?'no-store':'no-cache')
      .header('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'self'")
      .send(await readFile(new URL('./'+file,import.meta.url))))
  }
  app.get('/garden',(_req,reply)=>reply.redirect('/blindbox',302))
}
