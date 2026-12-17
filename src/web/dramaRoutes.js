import {registerMeloloMedia} from './meloloMedia.js'
import {meloloApi} from './melolo.js'
const base='https://na-api-nue-api-e7bfd3f4.koyeb.app/api/dramabox/'
const list=value=>Array.isArray(value)?value:[]
const numeric=id=>/^\d{1,20}$/.test(String(id))
const text=value=>typeof value==='string'?value:''
function trusted(url,video=false){
  try{
    const u=new URL(url)
    const domain=video?'dramaboxdb.com':'dramabox.com'
    if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&
      (u.hostname===domain||u.hostname.endsWith('.'+domain)))return u.href
  }catch{}
  return ''
}
function card(b){
  return {slug:String(b.id),title:text(b.title),poster:text(b.cover),synopsis:text(b.synopsis),
    genres:list(b.genres||b.tags).filter(x=>typeof x==='string'),studio:text(b.author)||'DramaBox',
    type:Number(b.episodes)>0?Number(b.episodes)+' episode':'Drama pendek',
    status:b.status==='Completed'?'Tamat':'',official:trusted(b.url)}
}
const cards=items=>list(items).filter(b=>numeric(b?.id)&&text(b.title)).map(card)
export function registerDrama(app,request=fetch,credentials=[
  process.env.APISHORT_API_KEY,process.env.APISHORT_API_KEY_2,process.env.APISHORT_API_KEY_3
]){
  const keys=[...new Set([credentials].flat().map(k=>k?.trim()).filter(Boolean))].slice(0,3)
  const melolo=meloloApi(request,keys,registerMeloloMedia(app,request))
  const cache=new Map(),pending=new Map()
  async function read(path,params={},fresh=false){
    const url=base+path+'?'+new URLSearchParams({...params,locale:'in'})
    if(!fresh&&cache.get(url)?.until>Date.now())return cache.get(url).data
    if(pending.has(url))return pending.get(url)
    if(pending.size>=24)throw Error('busy')
    const task=(async()=>{
      const res=await request(new URL(url),{redirect:'error',signal:AbortSignal.timeout(20000),headers:{Accept:'application/json'}})
      if(!res.ok)throw Error('upstream')
      const data=await res.json()
      if(data?.success!==true)throw Error('empty')
      if(path!=='stream'){
        if(cache.size>=64)cache.delete(cache.keys().next().value)
        cache.set(url,{data,until:Date.now()+(path==='detail'?60000:180000)})
      }
      return data
    })()
    pending.set(url,task)
    try{return await task}finally{pending.delete(url)}
  }
  app.get('/drama/api',async({query},reply)=>{
    const {path,page='1',q=''}=query
    const fail=(code,error)=>reply.code(code).send({error})
    reply.header('Cache-Control','no-store')
    if(typeof path!=='string'||typeof page!=='string'||!/^\d{1,4}$/.test(page)||!Number(page)||
       typeof q!=='string'||q.length>100)return fail(400,'Permintaan tidak valid')
    // Numeric bookmarks belong to the original DramaBox catalog.
    const legacy=/^(detail\/\d+|episode\/\d+-\d+)$/.test(path)
    if(!legacy&&(keys.length||path.includes('/ml-')))return melolo(query,reply)
    try{
      if(path==='home'){
        const data=await read('home')
        return {data:{featured:cards(data.featured),sections:list(data.sections).map(s=>cards(s.items)).filter(s=>s.length)}}
      }
      if(path==='genres'||path==='all'||path==='search'||/^genre\/\d{1,10}$/.test(path)){
        if(path==='search'&&!q.trim())return fail(400,'Masukkan kata kunci')
        const data=path==='search'?await read('search',{q:q.trim(),page}):
          await read('category',{id:path.split('/')[1]||'0',page})
        if(path==='genres')return {data:list(data.categories).filter(g=>numeric(g.id)&&Number(g.id)>0)
          .map(g=>({slug:String(g.id),name:text(g.name).trim()}))}
        return {data:cards(data.results),pagination:{has_next:Number(page)<Number(data.pages||data.totalPage)}}
      }
      const match=/^(?:detail\/(\d{1,20})|episode\/(\d{1,20})-(\d{1,20}))$/.exec(path)
      if(!match)return fail(400,'Permintaan tidak valid')
      const id=match[1]||match[2],chapter=match[3]
      const d=await read('detail',{id},query.refresh==='1')
      if(String(d.book?.id)!==id)throw Error('wrong book')
      const book=card(d.book)
      const rows=list(d.episodes).filter(e=>numeric(e?.id)).sort((a,b)=>a.index-b.index)
      const episodes=rows.map((e,i)=>({slug:id+'-'+e.id,num:Number.isInteger(e.index)?e.index+1:i+1,
        locked:e.unlock!==true||Number(e.price)>0}))
      if(!chapter)return {data:{...book,episodes,related:cards(d.related)}}
      const index=rows.findIndex(e=>String(e.id)===chapter)
      if(index<0)return fail(404,'Episode tidak ditemukan')
      if(episodes[index].locked)return fail(403,'Episode terkunci')
      const stream=await read('stream',{id,chapter})
      if(String(stream.bookId)!==id||String(stream.chapterId)!==chapter)throw Error('wrong episode')
      const url=trusted(stream.video_url,true)
      if(!url)throw Error('missing stream')
      const neighbor=i=>episodes[i]&&!episodes[i].locked?episodes[i].slug:null
      return {data:{anime:book,anime_slug:id,anime_title:book.title,episode:episodes[index].num,
        title:book.title+' · Ep. '+episodes[index].num,episode_list:episodes,
        prev_episode:neighbor(index-1),next_episode:neighbor(index+1),
        sources:[{name:'DramaBox',type:'mp4',url}]}}
    }catch{return fail(502,'DramaBox belum merespons. Coba lagi nanti.')}
  })
}
