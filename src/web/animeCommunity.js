import {randomBytes} from 'node:crypto'

const key=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x)
const name=p=>String(p?.look?.name||p?.data?.name||'Penonton').slice(0,20)
const fields={publicId:1,'look.name':1,'data.name':1,watchMs:1,discover:1}
const person=p=>({id:p.publicId,name:name(p),xp:Math.floor((p.watchMs||0)/60000)})

export async function registerCommunity(app,db,session,scope,accounts){
  const follows=db.collection(scope+'_follows'),comments=db.collection(scope+'_comments')
  const profiles=db.collection(scope+'_profiles')
  await follows.createIndex({from:1,to:1},{unique:true})
  await follows.createIndex({to:1})
  await comments.createIndex({episode:1,at:-1})
  app.post('/'+scope+'/community',{bodyLimit:4096},async(req,reply)=>{
    reply.header('Cache-Control','no-store')
    const {action,id,on}=req.body||{}
    const me=(await session(req))?.player
    if(!me)return reply.code(401).send({})
    const bad=()=>reply.code(400).send({})
    if(action==='settings'){
      if(typeof on!=='boolean'||!['activity','discover'].includes(id))return bad()
      const change={$set:{[id]:on},$setOnInsert:{version:0}}
      if(id==='activity'&&!on)change.$unset={nowPlaying:1}
      const result=await profiles.updateOne({_id:me},change,{upsert:true})
      return result.matchedCount||result.upsertedCount?{ok:true}:bad()
    }
    if(action==='list'){
      const mine=await profiles.findOne({_id:me},{projection:{publicId:1,activity:1,discover:1}})
      const edges=await follows.find({from:me}).limit(500).toArray()
      const ids=edges.map(e=>e.to)
      const people=await profiles.find({publicId:{$in:ids}},
        {projection:{...fields,activity:1,nowPlaying:1}}).toArray()
      const followers=mine?.publicId?await follows.countDocuments({to:mine.publicId}):0
      const suggestions=await profiles.find({discover:true,publicId:{$exists:true,$nin:ids},_id:{$ne:me}},
        {projection:fields}).limit(20).toArray()
      if(accounts&&(people.length||suggestions.length)){
        const all=[...people,...suggestions]
        const times=await accounts.find({_id:{$in:all.map(p=>p._id)}},{projection:{watchMs:1}}).toArray()
        const totals=new Map(times.map(r=>[r._id,r.watchMs]))
        for(const p of all)p.watchMs=totals.get(p._id)||0
      }
      const following=people.map(p=>({...person(p),watch:p.activity&&p.nowPlaying?.at>Date.now()-20000?p.nowPlaying:null}))
      return {following,followers,suggestions:suggestions.map(person),activity:mine?.activity??true,discover:mine?.discover??true}
    }
    if(!key(id))return bad()
    const target=await profiles.findOne({publicId:id},{projection:fields})
    if(!target)return reply.code(404).send({})
    const edge={from:me,to:id}
    if(action==='follow'){
      if(target._id===me||typeof on!=='boolean')return bad()
      if(on)await follows.updateOne(edge,{$setOnInsert:{since:new Date()}},{upsert:true})
      else await follows.deleteOne(edge)
    }else if(action!=='status')return bad()
    return {mine:target._id===me,following:!!await follows.findOne(edge),followers:await follows.countDocuments({to:id})}
  })
  app.post('/'+scope+'/comments',{bodyLimit:4096},async(req,reply)=>{
    reply.header('Cache-Control','no-store')
    const {action,episode,id,text,parent,spoiler,on}=req.body||{}
    const me=(await session(req))?.player
    const bad=()=>reply.code(400).send({})
    if(scope==='drama'&&!/^ml-[0-9]+-[0-9]+$/.test(episode))return bad()
    if(typeof episode!=='string'||!/^[-\w]{1,240}$/.test(episode))return bad()
    if(action==='list'){
      const rows=await comments.find({episode}).sort({at:-1}).limit(100).toArray()
      const authors=await profiles.find({_id:{$in:[...new Set(rows.map(c=>c.author))]}},{projection:fields}).toArray()
      const names=new Map(authors.map(p=>[p._id,p]))
      return rows.map(c=>{
        const p=names.get(c.author)
        return {id:c._id,name:name(p),profile:p?.discover?p.publicId:undefined,
          mine:c.author===me,text:c.text,parent:c.parent,spoiler:c.spoiler,at:c.at,
          likes:c.likes.length,liked:c.likes.includes(me)}
      })
    }
    if(!me)return reply.code(401).send({})
    if(action==='write'){
      if(typeof text!=='string'||!text.trim()||text.length>500)return bad()
      const root=parent&&key(parent)&&await comments.findOne({_id:parent,episode,parent:null})
      if(parent&&!root)return bad()
      const at=Date.now()
      const recent=await comments.findOne({author:me,at:{$gt:at-1500}})
      if(recent)return reply.code(429).send({})
      await comments.insertOne({_id:randomBytes(16).toString('hex'),episode,author:me,at,
        text:text.trim(),parent:parent||null,spoiler:spoiler===true||!!root?.spoiler,likes:[]})
    }else if(action==='like'&&key(id)&&typeof on==='boolean'){
      await comments.updateOne({_id:id,episode},on?{$addToSet:{likes:me}}:{$pull:{likes:me}})
    }else if(action==='delete'&&key(id)){
      await comments.deleteOne({_id:id,episode,author:me})
    }else return bad()
    return {ok:true}
  })
}
