import {officeSnapshot} from './tycoonBoard.js'
import { randomBytes, createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'

const digest = token => createHash('sha256').update(token).digest('hex')
export async function registerTycoon(app, db) {
  const sessions = db.collection('tycoon_sessions')
  const games = db.collection('tycoon_games')
  await sessions.createIndex({expires:1},{expireAfterSeconds:0})
  const categories=['value','rate','benchmark','reputation','users']
  for(const key of categories) await games.createIndex({['office.'+key]:-1,_id:1},{sparse:true})
  // Older saves are indexed once. A concurrent save always wins.
  for await(const game of games.find({officeVersion:{$ne:4}},{projection:{state:1,version:1}})){
    await games.updateOne({_id:game._id,version:game.version},{$set:{office:officeSnapshot(game.state),officeVersion:4}})
  }
  for (const [path,file,mime] of [
    ['', 'index.html','text/html; charset=utf-8'],
    ['/play.js','play.js','text/javascript'],
    ['/style.css','style.css','text/css'],
    ['/metrics.js','metrics.js','text/javascript'],
    ['/room.js','room.js','text/javascript']
  ]) {
    app.get('/aitycoon'+path, async (_,reply)=>reply.type(mime)
      .header('Referrer-Policy','no-referrer').header('Cache-Control','no-cache')
      .send(await readFile(new URL('./tycoon/'+file,import.meta.url))))
  }
  app.post('/aitycoon/save',{bodyLimit:16384},async (request,reply)=>{
    const token=request.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
    const session=token && await sessions.findOne({_id:digest(token),expires:{$gt:new Date()}})
    if(!session) return reply.code(401).send({})
    const _id=session.player
    const {state,version}=request.body ?? {}
    const board=request.body?.board
    if(categories.includes(board)){
      reply.header('Cache-Control','private, no-store')
      const key='office.'+board
      const list=await games.find({[key]:{$gte:0}},{projection:{office:1}})
        .sort({[key]:-1,_id:1}).limit(100).toArray()
      return {entries:list.map(({_id:id,office},i)=>({...office,rank:i+1,self:id===_id}))}
    }
    if(!state) return await games.findOne({_id},{projection:{_id:0,state:1,version:1}}) ?? {version:0}
    if(!Number.isSafeInteger(version) || version<0 || typeof state!=='object') return reply.code(400).send({})
    try {
      const result=await games.updateOne({_id,version},{$set:{state,office:officeSnapshot(state),officeVersion:4},$inc:{version:1}},{upsert:version===0})
      if(result.matchedCount || result.upsertedCount) return {version:version+1}
    } catch(error) {
      if(error.code!==11000) throw error
    }
    return reply.code(409).send({})
  })
  return async player=>{
    const token=randomBytes(32).toString('hex')
    await sessions.insertOne({_id:digest(token),player,expires:new Date(Date.now()+86400000)})
    return token
  }
}
