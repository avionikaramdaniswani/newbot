import {readFile} from 'node:fs/promises'

export function registerTunas(app) {
  const files = {
    '/blindbox':['tunas.html','text/html; charset=utf-8'],
    '/blindbox/style.css':['tunas.css','text/css; charset=utf-8'],
    '/blindbox/play.js':['tunasPlay.js','application/javascript; charset=utf-8'],
    '/blindbox/greenhouse.webp':['tunas-home.webp','image/webp'],
    '/blindbox/stage.webp':['tunas-stage.webp','image/webp'],
    '/blindbox/art.webp':['tunas.webp','image/webp']
  }
  for(const [route,[file,type]] of Object.entries(files)) {
    app.get(route,async (_req,reply)=>reply.type(type).header('Cache-Control','no-cache')
      .header('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'self'")
      .send(await readFile(new URL('./'+file,import.meta.url))))
  }
  app.get('/garden',(_req,reply)=>reply.redirect('/blindbox',302))
}
