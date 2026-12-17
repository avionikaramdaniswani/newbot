import {registerMeloloMedia} from './meloloMedia.js'
import {meloloApi} from './melolo.js'

export function registerDrama(app,request=fetch,credentials=[
  process.env.APISHORT_API_KEY,process.env.APISHORT_API_KEY_2,process.env.APISHORT_API_KEY_3
]){
  const keys=[...new Set([credentials].flat().map(k=>k?.trim()).filter(Boolean))].slice(0,3)
  const melolo=meloloApi(request,keys,registerMeloloMedia(app,request))
  app.get('/drama/api',async({query},reply)=>{
    const {path,page='1',q=''}=query
    const fail=(code,error)=>reply.code(code).send({error})
    reply.header('Cache-Control','no-store')
    if(typeof path!=='string'||typeof page!=='string'||!/^\d{1,4}$/.test(page)||!Number(page)||
       typeof q!=='string'||q.length>100)return fail(400,'Permintaan tidak valid')
    if(/^(detail\/\d+|episode\/\d+-\d+)$/.test(path))return fail(410,'Judul lama tidak tersedia di Melolo.')
    return melolo(query,reply)
  })
}
