import {createHash,randomBytes} from 'node:crypto'
import {createShopAccess,normalizePhone} from './shopAccess.js'

const hash=s=>createHash('sha256').update(s).digest('hex')
const valid=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
const cookie=req=>req.headers.cookie?.match(/(?:^|;\s*)__Host-seawatch=([a-f0-9]{64})(?:;|$)/)?.[1]
const setCookie=(reply,token,age)=>reply.header('Set-Cookie','__Host-seawatch='+token+'; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age='+age)
const scopes=['anime','drama','cinema','drakor']

export async function registerWatchAccounts(app,db,mongo,getSocket){
  const otp=createShopAccess(db,getSocket,'watch')
  const accounts=db.collection('watch_accounts'),sessions=db.collection('watch_sessions')
  await otp.init()
  await sessions.createIndex({expires:1},{expireAfterSeconds:0})
  await accounts.createIndex({watchMs:-1,_id:1})
  async function identity(jid){
    if(!jid?.endsWith('@lid'))return jid
    const alias=await db.collection('profile_aliases').findOne({lid:jid})
    if(alias?._id?.endsWith('@s.whatsapp.net'))return alias._id
    const mapping=getSocket()?.signalRepository?.lidMapping
    const number=await mapping?.getPNForLID(jid).catch(()=>undefined)
    return number?.endsWith('@s.whatsapp.net')?number:jid
  }
  // Import pre-unification time once per source, including old anonymous ranks.
  for(const scope of scopes){
    const source=db.collection(scope+'_profiles')
    for await(const row of source.find({watchMs:{$gt:0},watchMigrated:{$ne:true}},{projection:{watchMs:1}})){
      const marker='imported.'+scope+hash(row._id)
      await accounts.updateOne({_id:await identity(row._id)},[{$set:{
        watchMs:{$add:[{$ifNull:['$watchMs',0]},{$cond:[{$ifNull:['$'+marker,false]},0,row.watchMs]}]},
        [marker]:true
      }}],{upsert:true})
      await source.updateOne({_id:row._id},{$set:{watchMigrated:true}})
    }
  }
  async function current(req){
    const token=cookie(req)
    if(!token)return
    return sessions.findOne({_id:hash(token),expires:{$gt:new Date()}})
  }
  async function session(req){
    const id=req.headers['x-watch-session']
    if(!valid(id))return
    const user=await current(req)
    if(user&&user.id===id)return user
  }
  async function merge(player,device){
    if(!valid(device))return
    const guest='guest:'+hash(device)
    if(!await accounts.findOne({_id:guest,watchMs:{$gt:0}},{projection:{_id:1}}))return
    await mongo.withSession(s=>s.withTransaction(async()=>{
      const old=await accounts.findOneAndUpdate({_id:guest,watchMs:{$gt:0}},{$set:{watchMs:0},$unset:{watchAt:1}},{session:s,returnDocument:'before'})
      if(old)await accounts.updateOne({_id:player},{$inc:{watchMs:old.watchMs}},{upsert:true,session:s})
    }))
  }
  app.post('/watch/account',{bodyLimit:1024},async(req,reply)=>{
    reply.header('Cache-Control','no-store')
    const fail=(status,error)=>reply.code(status).send({error})
    if(req.headers['x-sea-app']!=='watch'||req.headers['sec-fetch-site']==='cross-site')return fail(403,'Akses ditolak.')
    const {action,phone,code,challenge,scope,login,device}=req.body||{}
    const previous=await current(req)
    if(action==='logout'){
      if(previous&&previous.id!==req.body.sessionId)return fail(409,'Akun telah berubah. Muat ulang halaman.')
      if(previous)await sessions.deleteOne({_id:previous._id})
      setCookie(reply,'',0)
      return {ok:true}
    }
    if(action==='send'){
      const number=normalizePhone(phone)
      if(!number)return fail(400,'Periksa nomor WhatsApp.')
      const result=await otp.issue(number,req.ip)
      return result.error?fail(429,result.error):result
    }
    let player,age=7*86400
    if(action==='verify'&&valid(challenge)&&typeof code==='string'){
      const token=await otp.verify(challenge,code)
      if(!token)return fail(401,'Kode salah atau kedaluwarsa.')
      const number=await otp.identity(token)
      await otp.logout(token)
      if(number)player=number+'@s.whatsapp.net'
    }else if(action==='login'&&scopes.includes(scope)&&valid(login)){
      const record=await db.collection(scope+'_sessions').findOne({_id:hash(login),expires:{$gt:new Date()}})
      player=await identity(record?.player)
      if(record)age=Math.max(1,Math.floor((record.expires-Date.now())/1000))
    }else if(action==='status'){
      const guest=valid(device)&&await accounts.findOne({_id:'guest:'+hash(device)},{projection:{watchMs:1}})
      return {id:previous?.id,guestMs:guest?.watchMs||0}
    }else if(action==='merge'&&previous&&previous.id===req.body.sessionId&&valid(device)){
      await merge(previous.player,device)
      return {ok:true}
    }
    if(!player)return fail(401,'Buka tautan baru atau masuk dengan kode WhatsApp.')
    if(previous?.player===player&&action==='login')return {id:previous.id}
    const token=randomBytes(32).toString('hex'),id=randomBytes(32).toString('hex')
    await sessions.insertOne({_id:hash(token),id,player,expires:new Date(Date.now()+age*1000)})
    if(previous)await sessions.deleteOne({_id:previous._id})
    setCookie(reply,token,age)
    return {id}
  })
  return {accounts,session}
}
