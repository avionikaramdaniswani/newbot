import {createHash} from 'node:crypto'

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
function details(data,slug){
  const x=data.subject||data.subjectDetail||data
  const item=card({...x,detailPath:slug})
  if(!item||!/^\d+$/.test(x.subjectId||''))throw fail(502,'Detail Filmbox belum tersedia.')
  const episodes=[]
  const add=(se,ep,num)=>episodes.push({slug:slug+'-s'+se+'e'+ep,num,se,ep})
  if(item.type==='Film')add(0,0,'Film')
  else{
    const seasons=list(data.resource?.seasons||data.seasons||x.seasons)
    for(const season of seasons.length?seasons:[data.resource||data]){
      const se=Number(season.se??season.season??1)
      const count=Number(season.maxEp??season.totalEpisodes??season.episodeCount??x.totalEpisodes??x.totalEpisode??list(season.episodes).length)
      if(!Number.isInteger(se)||se<0||se>999||!Number.isInteger(count)||count<1||episodes.length+count>3000)continue
      for(let ep=1;ep<=count;ep++)add(se,ep,seasons.length>1?'S'+se+' E'+ep:ep)
    }
  }
  return {...item,subjectId:String(x.subjectId),synopsis:x.description||x.synopsis||'',episodes}
}
function media(data){
  const sources=[],tracks=[],seen=new Set()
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
  const store=db?.collection('cinema_catalog')
  if(store)await store.createIndex({expires:1},{expireAfterSeconds:0})
  const cache=new Map(),pending=new Map()
  let blockedUntil=0
  async function load(endpoint,params,normalize,ttl){
    const id=createHash('sha256').update(JSON.stringify(['v2',endpoint,params])).digest('hex')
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
  app.get('/cinema/api',async({query},reply)=>{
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
        return await load(endpoint,params,d=>{
          const data=catalog(d)
          return {data,pagination:{has_next:d.pager?.hasMore??(data.length>=24)}}
        },21600000)
      }
      if(path.startsWith('detail/')&&pathPattern.test(path.slice(7)))return await detail(path.slice(7))
      const match=/^episode\/([\w-]{1,205})-s(\d{1,3})e(\d{1,4})$/.exec(path)
      if(!match)throw fail(400,'Judul tidak valid.')
      const {data:show}=await detail(match[1])
      const episodes=show.episodes,i=episodes.findIndex(e=>e.slug===path.slice(8))
      if(i<0)throw fail(404,'Episode belum tersedia.')
      const {se,ep,num}=episodes[i]
      const streams=await load('getplay',{subjectId:show.subjectId,detailPath:show.slug,se,ep,lang:'in_id'},media,90000)
      return {data:{...streams,anime:show,anime_slug:show.slug,anime_title:show.title,episode:num,
        title:show.title+(ep?' · Episode '+num:''),episode_list:episodes,prev_episode:episodes[i-1]?.slug,next_episode:episodes[i+1]?.slug}}
    }catch(err){
      const known=[400,404,429,502,503].includes(err.status)
      return reply.code(known?err.status:502).send({error:known?err.message:'Filmbox belum dapat dihubungi.'})
    }
  })
}
