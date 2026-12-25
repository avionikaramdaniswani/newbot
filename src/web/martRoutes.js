import {randomBytes,createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {fresh,tick,act} from './mart/engine.js'
const hash=v=>createHash('sha256').update(v).digest('hex')
export async function registerMart(app,db){
 const font=await readFile(new URL('../../node_modules/@fontsource/pixelify-sans/files/pixelify-sans-latin-700-normal.woff2',import.meta.url))
 app.get('/mart/pixel.woff2',(_,reply)=>reply.type('font/woff2').header('Cache-Control','public,max-age=86400').send(font))
 const sessions=db.collection('mart_sessions'), games=db.collection('mart_games')
 await sessions.createIndex({expires:1},{expireAfterSeconds:0})
 for(const file of ['index.html','main.js','engine.js','art.js','style.css','pixi.js']){
  const url=new URL(file==='pixi.js'?'../../node_modules/pixi.js/dist/pixi.min.mjs':'./mart/'+file,import.meta.url)
  const data=await readFile(url)
  app.get(file==='index.html'?'/mart':'/mart/'+file,(_,reply)=>reply.header('Cache-Control',file==='pixi.js'?'public,max-age=86400':'no-cache').type((file.endsWith('js')?'text/javascript':file.endsWith('css')?'text/css':'text/html')+'; charset=utf-8').send(data))
 }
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
  if(req.body?.action&&req.body.rev!==rev)return reply.code(409).send({state,rev,error:'Toko berubah. Coba lagi.'})
  const steps=Math.max(0,Math.floor((now-game.last)/500))
  for(let j=0;j<Math.min(steps,6);j++)tick(state)
  let error
  if(req.body?.action){
   try{act(state,req.body.action)}catch(e){error=e.message}
  }
  if(!steps&&!req.body?.action)return {state,rev}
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
