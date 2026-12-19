import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {heroes} from '../src/web/rpg/heroes.js'

const root=new URL('../Asset/Heroes/',import.meta.url)
const json=async file=>JSON.parse(await readFile(new URL(file,root),'utf8'))
const manifest=await json('animations.json')
await mkdir(new URL('Compact/',root),{recursive:true})
const size=128,columns=16
const index={size,columns,origin:manifest.origin,heroes:{}}
for(const {name,pack} of heroes){
  if(!pack)continue
  if(process.argv.includes('--missing')){
    const old=await json('Compact/index.json')
    if(old.heroes[name]){index.heroes[name]=old.heroes[name];continue}
  }
  const clips=index.heroes[name]={}
  const tiles=[]
  for(const [action,spec] of Object.entries(manifest.heroes[name].battle)){
    const atlas=await json(spec.asset)
    const frames=new Map()
    for(const page of atlas.textures){
      const {data,info}=await sharp(fileURLToPath(new URL(page.image,new URL(spec.asset,root)))).ensureAlpha().raw().toBuffer({resolveWithObject:true})
      for(const f of page.frames)frames.set(f.filename,{data,info,...f})
    }
    clips[action]={start:tiles.length,count:spec.count,fps:spec.fps,impact:spec.actionFrame}
    for(let i=0;i<spec.count;i++){
      const {data,info,frame:f,spriteSourceSize:d,sourceSize:s,rotated}=frames.get(spec.framePrefix+String(i).padStart(spec.zeroPad,'0'))
      if(rotated||s.w!==512||s.h!==512)throw Error(action)
      const input=await sharp(data,{raw:info}).extract({left:f.x,top:f.y,width:f.w,height:f.h})
        .extend({left:d.x,top:d.y,right:s.w-d.x-f.w,bottom:s.h-d.y-f.h,background:'#00000000'}).png().toBuffer()
      const tile=await sharp(input).resize(size,size).png().toBuffer()
      tiles.push({input:tile,left:tiles.length%columns*size,top:Math.floor(tiles.length/columns)*size})
    }
  }
  await sharp({create:{width:columns*size,height:Math.ceil(tiles.length/columns)*size,channels:4,background:'#00000000'}})
    .composite(tiles).webp({quality:94}).toFile(fileURLToPath(new URL('Compact/'+name+'.webp',root)))
  console.log(name,tiles.length)
}
await writeFile(new URL('Compact/index.json',root),JSON.stringify(index,null,2)+'\n')
