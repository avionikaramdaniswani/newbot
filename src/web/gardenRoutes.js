import { readFile } from 'node:fs/promises'

export function registerGarden(app) {
  const files = [
    ['/garden','garden.html','text/html; charset=utf-8'],
    ['/garden/play.js','gardenPlay.js','application/javascript; charset=utf-8'],
    ['/garden/portable.js','gardenPortable.js','application/javascript; charset=utf-8'],
    ['/garden/scene.js','gardenScene.js','application/javascript; charset=utf-8'],
    ['/garden/three.module.js','../../node_modules/three/build/three.module.min.js','application/javascript; charset=utf-8'],
    ['/garden/three.core.min.js','../../node_modules/three/build/three.core.min.js','application/javascript; charset=utf-8'],
    ['/garden/game.js','gardenGame.js','application/javascript; charset=utf-8'],
    ['/garden/style.css','garden.css','text/css; charset=utf-8']
  ]
  for (const [path,file,type] of files) {
    app.get(path, async (_request,reply) => reply.type(type)
      .header('Cache-Control','no-cache')
      .header('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; base-uri 'none'; frame-ancestors 'self'")
      .send(await readFile(new URL('./'+file,import.meta.url))))
  }
}
