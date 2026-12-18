import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {Readable} from 'node:stream'

const base='https://www.sankavollerei.web.id/anime/animekompi/'
const paths=/^(home|terbaru|movie|donghua|live-action|tokusatsu|upcoming|schedule|search|genres|order\/popular|(?:genre|detail|episode)\/[a-zA-Z0-9_-]{1,240})$/
export function registerAnime(app,request=fetch){
  const cache=new Map(), pending=new Map()
  const failures=new Map()
  const policy="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' https: data:; frame-src https:; media-src 'self' https:; connect-src 'self' https://www.sankavollerei.web.id; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
  const read=file=>readFileSync(new URL('./anime/'+file,import.meta.url),'utf8')
  let html=read('index.html')
  function serve(path,type,body,immutable=false){
    app.get(path,async (_,reply)=>reply.type(type+'; charset=utf-8')
      .header('Cache-Control',immutable?'public, max-age=31536000, immutable':'no-store').header('Referrer-Policy','no-referrer')
      .header('Content-Security-Policy',['/cinema','/drakor'].includes(path)?policy.replace('media-src ','media-src blob: ').replace('connect-src \'self\'','connect-src \'self\' blob: https://indocast.site https://*.hakunaymatata.com'):policy)
      .send(body))
  }
  for(const [file,type] of [['app.js','text/javascript'],['style.css','text/css']]){
    const body=read(file)
    const hash=createHash('sha256').update(body).digest('hex').slice(0,16)
    const path='/anime/'+hash+'/'+file
    html=html.replace('/anime/'+file,path)
    serve('/anime/'+file,type,body)
    serve(path,type,body,true)
  }
  serve('/anime/mution.svg','image/svg+xml',read('mution.svg'))
  serve('/app','text/html',read('hub.html'))
  serve('/app/hub.css','text/css',read('hub.css'))
  serve('/app/hub.js','text/javascript',read('hub.js'))
  serve('/anime','text/html',html)
  serve('/drama','text/html',html.replace('<html lang="id">','<html lang="id" data-app="drama">')
    .replace('Mutionime','MuDrama').replace('</em>tionime','</em>Drama').replace('Cari anime','Cari drama').replace('Cari judul anime','Cari judul drama'))
  serve('/drakor','text/html',html.replace('<html lang="id">','<html lang="id" data-app="drakor">')
    .replace('Mutionime','MutionK').replace('</em>tionime','</em>tionK').replace('Cari anime','Cari drakor').replace('Cari judul anime','Cari drama Korea'))
  serve('/cinema','text/html',html.replace('<html lang="id">','<html lang="id" data-app="cinema">')
    .replace('Mutionime','Mutionema').replace('</em>tionime','</em>tionema').replace('Cari anime','Cari film dan serial').replace('Cari judul anime','Cari film atau serial'))
  serve('/cinema/hls.mjs','text/javascript',readFileSync(new URL(import.meta.resolve('hls.js')),'utf8'))
  for(const frame of ['luna','koi','bloom']){
    const svg=read(frame+'.svg')
    app.get('/anime/frames/'+frame+'.svg',async(_,reply)=>reply.type('image/svg+xml')
      .header('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'")
      .header('Cache-Control','public, max-age=3600').send(svg))
  }
  // Only relay files listed by the episode API. Clients cannot supply an upstream URL.
  const files=new Map()
  let streams=0
  function registerFiles(data){
    const list=x=>Array.isArray(x)?x:[]
    const items=[...list(data.mirrors),...list(data.sources),{url:data.default_iframe},
      ...list(data.downloads).filter(d=>d?.format==='MP4').flatMap(d=>list(d.links))]
    for(const item of items){
      const id=typeof item?.url==='string'&&item.url.match(/^https:\/\/pixeldrain\.com\/u\/([A-Za-z0-9_-]{1,80})(?:[?#/]|$)/)?.[1]
      if(!id)continue
      files.delete(id)
      if(files.size>=5000)files.delete(files.keys().next().value)
      files.set(id,Date.now()+6*3600000)
    }
  }
  app.get('/anime/media/:id',async(req,reply)=>{
    const {id}=req.params
    reply.header('Cache-Control','private, no-store').header('Cross-Origin-Resource-Policy','same-origin')
    const fail=status=>reply.code(status).send()
    if(!(files.get(id)>Date.now()))return fail(404)
    if(req.headers['sec-fetch-site']==='cross-site')return fail(403)
    const range=req.headers.range
    if(range&&!/^bytes=(?:\d{1,15}-\d{0,15}|-\d{1,15})$/.test(range))return fail(416)
    if(streams>=32)return fail(503)
    const stop=new AbortController()
    streams++
    reply.raw.once('close',()=>{streams--;stop.abort()})
    const timer=setTimeout(()=>stop.abort(),12000)
    try{
      const res=await request('https://pixeldrain.com/api/file/'+id,{
        method:req.method,signal:stop.signal,redirect:'error',
        headers:{'Accept-Encoding':'identity',...(range?{Range:range}:{})}
      })
      const type=res.headers.get('content-type')?.split(';')[0]
      if(![200,206].includes(res.status)||type!=='video/mp4'||(range&&res.status!==206)){
        await res.body?.cancel()
        return fail(res.status===416?416:res.status===429?429:502)
      }
      for(const header of ['content-length','content-range','accept-ranges']){
        const value=res.headers.get(header)
        if(value)reply.header(header,value)
      }
      return reply.code(res.status).type(type).send(res.body?Readable.fromWeb(res.body):undefined)
    }catch{return fail(502)}
    finally{clearTimeout(timer)}
  })
  app.get('/anime/api',async ({query},reply)=>{
    const {path,page='1',q=''}=query
    if(typeof path!=='string'||!paths.test(path)||typeof page!=='string'||!/^\d{1,4}$/.test(page)||Number(page)<1||
      typeof q!=='string'||q.length>100||(path==='search'&&!q.trim())) return reply.code(400).send({error:'Permintaan tidak valid'})
    const url=new URL(path,base)
    if(path==='search') url.searchParams.set('q',q.trim())
    if(page!=='1') url.searchParams.set('page',page)
    const key=url.href, saved=cache.get(key)
    if(saved?.until>Date.now()) return saved.body
    const backup=saved&&saved.until>Date.now()-86400000?{...saved.body,stale:true}:null
    const unavailable=()=>backup||reply.code(503).header('Retry-After','15').send({error:'Sumber tidak merespons'})
    if(failures.get(key)>Date.now())return unavailable()
    if(!pending.has(key)){
      if(pending.size>=24)return unavailable()
      pending.set(key,(async()=>{
        const res=await request(url,{signal:AbortSignal.timeout(path.startsWith('episode/')?9500:6500),redirect:'error',headers:{Accept:'application/json'}})
        if(!res.ok) throw Error('upstream')
        const json=await res.json()
        if(json.status==='error'||!json.data) throw Error('format')
        const body={data:json.data,pagination:json.pagination}
        if(path.startsWith('episode/'))registerFiles(json.data)
        if(!path.startsWith('episode/') && JSON.stringify(body).length<300000){
          if(cache.size>=80) cache.delete(cache.keys().next().value)
          cache.set(key,{body,until:Date.now()+180000})
        }
        return body
      })().catch(error=>{
        if(failures.size>=80)failures.delete(failures.keys().next().value)
        failures.set(key,Date.now()+15000)
        throw error
      }).finally(()=>pending.delete(key)))
    }
    if(backup){
      pending.get(key).catch(()=>{})
      return backup
    }
    try {return await pending.get(key)}
    catch {
      return reply.code(502).send({error:'Sumber tidak merespons'})
    }
  })
}
