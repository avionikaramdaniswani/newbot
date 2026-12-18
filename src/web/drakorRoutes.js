const list=v=>Array.isArray(v)?v:[]
const valid=s=>typeof s==='string'&&/^[\w-]{1,190}$/.test(s)
function cards(rows){
  return list(rows).flatMap(x=>{
    const id=x?.slug||x?.url?.match?.(/\/nonton\/([\w-]+)/)?.[1]||x?.id
    if(!valid(id)||!x.title)return []
    return [{slug:'dk_'+id,title:x.title,poster:x.imageUrl||x.poster,type:'DrakorID'}]
  })
}
function titleOf(slug){
  return slug.replace(/-\d{4}$/,'').replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase())
}
export function registerDrakor(app,{request,key,cinema,search,home}){
  const cache=new Map(),pending=new Map()
  async function api(path,body){
    const id=JSON.stringify([path,body])
    const prior=cache.get(id)
    if(prior?.until>Date.now())return prior.data
    if(pending.has(id))return pending.get(id)
    async function load(){
      if(!key?.trim())throw Error()
      const res=await request('https://indocast.site/api/drakorid/'+path,{
        headers:{'x-api-key':key.trim(),Accept:'application/json','Content-Type':'application/json'},
        redirect:'error',signal:AbortSignal.timeout(9500),
        ...(body?{method:'POST',body:JSON.stringify(body)}:{})})
      if(!res.ok)throw Error(String(res.status))
      const {data}=await res.json()
      if(!data)throw Error()
      if(cache.size>=200)cache.delete(cache.keys().next().value)
      cache.set(id,{data,until:Date.now()+(body?60000:600000)})
      return data
    }
    pending.set(id,load().finally(()=>pending.delete(id)))
    return pending.get(id)
  }
  app.get('/drakor/api',async(req,reply)=>{
    reply.header('Cache-Control','no-store')
    const {path,q='',page='1'}=req.query
    const fail=(code,error)=>reply.code(code).send({error})
    const bad=()=>fail(400,'Permintaan tidak valid.')
    if(typeof path!=='string'||typeof q!=='string'||q.length>100||typeof page!=='string'||!/^[1-9]\d{0,2}$/.test(page))return bad()
    try{
      if(path==='home'||path==='all'){
        const [trends,films,ongoing,latest]=await Promise.all([
          api('trending').catch(()=>null),home().catch(()=>null),
          api('ongoing?page=1').catch(()=>null),api('terbaru?page=1').catch(()=>null)
        ])
        const sections=[['hari_ini','Populer hari ini'],['minggu_ini','Populer minggu ini'],['bulan_ini','Populer bulan ini']]
          .map(([id,name])=>({id,name,items:cards(trends?.[id])})).filter(g=>g.items.length)
        const korean=list(films?.data?.sections).filter(g=>/k[- ]?drama|korea|drakor/i.test(g.name))
          .map(g=>({...g,name:g.name+' · Filmbox',items:g.items.map(x=>({...x,type:'Filmbox'}))}))
        const updates=[['ongoing','Sedang tayang',ongoing],['terbaru','Update terbaru',latest]]
        sections.unshift(...updates.map(([id,name,result])=>({id,name,items:cards(result?.items)})).filter(g=>g.items.length))
        sections.push(...korean)
        if(!sections.length)return fail(503,'Katalog Korea belum tersedia. Coba lagi nanti.')
        if(path==='all')return {data:[...new Map(sections.flatMap(g=>g.items).map(x=>[x.slug,x])).values()],pagination:{has_next:false}}
        const featured=(korean[0]||sections[0]).items.slice(0,5)
        return {data:{featured,sections,drakorEmpty:sections.length===korean.length}}
      }
      if(['search','ongoing','terbaru'].includes(path)){
        if(path==='search'&&!q.trim())return bad()
        const data=await api(path==='search'?'cari?'+new URLSearchParams({q,page}):path+'?page='+page)
        const items=cards(data.items)
        if(!items.length&&page==='1'&&path==='search'){
          const trending=await api('trending').catch(()=>null)
          const picks=cards(Object.values(trending||{}).flat())
          const films=await home().catch(()=>null)
          const korean=list(films?.data?.sections).filter(g=>/k[- ]?drama|korea|drakor/i.test(g.name)).flatMap(g=>g.items)
          const term=q.trim().toLowerCase()
          const found=await search(q.trim()).catch(()=>null)
          const exact=list(found?.data).filter(x=>x.title.toLowerCase()===term).map(x=>({...x,type:'Filmbox'}))
          const matches=[...exact,...korean,...picks].filter(x=>x.title.toLowerCase().includes(term))
          return {data:[...new Map(matches.map(x=>[x.slug,x])).values()],pagination:{has_next:false}}
        }
        return {data:items,pagination:{has_next:data.pagination?.hasNextPage??(items.length>=20)}}
      }
      if(!/^(detail|episode)\/[\w-]{1,220}$/.test(path))return bad()
      if(!path.split('/')[1].startsWith('dk_'))return cinema(req,reply)
      const match=/^detail\/dk_([\w-]+)$/.exec(path)||/^episode\/dk_([\w-]+)_ep(\d{1,4})$/.exec(path)
      if(!match||!valid(match[1]))return bad()
      const [,id,number]=match
      const x=await api('details?slug='+id).catch(err=>{if(number||err.message==='429')throw err;return {}})
      const slug='dk_'+id,title=x.title||titleOf(id)
      const numbers=list(x.episodes).map(e=>Number(String(e?.episode??e?.number??e?.title??e).match(/\d+/)?.[0])).filter(n=>n>0&&n<10000)
      const episodes=[...new Set(numbers)].sort((a,b)=>a-b).map(num=>({slug:slug+'_ep'+num,num}))
      const anime={slug,title,poster:x.poster,synopsis:x.synopsis,type:'DrakorID',episodes,unavailable:!episodes.length}
      if(!number)return {data:anime}
      const index=episodes.findIndex(e=>e.num===Number(number))
      if(index<0)return fail(404,'Episode tidak tersedia di DrakorID.')
      const p=await api('play',{id,episode:number,quality:'720'})
      const url=typeof p==='string'?p:p.streamUrl||p.playUrl||p.videoUrl||p.url||p.stream_url
      if(typeof url!=='string'||!url.startsWith('https://'))return fail(502,'Tautan video DrakorID tidak tersedia.')
      return {data:{title:title+' · Episode '+number,anime,episode:number,episode_list:episodes,
        prev_episode:episodes[index-1]?.slug,next_episode:episodes[index+1]?.slug,
        sources:[{url,type:/m3u8|hls/i.test(url+' '+p.type)?'hls':'mp4',label:'720p'}]}}
    }catch(err){
      return err.message==='429'?fail(429,'Kuota DrakorID habis.'):fail(502,'DrakorID belum dapat memuat tayangan ini.')
    }
  })
}
