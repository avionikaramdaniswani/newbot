import {randomBytes,createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {fresh,tick,act,migrate} from './mart/engine.js'
const hash=v=>createHash('sha256').update(v).digest('hex')
export async function registerMart(app,db){
 // Version the entire module tree so relative imports also get fresh URLs in WebViews.
 const assets=new Map()
 const version=createHash('sha256')
 for(const file of ['main.js','engine.js','art.js','style.css','pixi.js','pixel.woff2']){
  const path=file==='pixi.js'?'../../node_modules/pixi.js/dist/pixi.min.mjs':
   file==='pixel.woff2'?'../../node_modules/@fontsource/pixelify-sans/files/pixelify-sans-latin-700-normal.woff2':'./mart/'+file
  const data=await readFile(new URL(path,import.meta.url))
  assets.set(file,data)
  version.update(file).update(data)
 }
 const base='/mart/'+version.digest('hex').slice(0,16)+'/'
 const html=(await readFile(new URL('./mart/index.html',import.meta.url),'utf8')).replaceAll('"/mart/','"'+base)
 app.get('/mart',(_,reply)=>reply.header('Cache-Control','no-store').type('text/html; charset=utf-8').send(html))
 for(const [file,data] of assets){
  const type=file.endsWith('.woff2')?'font/woff2':file.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8'
  for(const prefix of [base,'/mart/']){
   app.get(prefix+file,(_,reply)=>reply.header('Cache-Control',prefix===base?'public,max-age=31536000,immutable':'no-cache').type(type).send(data))
  }
 }
 const sessions=db.collection('mart_sessions'), games=db.collection('mart_games')
 await sessions.createIndex({expires:1},{expireAfterSeconds:0})
 app.post('/mart/state',{bodyLimit:1024},async(req,reply)=>{
  reply.header('Cache-Control','no-store')
  const session=await sessions.findOne({_id:hash(req.headers.authorization||''),expires:{$gt:new Date()}})
  if(!session)return reply.code(401).send({error:'Tautan kedaluwarsa. Kirim .mart lagi.'})
  const _id=session.owner,now=Date.now()
  let game=await games.findOne({_id})
  if(!game){
   await games.updateOne({_id},{$setOnInsert:{state:fresh(),rev:0,last:now}},{upsert:true})
   game=await games.findOne({_id})
  }
  const {rev,state}=game
  const legacy=state.schema!==3
  migrate(state)
  if(req.body?.action&&req.body.rev!==rev)return reply.code(409).send({state,rev,error:'Toko berubah. Coba lagi.'})
  const steps=Math.max(0,Math.floor((now-game.last)/500))
  for(let j=0;j<Math.min(steps,6);j++)tick(state)
  let error
  if(req.body?.action){
   try{act(state,req.body.action)}catch(e){error=e.message}
  }
  if(!legacy&&!steps&&!req.body?.action)return {state,rev}
  const result=await games.updateOne({_id,rev},{$set:{state,last:game.last+steps*500},$inc:{rev:1}})
  if(!result.matchedCount)return reply.code(409).send({error:'Toko sedang dibuka di perangkat lain.'})
  return {state,rev:rev+1,error}
 })
 return async jid=>{
  const key=randomBytes(32).toString('hex')
  await sessions.insertOne({_id:hash(key),owner:hash(jid),expires:new Date(Date.now()+86400000)})
  return key
 }
}
