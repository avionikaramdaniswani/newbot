import {createHash,randomBytes} from 'node:crypto'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {fresh,step,migrate} from './rpg/game.js'

const hash=value=>createHash('sha256').update(value).digest('hex')
export async function registerRpg(app,db){
  const sessions=db.collection('rpg_sessions')
  const games=db.collection('rpg_games')
  await sessions.createIndex({expires:1},{expireAfterSeconds:0})
  await games.createIndex({'state.record':-1})
  for(const file of ['index.html','style.css','play.js','game.js','actors.png','items.png','vault.png','party.png','phaser.js']){
    const path=file==='phaser.js'?createRequire(import.meta.url).resolve('phaser/dist/phaser.min.js'):new URL('./rpg/'+file,import.meta.url)
    const mime={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',png:'image/png'}[file.split('.').pop()]
    app.get(file==='index.html'?'/rpg':'/rpg/'+file,async (_,reply)=>reply.type(mime)
      .header('Cache-Control',mime==='image/png'?'public, max-age=86400':'no-cache')
      .header('Referrer-Policy','no-referrer').send(await readFile(path)))
  }
  app.post('/rpg/action',{bodyLimit:512},async (req,reply)=>{
    reply.header('Cache-Control','no-store')
    const token=req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
    const session=token && await sessions.findOne({_id:hash(token),expires:{$gt:new Date()}})
    if(!session)return reply.code(401).send({})
    const _id=session.player
    const {action,version,id}=req.body||{}
    if(action==='board'){
      const leaders=await games.find({'state.record':{$gt:0}},{projection:{'state.record':1}})
        .sort({'state.record':-1}).limit(10).toArray()
      return leaders.map(row=>({name:row._id===_id?'Kamu':'Ksatria '+hash(row._id).slice(0,6).toUpperCase(),wave:row.state.record}))
    }
    if(action==='load'){
      await games.updateOne({_id},{$setOnInsert:{state:fresh()}},{upsert:true})
    }
    const game=await games.findOne({_id})
    if(!game)return reply.code(409).send({})
    const {state}=game
    if(!state.party){
      migrate(state)
      await games.updateOne({_id,'state.party':{$exists:false}},{$set:{state}})
      return (await games.findOne({_id})).state
    }
    if(action==='load'||state.version!==version)return state
    const strike=action==='turn'
    if(strike && Date.now()<game.next)return state
    const event=step(state,action,id)
    if(!event)return state
    const result=await games.updateOne({_id,'state.version':version},{$set:{state,...(strike?{next:Date.now()+(event.ult?380:180)}:{})}})
    return result.modifiedCount?{...state,event}:(await games.findOne({_id})).state
  })
  return async jid=>{
    const token=randomBytes(32).toString('hex')
    await sessions.insertOne({_id:hash(token),player:hash(jid),expires:new Date(Date.now()+86400000)})
    return token
  }
}
