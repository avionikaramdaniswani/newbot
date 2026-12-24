import {createHash,randomBytes,randomInt} from 'node:crypto'
import {createRequire} from 'node:module'
import {readFile,readdir} from 'node:fs/promises'
import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
import {fresh,step,migrate} from './rpg/game.js'

const hash=value=>createHash('sha256').update(value).digest('hex')
export async function registerRpg(app,db){
  const sessions=db.collection('rpg_sessions')
  const games=db.collection('rpg_games')
  await sessions.createIndex({expires:1},{expireAfterSeconds:0})
  await games.createIndex({'state.record':-1})
  await games.createIndex({nicknameKey:1},{unique:true,sparse:true})
  await games.createIndex({'profile.playerId':1},{unique:true,sparse:true})
  // Serve a single transparent sprite so opening a profile never loads the full atlas.
  const sprites=new Map()
  async function figure(index){
    const file=new URL('./rpg/fighter'+Math.floor(index/8)+'.png',import.meta.url)
    const source=sharp(fileURLToPath(file))
    const {width,height}=await source.metadata()
    const x=index%4,y=Math.floor(index%8/4)
    const left=Math.round(width*x/4),top=Math.round(height*y/2)
    const tile=await source.extract({left,top,width:Math.round(width*(x+1)/4)-left,
      height:Math.round(height*(y+1)/2)-top}).png().toBuffer()
    return sharp(tile).trim({threshold:25}).resize({height:224}).webp({quality:94}).toBuffer()
  }
  app.get('/rpg/figure/:file',async (req,reply)=>{
    const match=/^([5-9]|[12]\d|3[0-5])\.webp$/.exec(req.params.file)
    if(!match)return reply.code(404).send()
    const index=Number(match[1])-5
    if(!sprites.has(index))sprites.set(index,figure(index).catch(err=>{sprites.delete(index);throw err}))
    return reply.type('image/webp').header('Cache-Control','public, max-age=86400').send(await sprites.get(index))
  })
  for(const file of ['actors','items','party','heroes','atlas0','atlas1','atlas2','atlas3','ink0','ink1','ink2','ink3']){
    let cache
    app.get('/rpg/'+file+'.webp',async (_,reply)=>{
      cache??=sharp(fileURLToPath(new URL('./rpg/'+file+'.png',import.meta.url))).resize(file.startsWith('ink')?1080:file.startsWith('atlas')?1600:file==='heroes'?1200:file==='party'?512:888)
        .webp({quality:90}).toBuffer().catch(error=>{cache=null;throw error})
      return reply.type('image/webp').header('Cache-Control','public, max-age=86400').send(await cache)
    })
  }
  for(const file of ['index.html','gear.js','inventory.js','gearCatalog.js','summon.js','haven.js','style.css','grove.css','sun.css','art.webp','shrine.webp','glade.webp','nunito-latin-900-normal.woff2','nunito-license.txt','play.js','skills.js','game.js','heroes.js','figures.js','combat.js','kael.js','sky.js','lantern-forest.png','actors.png','items.png','vault.png','party.png','phaser.js']){
    const path=file==='phaser.js'?createRequire(import.meta.url).resolve('phaser/dist/phaser.min.js'):new URL('./rpg/'+file,import.meta.url)
    const mime={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',webp:'image/webp',woff2:'font/woff2',txt:'text/plain',png:'image/png'}[file.split('.').pop()]
    app.get(file==='index.html'?'/rpg':'/rpg/'+file,async (_,reply)=>reply.type(mime)
      .header('Cache-Control',mime==='image/png'?'public, max-age=86400':'no-cache')
      .header('Referrer-Policy','no-referrer').send(await readFile(path)))
  }
  const gearRoot=new URL('../../Asset/Equipment/Compact/',import.meta.url)
  for(const file of await readdir(gearRoot,{recursive:true})){
    const asset=file.replaceAll('\\','/')
    if(!/^[a-z-]+\/[0-5]\.webp$/.test(asset))continue
    app.get('/rpg/gear/'+asset,async (_,reply)=>reply.type('image/webp')
      .header('Cache-Control','public, max-age=86400').send(await readFile(new URL(asset,gearRoot))))
  }
  const hdRoot=new URL('../../Asset/Heroes/',import.meta.url)
  for(const file of await readdir(hdRoot,{recursive:true})){
    const asset=file.replaceAll('\\','/')
    if(!/^(?:animations\.json|(?:Detail|Battle|Compact)\/[\w/-]+\.(?:json|png|webp))$/.test(asset))continue
    const path=new URL(asset,hdRoot)
    app.get('/rpg/hd/'+asset,async (_,reply)=>reply
      .type(asset.endsWith('.png')?'image/png':asset.endsWith('.webp')?'image/webp':'application/json')
      .header('Cache-Control','public, max-age=86400').send(await readFile(path)))
  }
  app.post('/rpg/action',{bodyLimit:24576},async (req,reply)=>{
    reply.header('Cache-Control','no-store')
    const token=req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
    const session=token && await sessions.findOne({_id:hash(token),expires:{$gt:new Date()}})
    if(!session)return reply.code(401).send({})
    const _id=session.player
    const {action,version,id,nickname,avatar}=req.body||{}
    let game=await games.findOne({_id})
    if(!game&&action!=='register')return {register:true}
    const editing=action==='profile'
    if(!game?.profile||editing){
      const legacy=game&&!game.profile&&!editing
      if(!legacy&&(typeof nickname!=='string'||!/^[a-zA-Z0-9_]{3,16}$/.test(nickname)||
        !Number.isInteger(avatar)||avatar<0||avatar>4))return reply.code(400).send({error:'Periksa nickname dan avatar.'})
      for(let attempt=0;attempt<5;attempt++){
        const playerId=game?.profile?.playerId??randomInt(10000000,100000000)
        const profile={playerId,nickname:legacy?'Ksatria_'+playerId:nickname,avatar:legacy?1:avatar,
          joined:game?.profile?.joined??new Date()}
        const fields={profile,nicknameKey:profile.nickname.toLowerCase()}
        try{
          if(!game)await games.insertOne({_id,...fields,state:fresh()})
          else await games.updateOne(legacy?{_id,profile:{$exists:false}}:{_id},{$set:fields})
          break
        }catch(err){
          if(err.code!==11000)throw err
          if(err.keyPattern?._id)break
          if(!legacy&&err.keyPattern?.nicknameKey)return reply.code(409).send({error:'Nickname sudah dipakai.'})
          if(attempt===4)throw err
        }
      }
      game=await games.findOne({_id})
    }
    if(editing)return game.profile
    if(action==='board'){
      const leaders=await games.find({'state.record':{$gt:0}},{projection:{'state.record':1,'profile.nickname':1}})
        .sort({'state.record':-1}).limit(10).toArray()
      return leaders.map(row=>({name:(row.profile?.nickname??'Ksatria '+hash(row._id).slice(0,6).toUpperCase())+(row._id===_id?' (Kamu)':''),wave:row.state.record}))
    }
    const {state}=game
    const enter=action==='enter'||action==='register'
    if(!state.gearVersion||!state.capacity||!state.previousAccess||!state.boostItems||enter){
      const legacy=!state.gearVersion||!state.capacity||!state.previousAccess||!state.boostItems
      const previous=state.version
      migrate(state)
      if(legacy)state.version++
      else return {...state,profile:game.profile}
      await games.updateOne({_id,'state.version':previous},{$set:{state}})
      return {...(await games.findOne({_id})).state,profile:game.profile}
    }
    if(action==='load'||state.version!==version)return state
    const strike=action==='turn'
    if(strike && Date.now()<game.next)return state
    const event=step(state,action,id,()=>randomInt(0x100000000)/0x100000000)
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
