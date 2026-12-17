const base='https://apishort.com/v1/melolo/api/'
const topics=['Cinta','Keluarga','CEO','Pernikahan','Balas dendam','Reinkarnasi','Kerajaan','Romantis']
const list=x=>Array.isArray(x)?x:[]
const text=x=>typeof x==='string'?x:''
function card(b){
  if(!/^\d{1,20}$/.test(b?.id)||typeof b.id==='number'&&!Number.isSafeInteger(b.id))return null
  const title=text(b.title)||text(b.name)
  if(!title)return null
  return {slug:'ml-'+b.id,title,poster:text(b.cover),synopsis:text(b.intro),studio:'Melolo',
    type:Number(b.episodes)>0?Number(b.episodes)+' episode':'Drama pendek'}
}
function sources(data,issue){
  const options=list(data.qualityList)
  if(!options.length&&data.videoUrl)options.push({url:data.videoUrl})
  return options.flatMap(q=>{
    try{
      const u=new URL(q.url)
      if(u.protocol!=='https:'||u.username||u.password||u.port||!u.hostname.endsWith('.melolostatic.com'))return []
      const source={type:'mp4',name:'Melolo',quality:text(q.label)}
      if((q.key||q.kid)&&![q.key,q.kid].every(x=>/^[a-f0-9]{32}$/i.test(x)))return []
      source.url=issue({url:u.href,key:q.key})
      return [source]
    }catch{return []}
  })
}

class QuotaError extends Error{
  constructor(until){
    super('quota')
    this.until=until
  }
}

function retryTime(header,now){
  const midnight=(Math.floor(now/86400000)+1)*86400000
  const retry=/^\d+$/.test(header)?now+1000*Number(header):Date.parse(header)
  return Number.isFinite(retry)&&retry>now?retry:midnight
}

export function meloloApi(request,keys,issue){
  const cache=new Map(),pending=new Map()
  const blocked=new Map()
  async function fetchMelolo(url){
    const signal=AbortSignal.timeout(20000)
    for(const key of keys){
      const now=Date.now()
      if(blocked.get(key)>now)continue
      const res=await request(new URL(url),{headers:{'X-API-Key':key,Accept:'application/json'},redirect:'error',signal})
      if(res.status!==429)return res
      const until=retryTime(res.headers.get('retry-after'),now)
      blocked.set(key,Math.max(blocked.get(key)||0,until))
      await res.body?.cancel().catch(()=>{})
    }
    throw new QuotaError(Math.min(...blocked.values()))
  }
  async function read(path,params,fresh=false){
    const url=base+path+'?'+new URLSearchParams(params)
    const hit=cache.get(url)
    if(!fresh&&hit?.until>Date.now())return hit.data
    if(pending.has(url))return pending.get(url)
    if(pending.size>=16)throw Error('busy')
    const task=(async()=>{
      const res=await fetchMelolo(url)
      if(!res.ok)throw Error('upstream')
      const data=await res.json()
      if(data.code!==(path==='video'?200:0))throw Error('invalid response')
      if(cache.size>=100)cache.delete(cache.keys().next().value)
      cache.set(url,{data,until:Date.now()+(path==='video'?30000:180000)})
      return data
    })()
    pending.set(url,task)
    try{return await task}finally{pending.delete(url)}
  }
  return async function melolo({path,page='1',q='',refresh},reply){
    const fail=(code,error)=>reply.code(code).send({error})
    if(!keys.length)return fail(503,'Melolo belum dikonfigurasi.')
    try{
      if(path==='genres')return {data:topics.map((name,i)=>({name,slug:'topik-'+i}))}
      const topic=/^genre\/topik-([0-7])$/.exec(path)
      if(topic||path==='search'||path==='home'||path==='all'){
        const query=topic?topics[topic[1]]:path==='search'?q.trim():''
        if(path==='search'&&!query)return fail(400,'Masukkan kata kunci')
        const feed=await (query?read('search',{lang:'id',q:query}):read('home',{lang:'id',offset:(Number(page)-1)*18}))
        if(!Array.isArray(feed.data))throw Error('bad feed')
        const items=feed.data.map(card).filter(Boolean)
        if(path==='home')return {data:{featured:items.slice(0,4),sections:[items.slice(4,11),items.slice(11)].filter(s=>s.length)}}
        return {data:items,pagination:{has_next:!query&&feed.data.length>=18}}
      }
      const m=/^(?:detail\/ml-(\d{1,20})|episode\/ml-(\d{1,20})-([1-9]\d{0,4}))$/.exec(path)
      if(!m)return fail(400,'Permintaan tidak valid')
      const id=m[1]||m[2],num=Number(m[3])
      const d=await read('detail/'+id,{lang:'id'})
      const book=card(d)
      if(!book||String(d.id)!==id)throw Error('wrong title')
      const episodes=list(d.videos).filter(v=>Number.isInteger(v?.episode)&&v.episode>0)
        .map(v=>({slug:book.slug+'-'+v.episode,num:v.episode,locked:v.locked===true||v.unlock===false}))
        .sort((a,b)=>a.num-b.num)
      if(!m[3])return {data:{...book,episodes}}
      const current=episodes.find(e=>e.num===num)
      if(!current)return fail(404,'Episode tidak ditemukan')
      if(current.locked)return fail(403,'Episode terkunci')
      const video=await read('video',{id,ep:num,lang:'id'},refresh==='1')
      if(video.locked!==false)return fail(403,'Episode terkunci')
      if(Number(video.episodeNumber)!==num)throw Error('wrong episode')
      const streams=sources(video,issue)
      if(!streams.length)throw Error('missing media')
      const neighbor=n=>episodes.find(e=>e.num===n&&!e.locked)?.slug||null
      return {data:{anime:book,anime_slug:book.slug,anime_title:book.title,episode:num,
        title:book.title+' · Ep. '+num,episode_list:episodes,prev_episode:neighbor(num-1),
        next_episode:neighbor(num+1),sources:streams}}
    }catch(error){
      if(error instanceof QuotaError){
        reply.header('Retry-After',Math.max(1,Math.ceil((error.until-Date.now())/1000)))
        return fail(429,'Kuota Melolo habis. Coba lagi setelah kuota direset.')
      }
      return fail(502,'Melolo belum merespons. Coba lagi nanti.')
    }
  }
}
