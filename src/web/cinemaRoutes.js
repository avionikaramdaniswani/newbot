import {registerDrakor} from './drakorRoutes.js'
import {createHash,randomBytes} from 'node:crypto'
import {Readable} from 'node:stream'

const base='https://indocast.site/api/filmbox/'
const fail=(status,message)=>Object.assign(new Error(message),{status})
const pathPattern=/^[\w-]{1,205}$/
const list=x=>Array.isArray(x)?x:[]
const https=x=>typeof x==='string'&&/^https:\/\//i.test(x)?x:''
function card(x){
  if(!x?.title||!pathPattern.test(x.detailPath||'')||x.isAdult===true||x.adult===true)return
  return {slug:x.detailPath,title:String(x.title),poster:https(x.cover_url||x.cover?.url||x.cover||x.poster),
    year:String(x.releaseDate||'').slice(0,4),type:Number(x.subjectType)===1?'Film':'Serial',
    rating:Number(x.rating||x.imdbRatingValue)||0,genres:String(x.genre||'').split(',').map(s=>s.trim()).filter(Boolean)}
}
function landing(data){
  const groups=new Map()
  for(const row of list(data.content_sections)){
    const id=String(row?.section_id||'')
    if(!pathPattern.test(id)||!row.section_title)continue
    const group=groups.get(id)||{id,name:String(row.section_title),items:new Map()}
    for(const x of list(row.items)){
      const item=card(x)
      if(item&&!x.is_live_sport)group.items.set(item.slug,item)
    }
    if(group.items.size)groups.set(id,group)
  }
  const sections=Array.from(groups.values(),g=>({...g,items:[...g.items.values()]}))
  const featured=catalog(list(data.hero_banners))
  if(!featured.length&&!sections.length)throw fail(502,'Beranda Filmbox belum tersedia.')
  return {data:{featured,sections}}
}
function catalog(data){
  const found=new Map()
  function visit(x){
    if(!x||typeof x!=='object')return
    const item=card(x.subject||x)
    if(item)found.set(item.slug,item)
    else for(const value of Object.values(x))visit(value)
  }
  visit(data)
  return [...found.values()]
}
function results(d){
  const data=catalog(d)
  return {data,pagination:{has_next:d.pager?.hasMore??(data.length>=24)}}
}
function details(data,slug){
  const x=data.subject||data.subjectDetail||data
  const item=card({...x,detailPath:slug})
  if(!item||!/^\d+$/.test(x.subjectId||''))throw fail(502,'Detail Filmbox belum tersedia.')
  const episodes=[]
  const add=(se,ep,num)=>episodes.push({slug:slug+'-s'+se+'e'+ep,num,se,ep})
  if(item.type==='Film')add(0,0,'Film')
  else{
    const seasons=list(x.seasons_list||data.resource?.seasons||data.seasons||x.seasons)
    for(const season of seasons.length?seasons:[data.resource||data]){
      const se=Number(season.se??season.season??1)
      const count=Number(season.total_episodes??season.maxEp??season.totalEpisodes??season.episodeCount??x.totalEpisodes??x.totalEpisode??list(season.episodes).length)
      if(!Number.isInteger(se)||se<0||se>999||!Number.isInteger(count)||count<1||episodes.length+count>3000)continue
      const numbers=list(season.episodes).map(Number).filter(n=>Number.isInteger(n)&&n>0&&n<=9999)
      const available=numbers.length?new Set(numbers):Array.from({length:count},(_,i)=>i+1)
      for(const ep of available)add(se,ep,seasons.length>1?'S'+se+' E'+ep:ep)
    }
  }
  return {...item,subjectId:String(x.subjectId),synopsis:x.description||x.synopsis||'',episodes}
}
function media(data){
  const sources=[],tracks=[],seen=new Set()
  const proxy=url=>/^https:\/\/indocast\.site\/api\/proxy\?/.test(url)?url:''
  if(data.vid_url||data.vid_url_proxy){
    const variants=[...list(data.hls),{url:data.vid_url,url_proxy:data.vid_url_proxy,resolutions:data.quality}]
    for(const variant of variants){
      const direct=https(variant.url)
      const url=proxy(variant.url_proxy)||(direct===data.vid_url&&proxy(data.vid_url_proxy))||direct
      if(!url||seen.has(url)||direct&&seen.has(direct))continue
      const quality=String(variant.resolutions||data.quality||'Otomatis')
      const type=/m3u8/i.test(direct)||/^hls$/i.test(data.format)?'hls':'mp4'
      sources.push({url,label:/^\d+$/.test(quality)?quality+'p':quality,type,
        ...(direct&&url!==direct&&type==='mp4'?{backup:direct}:{})})
      seen.add(url)
      if(direct)seen.add(direct)
    }
    const sub=list(data.subtitles).find(t=>['in_id','id','id_id'].includes(t.lang||t.id))
    const url=proxy(sub?.url_proxy)||proxy(data.sub_url_proxy)||https(sub?.url)||https(data.sub_url)
    if(url)tracks.push({url,label:'Indonesia',id:true})
    if(sources.length){
      const order=['480p','360p','720p']
      sources.sort((a,b)=>order.indexOf(a.label)-order.indexOf(b.label))
      return {sources,tracks}
    }
  }
  function visit(x,sub=false){
    if(!x||typeof x!=='object')return
    const url=https(x.url||x.playUrl||x.streamUrl||x.videoUrl||x.subtitleUrl||x.file||x.src)
    if(url&&!seen.has(url)){
      if(sub||/\.(srt|vtt)(\?|$)/i.test(url)){
        const label=String(x.lanName||x.language||x.label||x.lan||x.lang||'Subtitle')
        tracks.push({url,label,id:[label,x.lan,x.lang,x.language].some(v=>/indonesia|^(id|in)(_|-|$)/i.test(v))})
        seen.add(url)
      }else if(x.playUrl||x.streamUrl||x.videoUrl||x.resolutions||x.quality||/\.(mp4|webm|m3u8)(\?|$)/i.test(url)||x.resolution){
        const label=String(x.resolutions||x.resolution||x.quality||'Otomatis')
        sources.push({url,label:/^\d+$/.test(label)?label+'p':label,type:/m3u8|hls/i.test(url+' '+x.type)?'hls':'mp4'})
        seen.add(url)
      }
    }
    for(const [key,value] of Object.entries(x))visit(value,sub||/subtitle|caption|track/i.test(key))
  }
  visit(data)
  if(!sources.length)throw fail(502,'Video belum tersedia dari Filmbox.')
  return {sources,tracks}
}
export async function registerCinema(app,{db,request=fetch,key=process.env.INDOCAST_API_KEY}={}){
  // Indocast may buffer an open-ended range. Request a bounded chunk for fast startup and seeking.
  const tickets=new Map()
  function playback(source){
    if(source.type!=='mp4'||!source.url.startsWith('https://indocast.site/api/proxy?'))return source
    const id=randomBytes(20).toString('hex')
    if(tickets.size>=3000)tickets.delete(tickets.keys().next().value)
    tickets.set(id,{url:source.url,until:Date.now()+4*3600000})
    return {...source,url:'/cinema/media/'+id,backup:source.url}
  }
  app.get('/cinema/media/:id',async(req,reply)=>{
    const ticket=tickets.get(req.params.id)
    if(!ticket||ticket.until<Date.now())return reply.code(404).send()
    if(req.headers['sec-fetch-site']==='cross-site')return reply.code(403).send()
    const match=/^bytes=(\d{1,14})-(\d{0,14})$/.exec(req.headers.range||'bytes=0-')
    if(!match)return reply.code(416).send()
    const start=Number(match[1]),end=Math.min(start+1048575,Number(match[2]||Infinity))
    if(end<start)return reply.code(416).send()
    try{
      const res=await request(ticket.url,{headers:{Range:'bytes='+start+'-'+end},redirect:'error',signal:AbortSignal.timeout(25000)})
      const range=res.headers.get('content-range')||''
      const parts=/^bytes (\d+)-(\d+)\/(\d+)$/.exec(range)
      if(res.status!==206||!parts||Number(parts[1])!==start||Number(parts[2])>end||!res.headers.get('content-type')?.startsWith('video/')){
        await res.body?.cancel()
        return reply.code(502).send()
      }
      return reply.code(206).type('video/mp4').header('Accept-Ranges','bytes').header('Content-Range',range)
        .header('Content-Length',Number(parts[2])-start+1).header('Cache-Control','private, no-store').send(Readable.fromWeb(res.body))
    }catch{return reply.code(502).send()}
  })
  const store=db?.collection('cinema_catalog')
  if(store)await store.createIndex({expires:1},{expireAfterSeconds:0})
  const cache=new Map(),pending=new Map()
  let blockedUntil=0
  async function load(endpoint,params,normalize,ttl){
    const id=createHash('sha256').update(JSON.stringify([endpoint==='details'?'v3':'v2',endpoint,params])).digest('hex')
    if(pending.has(id))return pending.get(id)
    async function run(){
      const persist=store&&endpoint!=='getplay'
      const prior=cache.get(id)||(persist&&await store.findOne({_id:id}))
      if(prior?.fresh>Date.now())return prior.value
      try{
        if(!key?.trim())throw fail(503,'Kunci Indocast belum diatur di server.')
        if(Date.now()<blockedUntil)throw fail(429,'Kuota Filmbox habis. Coba lagi nanti.')
        const search=endpoint==='search'
        const url=base+endpoint+(search||!Object.keys(params).length?'':'?'+new URLSearchParams(params))
        const res=await request(url,{redirect:'error',signal:AbortSignal.timeout(endpoint==='home'?18000:9500),
          headers:{'x-api-key':key.trim(),'Content-Type':'application/json',Accept:'application/json'},
          ...(search?{method:'POST',body:JSON.stringify(params)}:{})})
        if(res.status===429){
          blockedUntil=Date.now()+Math.min(3600,Number(res.headers.get('retry-after'))||300)*1000
          throw fail(429,'Kuota Filmbox habis. Coba lagi nanti.')
        }
        if(!res.ok)throw fail(502,'Filmbox tidak dapat melayani permintaan ini.')
        const result=await res.json()
        if(!result.data)throw fail(502,'Data Filmbox tidak tersedia.')
        const value=normalize(result.data)
        const row={value,fresh:Date.now()+ttl,expires:new Date(Date.now()+7*86400000)}
        if(persist)await store.updateOne({_id:id},{$set:row},{upsert:true})
        if(cache.size>=200)cache.delete(cache.keys().next().value)
        cache.set(id,row)
        return value
      }catch(err){
        if(endpoint!=='getplay'&&prior?.expires>Date.now())return {...prior.value,stale:true}
        throw err
      }
    }
    pending.set(id,run().finally(()=>pending.delete(id)))
    return pending.get(id)
  }
  const detail=slug=>load('details',{detailPath:slug},d=>({data:details(d,slug)}),86400000)
  async function cinema({query},reply){
    reply.header('Cache-Control','no-store')
    const {path,page='1',q=''}=query
    try{
      if(typeof path!=='string'||typeof page!=='string'||!(/^[1-9]\d{0,2}$/).test(page)||typeof q!=='string'||q.length>100)throw fail(400,'Permintaan tidak valid.')
      if(path==='genres')return {data:[]}
      if(path==='home')return await load('home',{},landing,3600000)
      if(['all','movie','search','search-movie'].includes(path)){
        const search=path.startsWith('search')
        if(search&&!q.trim())throw fail(400,'Masukkan judul.')
        const endpoint=search?'search':path==='movie'?'movie/trending':'trending'
        const params={page,perPage:'24'}
        if(search)Object.assign(params,{keyword:q.trim(),subjectType:path==='search-movie'?'1':'2'})
        return await load(endpoint,params,results,21600000)
      }
      if(path.startsWith('detail/')&&pathPattern.test(path.slice(7)))return await detail(path.slice(7))
      const match=/^episode\/([\w-]{1,205})-s(\d{1,3})e(\d{1,4})$/.exec(path)
      if(!match)throw fail(400,'Judul tidak valid.')
      const {data:show}=await detail(match[1])
      const episodes=show.episodes,i=episodes.findIndex(e=>e.slug===path.slice(8))
      if(i<0)throw fail(404,'Episode belum tersedia.')
      const {se,ep,num}=episodes[i]
      const streams=await load('getplay',{subjectId:show.subjectId,detailPath:show.slug,se,ep,lang:'in_id'},media,90000)
      return {data:{...streams,sources:streams.sources.map(playback),anime:show,anime_slug:show.slug,anime_title:show.title,episode:num,
        title:show.title+(ep?' · Episode '+num:''),episode_list:episodes,prev_episode:episodes[i-1]?.slug,next_episode:episodes[i+1]?.slug}}
    }catch(err){
      const known=[400,404,429,502,503].includes(err.status)
      return reply.code(known?err.status:502).send({error:known?err.message:'Filmbox belum dapat dihubungi.'})
    }
  }
  app.get('/cinema/api',cinema)
  registerDrakor(app,{
    request,key,cinema,store,
    search:keyword=>load('search',{page:'1',perPage:'24',keyword,subjectType:'2'},results,21600000),
    home:()=>load('home',{},landing,3600000)
  })
}
