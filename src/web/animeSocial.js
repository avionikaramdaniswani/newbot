import {cleanDramaData} from './dramaCleanup.js'
import {createHash,randomBytes,randomInt} from 'node:crypto'
import {registerCommunity} from './animeCommunity.js'

const hash=value=>createHash('sha256').update(value).digest('hex')
const validId=value=>typeof value==='string'&&/^[\w-]{1,240}$/.test(value)
const short=(s,n)=>typeof s==='string'?s.trim().slice(0,n):''
function validPhoto(value,max){
  return value===''||typeof value==='string'&&value.length<=max&&
    /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(value)
}

export async function registerAnimeSocial(app,db,scope='anime',central){
  const titleAllowed=id=>validId(id)&&(scope!=='drama'||/^ml-\d+$/.test(id))
  const episodeAllowed=id=>validId(id)&&(scope!=='drama'||/^ml-\d+-\d+$/.test(id))
  const sessions=db.collection(scope+'_sessions')
  const profiles=db.collection(scope+'_profiles')
  const rankings=central?.accounts||profiles
  const others=['anime','drama','cinema','drakor'].filter(name=>name!==scope).map(name=>db.collection(name+'_profiles'))
  const rooms=db.collection(scope+'_rooms')
  await profiles.createIndex({publicId:1},{unique:true,sparse:true})
  await profiles.createIndex({watchMs:-1,_id:1})
  async function session(req){
    if(central&&req.headers['x-watch-session'])return central.session(req)
    const token=req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
    return token&&sessions.findOne({_id:hash(token),expires:{$gt:new Date()}})
  }
  await registerCommunity(app,db,session,scope,central?.accounts)
  // A device can report viewing time, but never access a WhatsApp profile.
  async function rankingViewer(req){
    if(req.headers.authorization||req.headers['x-watch-session'])return session(req)
    const device=req.headers['x-watch-viewer']||req.headers['x-drama-viewer']
    if(typeof device==='string'&&/^[a-f0-9]{64}$/.test(device)){
      return {player:'guest:'+hash(device),guest:true}
    }
  }
  app.post('/'+scope+'/leaderboard',{bodyLimit:256},async(req,reply)=>{
    reply.header('Cache-Control','no-store')
    const viewer=await rankingViewer(req)
    const rows=await rankings.find({watchMs:{$gte:1000}},
      {projection:{watchMs:1,publicId:1,discover:1,'look.name':1,'data.name':1}})
      .sort({watchMs:-1,_id:1}).limit(50).toArray()
    if(central&&rows.length){
      const visible=await profiles.find({_id:{$in:rows.map(row=>row._id)},publicId:{$exists:true}},
        {projection:{publicId:1,discover:1,'look.name':1,'data.name':1}}).toArray()
      const byId=new Map(visible.map(p=>[p._id,p]))
      for(const row of rows)Object.assign(row,byId.get(row._id))
    }
    return rows.map(row=>({
      name:String(row._id).startsWith('guest:')?'Penonton tamu':row.publicId?short(row.look?.name||row.data?.name,20)||'Penonton':'Penonton privat',
      seconds:Math.floor(row.watchMs/1000),mine:row._id===viewer?.player,profile:row.discover?row.publicId:undefined
    }))
  })
  app.post('/'+scope+'/time',{bodyLimit:2048},async(req,reply)=>{
    reply.header('Cache-Control','no-store')
    const user=await rankingViewer(req)
    if(!user)return reply.code(401).send({})
    const ms=req.body?.ms
    if(!Number.isInteger(ms)||ms<0||ms>15000)return reply.code(400).send({})
    // Concurrent players share one wall-clock budget per account.
    const now=Date.now()
    const viewing=req.body.viewing
    const activity=!user.guest&&titleAllowed(viewing?.series)&&short(viewing.title,100)?
      {series:viewing.series,title:short(viewing.title,100),at:now}:null
    const elapsed={$max:[0,{$subtract:[now,{$ifNull:['$watchAt',now]}]}]}
    const result=await rankings.findOneAndUpdate({_id:user.player},[{$set:{
      watchMs:{$add:[{$ifNull:['$watchMs',0]},{$min:[ms,elapsed]}]},
      watchAt:{$max:[now,{$ifNull:['$watchAt',now]}]},
      version:{$ifNull:['$version',0]}
    }}],{upsert:true,returnDocument:'after',projection:{_id:0,watchMs:1}})
    if(!user.guest){
      await profiles.updateOne({_id:user.player,activity:true,publicId:{$exists:true}},
        activity?{$set:{nowPlaying:activity}}:{$unset:{nowPlaying:1}})
    }
    return {watchMs:result.watchMs}
  })
  app.get('/'+scope+'/public/:id',async(req,reply)=>{
    reply.header('Cache-Control','no-store')
    const id=req.params.id
    const profile=/^[a-f0-9]{32}$/.test(id)&&await profiles.findOne({publicId:id})
    if(!profile)return reply.code(404).send({})
    if(central)profile.watchMs=(await rankings.findOne({_id:profile._id}))?.watchMs||0
    const data=profile.data||{}
    const saved=(data.saved||[]).filter(item=>titleAllowed(item?.slug))
      .map(item=>({slug:item.slug,title:short(item.title,120)}))
    return {name:profile.look?.name||short(data.name,20)||'Penonton',look:profile.look,saved,
      xp:profile.watchMs?Math.floor(profile.watchMs/60000):undefined,
      done:(data.progress||[]).filter(p=>p?.done===true&&(scope!=='drama'||episodeAllowed(p.id))).length}
  })
  for(const table of [sessions,rooms]) await table.createIndex({expires:1},{expireAfterSeconds:0})

  app.post('/'+scope+'/profile',{bodyLimit:900000},async(req,reply)=>{
    reply.header('Cache-Control','no-store')
    const auth=await session(req)
    if(!auth)return reply.code(401).send({})
    const _id=auth.player
    if(req.body?.look){
      const {name,bio,frame,avatar,banner}=req.body.look
      if(!short(name,20)||!['lime','sky','rose','gold','plain','luna','koi','bloom'].includes(frame)||
        !validPhoto(avatar,90000)||!validPhoto(banner,300000))return reply.code(400).send({})
      const look={name:short(name,20),bio:short(bio,160),frame,avatar,banner}
      // Playback updates only write data, so photos are uploaded once per profile edit.
      for(const table of central?[profiles,...others]:[profiles]){
        await table.updateOne({_id},{$set:{look},$setOnInsert:{version:0}},{upsert:true})
      }
      return {ok:true}
    }
    if(typeof req.body?.publish==='boolean'){
      if(!req.body.publish){
        await profiles.updateOne({_id},{$unset:{publicId:1,nowPlaying:1}})
        return {publicId:''}
      }
      const prior=await profiles.findOne({_id},{projection:{discover:1,activity:1}})
      const defaults={discover:prior?.discover??true,activity:prior?.activity??true}
      const result=await profiles.findOneAndUpdate({_id},
        {$set:{publicId:randomBytes(16).toString('hex'),...defaults},$setOnInsert:{version:0}},
        {upsert:true,returnDocument:'after'})
      return {publicId:result.publicId,...defaults}
    }
    const {data,version}=req.body??{}
    if(!data){
      const profile=await profiles.findOne({_id},{projection:{_id:0}})||{version:0}
      if(central){
        profile.watchMs=(await rankings.findOne({_id}))?.watchMs||0
        for(const other of others)if(!profile.look)profile.look=(await other.findOne({_id},{projection:{look:1}}))?.look
        if(_id.endsWith('@s.whatsapp.net'))profile.phoneTail=_id.split('@')[0].slice(-4)
      }
      return {...(profile??{version:0}),resumeKey:hash(scope+'-resume:'+_id)}
    }
    if(!Number.isSafeInteger(version)||version<0||!Array.isArray(data.saved)||!Array.isArray(data.recent)||
      !Array.isArray(data.progress)||data.progress.length>600||data.saved.length>150||data.recent.length>150)
      return reply.code(400).send({})
    if(scope==='drama')cleanDramaData(data)
    try{
      const r=await profiles.updateOne({_id,version},{$set:{data},$inc:{version:1}},{upsert:version===0})
      if(r.matchedCount||r.upsertedCount)return {version:version+1}
    }catch(e){if(e.code!==11000)throw e}
    return reply.code(409).send({})
  })

  app.get('/'+scope+'/rooms',async(_,reply)=>{
    reply.header('Cache-Control','no-store')
    const now=Date.now()
    const list=await rooms.find({listed:true,updated:{$gt:now-20000},expires:{$gt:new Date(now)}},
      {projection:{members:1,title:1,episode:1,host:1}}).sort({updated:-1}).limit(40).toArray()
    return list.filter(r=>episodeAllowed(r.episode)&&r.members[r.host]?.seen>now-20000).map(r=>({
      room:r._id,title:r.title||r.episode,host:r.members[r.host].name,
      count:Object.values(r.members).filter(m=>m.seen>now-20000).length
    }))
  })
  app.post('/'+scope+'/party',{bodyLimit:2048},async(req,reply)=>{
    reply.header('Cache-Control','no-store')
    const {action,room,episode,device,name,text,position,playing}=req.body??{}
    const bad=()=>reply.code(400).send({})
    if(typeof device!=='string'||!/^[a-f0-9]{48}$/.test(device))return bad()
    const now=Date.now()
    if(action==='create'){
      if(!episodeAllowed(episode))return bad()
      for(let attempt=0;attempt<5;attempt++){
        const _id=Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[randomInt(32)]).join('')
        try{
          await rooms.insertOne({_id,host:hash(_id+device),episode,listed:req.body.listed===true,
            title:short(req.body.title,100),updated:now,chat:[],members:{},expires:new Date(now+21600000)})
          return {room:_id}
        }catch(error){if(error.code!==11000)throw error}
      }
      return reply.code(503).send({})
    }
    if(typeof room!=='string'||!/^[A-Z0-9]{4}$/.test(room))return bad()
    const user=hash(room+device)
    const filter={_id:room,expires:{$gt:new Date(now)}}
    const member='members.'+user
    const nick=short(name,20)||'Tamu'
    if(action==='leave'){
      await rooms.updateOne(filter,{$unset:{[member]:1}})
      return {left:true}
    }
    if(action==='end'){
      await rooms.deleteOne({...filter,host:user})
      return {left:true}
    }
    const fields={}
    const update={$set:fields}
    if(action==='sync'){
      if(!episodeAllowed(episode)||!(position===null||Number.isFinite(position)&&position>=0&&position<86400))return bad()
      filter.host=user
      fields[member+'.seen']=now
      fields[member+'.name']=nick
      Object.assign(fields,{episode,position,playing:playing===true,updated:now})
      if(req.body.title)fields.title=short(req.body.title,100)
    }else if(action==='chat'){
      if(!short(text,220))return bad()
      filter[member+'.seen']={$gt:now-45000}
      filter[member+'.sent']={$not:{$gt:now-900}}
      fields[member+'.sent']=now
      update.$push={chat:{$each:[{name:nick,text:short(text,220),at:now}],$slice:-40}}
    }else if(action==='poll'){
      filter.$or=[{[member]:{$exists:true}},{$expr:{$lt:[{$size:{$objectToArray:'$members'}},40]}}]
      fields[member+'.seen']=now
      fields[member+'.name']=nick
    }else return bad()
    let r
    if(action==='poll'){
      // Only the first concurrent request can register this member.
      r=await rooms.findOneAndUpdate({...filter,[member]:{$exists:true}},update,{returnDocument:'after'})
      if(!r){
        const notice={kind:'join',name:nick,at:now}
        r=await rooms.findOneAndUpdate({...filter,[member]:{$exists:false}},
          {...update,$push:{chat:{$each:[notice],$slice:-40}}},{returnDocument:'after'})
      }
    }
    r??=await rooms.findOneAndUpdate(filter,update,{returnDocument:'after'})
    if(!r)return reply.code(action==='chat'?429:404).send({})
    const people=Object.entries(r.members).filter(([,v])=>v.seen>now-20000)
      .map(([id,v])=>({name:v.name,host:id===r.host}))
    return {episode:r.episode,listed:!!r.listed,host:user===r.host,people,chat:r.chat,
      position:r.position==null?null:r.position+(r.playing?(now-r.updated)/1000:0),playing:r.playing}
  })
  return async player=>{
    const token=randomBytes(32).toString('hex')
    await sessions.insertOne({_id:hash(token),player,expires:new Date(Date.now()+86400000)})
    return token
  }
}
