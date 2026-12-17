import {randomBytes} from 'node:crypto'
import {spawn} from 'node:child_process'
import {Readable} from 'node:stream'
import {pipeline} from 'node:stream/promises'
import ffmpeg from '@ffmpeg-installer/ffmpeg'

const limit=32*1024*1024
// Only process unlocked tracks returned by APIShort. Never let ffmpeg open a network URL.
async function prepare(track,request){
  const signal=AbortSignal.timeout(30000)
  const res=await request(track.url,{signal,redirect:'error'})
  if(!res.ok||Number(res.headers.get('content-length'))>limit){
    await res.body?.cancel()
    throw Error('media unavailable')
  }
  const proc=spawn(ffmpeg.path,['-nostdin','-loglevel','error','-protocol_whitelist','pipe',
    ...(track.key?['-decryption_key',track.key]:[]),'-f','mov','-i','pipe:0',
    '-map','0:v:0','-map','0:a:0?','-c','copy','-movflags','frag_keyframe+empty_moov+default_base_moof',
    '-f','mp4','pipe:1'],{windowsHide:true,signal,stdio:['pipe','pipe','ignore']})
  const done=new Promise((resolve,reject)=>{
    proc.once('error',reject)
    proc.once('close',code=>code===0?resolve():reject(Error('media error')))
  })
  let input=0,size=0
  const chunks=[]
  try{
    await Promise.all([done,pipeline(Readable.fromWeb(res.body),async function*(source){
      for await(const chunk of source){
        if((input+=chunk.length)>limit)throw Error('oversize')
        yield chunk
      }
    },proc.stdin),pipeline(proc.stdout,async source=>{
      for await(const chunk of source){
        if((size+=chunk.length)>limit)throw Error('oversize')
        chunks.push(chunk)
      }
    })])
    if(!size)throw Error('empty')
    return Buffer.concat(chunks,size)
  }finally{if(proc.exitCode===null)proc.kill()}
}

export function registerMeloloMedia(app,request){
  const tickets=new Map(),cache=new Map(),loading=new Map()
  let used=0
  function discard(id){
    used-=cache.get(id)?.buffer.length||0
    cache.delete(id)
  }
  function issue(track){
    // Share the same temporary stream among viewers of one quality.
    for(const [id,t] of tickets){
      if(t.url===track.url&&t.key===track.key&&t.until>Date.now()+60000&&t.failed!==true)return '/drama/media/'+id
    }
    if(tickets.size>=2048)tickets.delete(tickets.keys().next().value)
    const id=randomBytes(20).toString('hex')
    tickets.set(id,{...track,until:Date.now()+30*60000})
    return '/drama/media/'+id
  }
  async function load(id,track){
    const buffer=await prepare(track,request)
    while(used+buffer.length>64*1024*1024)discard(cache.keys().next().value)
    cache.set(id,{buffer,until:Date.now()+180000})
    used+=buffer.length
    return buffer
  }
  const timer=setInterval(()=>{
    for(const [id,t] of tickets)if(t.until<Date.now())tickets.delete(id)
    for(const [id,t] of cache)if(t.until<Date.now())discard(id)
  },60000)
  timer.unref()
  app.addHook('onClose',async()=>{clearInterval(timer)})
  app.get('/drama/media/:id',async(req,reply)=>{
    reply.header('Cache-Control','private, no-store').header('Cross-Origin-Resource-Policy','same-origin')
    const {id}=req.params,track=tickets.get(id)
    if(!track||track.until<Date.now())return reply.code(404).send()
    if(req.headers['sec-fetch-site']==='cross-site')return reply.code(403).send()
    const range=req.headers.range
    const m=range&&/^bytes=(\d{0,15})-(\d{0,15})$/.exec(range)
    if(range&&(!m||!m[1]&&!m[2]))return reply.code(416).send()
    let data=cache.get(id)?.buffer
    if(!data){
      if(!loading.has(id)){
        if(loading.size>=2)return reply.code(503).send()
        loading.set(id,load(id,track).finally(()=>loading.delete(id)))
      }
      try{data=await loading.get(id)}catch{track.failed=true;return reply.code(502).send()}
    }
    reply.type('video/mp4').header('Accept-Ranges','bytes')
    if(!m)return reply.send(data)
    const start=m[1]?Number(m[1]):Math.max(0,data.length-Number(m[2]))
    const end=m[1]&&m[2]?Math.min(Number(m[2]),data.length-1):data.length-1
    if(start>end)return reply.code(416).header('Content-Range','bytes */'+data.length).send()
    return reply.code(206).header('Content-Range','bytes '+start+'-'+end+'/'+data.length).send(data.subarray(start,end+1))
  })
  return issue
}
