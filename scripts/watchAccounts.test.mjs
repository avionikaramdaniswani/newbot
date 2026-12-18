import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import Fastify from 'fastify'
import {registerWatchAccounts} from '../src/web/watchAccounts.js'
import {registerAnimeSocial} from '../src/web/animeSocial.js'

function fixture(){
  const tables=new Map()
  function collection(name){
    if(tables.has(name))return tables.get(name)
    const rows=[]
    const matches=(row,filter)=>Object.entries(filter).every(([k,v])=>{
      if(v?.$gt!==undefined)return row[k]>v.$gt
      if(v?.$gte!==undefined)return row[k]>=v.$gte
      if(v?.$lt!==undefined)return row[k]<v.$lt
      if(v?.$exists!==undefined)return (k in row)===v.$exists
      if(v?.$in)return v.$in.includes(row[k])
      if(v?.$ne!==undefined)return row[k]!==v.$ne
      return row[k]===v
    })
    const table={
      async createIndex(){},
      async insertOne(row){rows.push(row)},
      async findOne(q){return structuredClone(rows.find(r=>matches(r,q)))},
      find(q){
        const result=rows.filter(r=>matches(r,q))
        return {async *[Symbol.asyncIterator](){yield* result},sort(){return this},limit(){return this},async toArray(){return structuredClone(result)}}
      },
      async findOneAndDelete(q){const i=rows.findIndex(r=>matches(r,q));if(i>=0)return rows.splice(i,1)[0]},
      async deleteOne(q){return this.findOneAndDelete(q)},
      async findOneAndUpdate(q,op,opts={}){
        let row=rows.find(r=>matches(r,q))
        const old=structuredClone(row)
        if(!row&&opts.upsert){row={_id:q._id,...op.$setOnInsert};rows.push(row)}
        if(!row)return null
        if(Array.isArray(op)){
          const stage=op[0].$set
          const limit=stage.watchMs.$add[1].$min
          if(limit){
            const now=stage.watchAt.$max[0]
            row.watchMs=(row.watchMs||0)+Math.min(limit[0],now-(row.watchAt??now))
            row.watchAt=now
          }else row.watchMs=(row.watchMs||0)+stage.watchMs.$add[1].$cond[2]
        }
        Object.assign(row,op.$set)
        for(const [key,n] of Object.entries(op.$inc||{}))row[key]=(row[key]||0)+n
        for(const key of Object.keys(op.$unset||{}))delete row[key]
        return opts.returnDocument==='before'?old:structuredClone(row)
      },
      async updateOne(q,op,opts){return {matchedCount:Number(!!await this.findOneAndUpdate(q,op,opts))}}
    }
    tables.set(name,table)
    return table
  }
  return {collection}
}

test('WhatsApp OTP, shared session, guest claim, combined rank, DM and logout',async t=>{
  const app=Fastify(),db=fixture()
  t.after(()=>app.close())
  let code
  const jid='628123456789@s.whatsapp.net'
  const socket={async sendMessage(to,{text}){
    assert.equal(to,jid)
    assert.match(text,/Mution ID/)
    code=text.match(/[0-9]{6}/)[0]
  }}
  const viewer='a'.repeat(64)
  const guest='guest:'+createHash('sha256').update(viewer).digest('hex')
  await db.collection('drama_profiles').insertOne({_id:guest,watchMs:4500})
  await db.collection('anime_profiles').insertOne({_id:jid,watchMs:2000,version:1})
  const central=await registerWatchAccounts(app,db,{withSession:fn=>fn({withTransaction:work=>work()})},()=>socket)
  const issue=await registerAnimeSocial(app,db,'anime',central)
  await registerAnimeSocial(app,db,'drama',central)
  await registerAnimeSocial(app,db,'cinema',central)
  await registerAnimeSocial(app,db,'drakor',central)
  let cookie='',id=''
  const post=(url,payload={},headers={})=>app.inject({url,method:'POST',payload,headers:{cookie,'x-watch-session':id,...headers}})
  const account=(action,extra={})=>post('/watch/account',{action,device:viewer,sessionId:id,...extra},{'x-sea-app':'watch'})
  assert.equal((await post('/watch/account',{action:'send'})).statusCode,403)
  const phone='08123456789'
  const {challenge}=(await account('send',{phone})).json()
  assert.match(challenge,/^[a-f0-9]{64}$/)
  assert.equal((await account('verify',{challenge,code:code==='111111'?'222222':'111111'})).statusCode,401)
  const session=await account('verify',{challenge,code})
  assert.equal(session.statusCode,200)
  assert.match(session.headers['set-cookie'],/Secure; HttpOnly; SameSite=Lax/)
  cookie=session.headers['set-cookie'].split(';')[0]
  id=session.json().id
  assert.equal((await account('verify',{challenge,code})).statusCode,401)
  assert.equal((await account('status')).json().guestMs,4500)
  assert.equal((await account('merge')).statusCode,200)
  assert.equal((await account('merge')).statusCode,200)
  const look={name:'Lily',avatar:'',banner:'',frame:'plain',bio:'Hello'}
  assert.equal((await post('/anime/profile',{look})).statusCode,200)
  const profile=(await post('/drama/profile')).json()
  assert.deepEqual(profile.look,look)
  assert.deepEqual((await post('/cinema/profile')).json().look,look)
  assert.deepEqual((await post('/drakor/profile')).json().look,look)
  assert.equal(profile.phoneTail,'6789')
  assert.equal(profile.watchMs,6500)
  assert.equal((await post('/drama/profile',{}, {'x-watch-session':'c'.repeat(64)})).statusCode,401)
  for(const scope of ['anime','drama','cinema','drakor']){
    const rows=(await post('/'+scope+'/leaderboard')).json()
    assert.deepEqual(rows,[{name:'Penonton privat',seconds:6,mine:true}])
  }
  await account('logout')
  assert.equal((await post('/anime/profile')).statusCode,401)
  assert.equal((await post('/drama/profile')).statusCode,401)
  cookie=''
  const dm=await account('login',{scope:'anime',login:await issue(jid)})
  cookie=dm.headers['set-cookie'].split(';')[0]
  id=dm.json().id
  assert.equal((await post('/drama/profile')).json().watchMs,6500)
})

test('Guest library merge keeps newer progress and does not import unverified seconds',()=>{
  const code=readFileSync(new URL('../src/web/anime/app.js',import.meta.url),'utf8')
  const merge=runInNewContext(code.slice(code.indexOf('function combineLibrary'),code.indexOf('async function importGuest'))+'\ncombineLibrary',{slug:x=>x,arr:x=>x||[]})
  const result=merge({progress:[{id:'1',updated:20,at:12}],saved:[{slug:'a'}]},
    {progress:[{id:'1',updated:10,at:4}],saved:[{slug:'a'},{slug:'b'}],guestWatchMs:999999})
  assert.equal(result.progress[0].at,12)
  assert.equal(result.saved.length,2)
  assert.equal(result.guestWatchMs,undefined)
})
