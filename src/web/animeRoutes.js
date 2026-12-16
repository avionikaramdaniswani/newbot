import {readFile} from 'node:fs/promises'

const base='https://www.sankavollerei.web.id/anime/animekompi/'
const paths=/^(home|terbaru|movie|donghua|live-action|tokusatsu|upcoming|schedule|search|genres|order\/popular|(?:genre|detail|episode)\/[a-zA-Z0-9_-]{1,240})$/
export function registerAnime(app,request=fetch){
  const cache=new Map(), pending=new Map()
  const policy="default-src 'none'; script-src 'self'; style-src 'self'; img-src https:; frame-src https:; media-src https:; connect-src 'self' https://www.sankavollerei.web.id; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
  for(const [path,file,type] of [['','index.html','text/html'],['/app.js','app.js','text/javascript'],['/style.css','style.css','text/css']]){
    app.get('/anime'+path,async (_,reply)=>reply.type(type+'; charset=utf-8')
      .header('Cache-Control','no-cache').header('Referrer-Policy','no-referrer')
      .header('Content-Security-Policy',policy)
      .send(await readFile(new URL('./anime/'+file,import.meta.url))))
  }
  app.get('/anime/api',async ({query},reply)=>{
    const {path,page='1',q=''}=query
    if(typeof path!=='string'||!paths.test(path)||typeof page!=='string'||!/^\d{1,4}$/.test(page)||Number(page)<1||
      typeof q!=='string'||q.length>100||(path==='search'&&!q.trim())) return reply.code(400).send({error:'Permintaan tidak valid'})
    const url=new URL(path,base)
    if(path==='search') url.searchParams.set('q',q.trim())
    if(page!=='1') url.searchParams.set('page',page)
    const key=url.href, saved=cache.get(key)
    if(saved?.until>Date.now()) return saved.body
    if(!pending.has(key)){
      if(pending.size>=24) return reply.code(503).send({error:'Sibuk'})
      pending.set(key,(async()=>{
        const res=await request(url,{signal:AbortSignal.timeout(10000),redirect:'error',headers:{Accept:'application/json'}})
        if(!res.ok) throw Error('upstream')
        const json=await res.json()
        if(json.status==='error'||!json.data) throw Error('format')
        const body={data:json.data,pagination:json.pagination}
        if(!path.startsWith('episode/') && JSON.stringify(body).length<300000){
          if(cache.size>=80) cache.delete(cache.keys().next().value)
          cache.set(key,{body,until:Date.now()+180000})
        }
        return body
      })().finally(()=>pending.delete(key)))
    }
    try {return await pending.get(key)}
    catch {
      if(saved && saved.until>Date.now()-1800000) return {...saved.body,stale:true}
      return reply.code(502).send({error:'Sumber tidak merespons'})
    }
  })
}
