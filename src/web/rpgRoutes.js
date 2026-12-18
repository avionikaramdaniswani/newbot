import {createHash,randomBytes} from 'node:crypto'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {fresh,step} from './rpg/game.js'

const hash=value=>createHash('sha256').update(value).digest('hex')
export async function registerRpg(app,db){
  const sessions=db.collection('rpg_sessions')
  const games=db.collection('rpg_games')
  await sessions.createIndex({expires:1},{expireAfterSeconds:0})
  for(const file of ['index.html','style.css','play.js','game.js','actors.png','items.png','vault.png','phaser.js']){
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
    if(action==='load'){
      await games.updateOne({_id},{$setOnInsert:{state:fresh()}},{upsert:true})
    }
    const game=await games.findOne({_id})
    if(!game)return reply.code(409).send({})
    const {state}=game
    if(action==='load'||state.version!==version)return state
    const strike=['hit','skill'].includes(action)
    if(strike && Date.now()<game.next)return state
    if(!step(state,action,id))return state
    const result=await games.updateOne({_id,'state.version':version},{$set:{state,...(strike?{next:Date.now()+650}:{})}})
    return result.modifiedCount?state:(await games.findOne({_id})).state
  })
  return async jid=>{
    const token=randomBytes(32).toString('hex')
    await sessions.insertOne({_id:hash(token),player:hash(jid),expires:new Date(Date.now()+86400000)})
    return token
  }
}
