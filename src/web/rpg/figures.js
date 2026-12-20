import {heroes,paintedHeroes} from './heroes.js?v=art42'

let current
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const colors={Api:'#ffad59',Air:'#86deff',Cahaya:'#ffdf92',Es:'#cafaff',Petir:'#c5b5ff',
  Kegelapan:'#ca99ff',Bumi:'#efbd73',Angin:'#bcffb1',Divine:'#ffbfe5',Void:'#a68aff'}
const speeds={Tank:3150,Fighter:2200,Archer:2460,Mage:2900,Healer:3200,Assassin:1950}

let manifest
async function showChibi(host,hero){
  const canvas=document.createElement('canvas')
  canvas.className='idleCanvas'
  canvas.style.cssText='width:auto!important;height:90%!important;bottom:5%;image-rendering:auto;pointer-events:auto;cursor:pointer'
  canvas.setAttribute('role','button')
  canvas.setAttribute('aria-label','Lihat animasi '+hero.name)
  canvas.tabIndex=0
  canvas.width=canvas.height=512
  host.replaceChildren(canvas)
  function staticPose(){
    const preview=new Image()
    preview.onerror=()=>{canvas.style.background='center / contain no-repeat url(/rpg/hd/Detail/'+hero.name+'/portrait-1024.png?v=art42)'}
    preview.src='/rpg/hd/Detail/'+hero.name+'/hero-768.png?v=art42'
    canvas.style.background='center / contain no-repeat url('+preview.src+')'
  }
  if(paintedHeroes.has(hero.name)){
    staticPose()
    canvas.style.aspectRatio='1'
    canvas.style.maxWidth='100%'
    canvas.style.transformOrigin='50% 95%'
    const ctx=canvas.getContext('2d')
    let start=-Infinity,ultimate=false
    canvas.onkeydown=e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();canvas.click()}
    }
    canvas.onclick=e=>{
      if(reduced.matches)return
      start=performance.now()
      ultimate=e.detail?.pose==='ultimate'
    }
    current={draw(time){
      if(!canvas.isConnected||reduced.matches)return
      const phase=time*2*Math.PI/speeds[hero.role]
      const p=Math.min(1,Math.max(0,(performance.now()-start)/(ultimate?930:560)))
      const pulse=Math.sin(p*Math.PI)
      const dx=ultimate?0:Math.sin(2*Math.PI*p)*-12*pulse
      canvas.style.translate=dx+'% '+(-1.1*(1-Math.cos(phase))-pulse*(ultimate?8:3))+'%'
      canvas.style.rotate=(Math.sin(phase)*1.2+dx*.65)+'deg'
      ctx.clearRect(0,0,512,512)
      ctx.fillStyle=colors[hero.element]||'#ffe9a4'
      for(let j=0;j<14;j++){
        const a=j*2.4+phase*.3
        const radius=165+42*Math.sin(j)+pulse*35
        const x=256+radius*Math.cos(a),y=268+radius*Math.sin(a)
        ctx.globalAlpha=.25+.24*Math.sin(j+phase*2)+pulse*.45
        const r=3+pulse*(ultimate?10:4)
        ctx.fillRect(x-1,y-r,2,2*r)
        ctx.fillRect(x-r,y-1,2*r,2)
      }
    }}
    return
  }
  if(reduced.matches){
    staticPose()
    canvas.removeAttribute('tabindex')
    canvas.setAttribute('role','img')
    canvas.setAttribute('aria-label',hero.name)
    return
  }
  const loading=document.createElement('span')
  loading.textContent='Memuat…'
  loading.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:12px;color:white;text-shadow:0 1px 4px black'
  const wait=setTimeout(()=>{if(canvas.isConnected)host.append(loading)},350)
  const ctx=canvas.getContext('2d')
  // Scale directly from the source frame to physical pixels, including after rotation.
  function sizePreview(){
    const cssSize=Math.max(1,Math.round(host.clientHeight*.9))
    const pixels=Math.min(1024,Math.round(cssSize*(window.devicePixelRatio||1)))
    canvas.style.setProperty('width',cssSize+'px','important')
    canvas.style.setProperty('height',cssSize+'px','important')
    canvas.style.left=Math.round((host.clientWidth-cssSize)/2)+'px'
    canvas.style.bottom=Math.round((host.clientHeight-cssSize)/2)+'px'
    canvas.style.transform='none'
    if(canvas.width!==pixels||canvas.height!==pixels){
      canvas.width=canvas.height=pixels
      ctx.imageSmoothingEnabled=true
      ctx.imageSmoothingQuality='high'
      frame=-1
    }
  }
  const actions=['attack_1','attack_2','attack_3','ultimate','run','hit','death','victory']
  let turn=0,busy=true,animations,idle
  async function load(action){
    const spec=animations[action]
    const url='/rpg/hd/'+spec.asset
    const response=await fetch(url)
    if(!response.ok)throw Error('Atlas')
    const {textures}=await response.json()
    const frames=new Map()
    await Promise.all(textures.map(async page=>{
      const img=new Image()
      img.src=url.slice(0,url.lastIndexOf('/')+1)+page.image
      await img.decode()
      for(const entry of page.frames)frames.set(entry.filename,{img,...entry})
    }))
    const sequence=Array.from({length:spec.count},(_,i)=>{
      const entry=frames.get(spec.framePrefix+String(i).padStart(spec.zeroPad,'0'))
      if(!entry)throw Error('Frame')
      return entry
    })
    return {sequence,frames:spec.count,fps:spec.fps}
  }
  try{
    manifest??=fetch('/rpg/hd/animations.json?v=party38').then(r=>{
      if(!r.ok)throw Error('Manifest')
      return r.json()
    }).catch(err=>{manifest=null;throw err})
    animations=(await manifest).heroes[hero.name].battle
    if(!canvas.isConnected)return
    idle=await load('idle')
    if(!canvas.isConnected)return
  }catch{
    if(!canvas.isConnected)return
    staticPose()
    canvas.setAttribute('aria-label','Coba lagi animasi '+hero.name)
    canvas.onclick=()=>showChibi(host,hero)
    return
  }finally{
    clearTimeout(wait)
    loading.remove()
  }
  let clip,start,frame
  function play(next){
    clip=next
    start=performance.now()
    frame=-1
    draw(start)
  }
  let previousHeight,previousWidth,previousScale
  function draw(now){
    if(!canvas.isConnected)return
    if(previousHeight!==host.clientHeight||previousWidth!==host.clientWidth||previousScale!==window.devicePixelRatio){
      previousHeight=host.clientHeight
      previousWidth=host.clientWidth
      previousScale=window.devicePixelRatio
      sizePreview()
    }
    const n=Math.floor(Math.max(0,now-start)*clip.fps/1000)
    if(clip!==idle&&n>=clip.frames){
      busy=false
      return play(idle)
    }
    const i=reduced.matches&&clip===idle?0:n%clip.frames
    if(frame===i)return
    frame=i
    // Restore trimmed atlas offsets in the logical 512px cell.
    const {img,frame:src,spriteSourceSize:dst,sourceSize}=clip.sequence[i]
    const scale=canvas.width/sourceSize.w
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(img,src.x,src.y,src.w,src.h,dst.x*scale,dst.y*scale,dst.w*scale,dst.h*scale)
  }
  current={draw}
  play(idle)
  busy=false
  canvas.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();canvas.click()}
  }
  canvas.onclick=async e=>{
    if(busy)return
    busy=true
    try{
      const next=await load(e.detail?.pose||actions[turn%actions.length])
      if(!canvas.isConnected)return
      play(next)
      turn++
    }catch{busy=false}
  }
}

export function showFigure(host,index,name,portraits){
  current=null
  host.style.backgroundImage='url(/rpg/lantern-forest.png)'
  if(heroes[index].pack)return showChibi(host,heroes[index])
  const img=new Image()
  img.onerror=()=>{
    const retry=document.createElement('button')
    retry.textContent='Muat ulang '+name
    retry.onclick=()=>showFigure(host,index,name,portraits)
    host.replaceChildren(retry)
  }
  img.onload=()=>{
    if(!host.isConnected)return
    const canvas=document.createElement('canvas')
    canvas.className='idleCanvas'
    canvas.setAttribute('role','img')
    canvas.setAttribute('aria-label',name)
    host.replaceChildren(canvas)
    const ctx=canvas.getContext('2d')
    const {role,element}=heroes[index]
    current={ctx,img,index,period:speeds[role]+(index%4)*80,color:colors[element],last:-Infinity}
    animateFigure(0)
  }
  const slot=heroes[index].originalSlot
  img.src=slot<5?portraits[slot]:'/rpg/figure/'+slot+'.webp'
}

export function animateFigure(time){
  if(!current)return
  if(current.draw)return current.draw(time)
  const {ctx,img,index,period,color,last}=current
  const canvas=ctx.canvas
  if(!canvas.isConnected||time-last<40)return
  const width=canvas.clientWidth,height=canvas.clientHeight
  if(!width||!height)return
  const resize=canvas.width!==width||canvas.height!==height
  if(!resize&&reduced.matches&&last>=0)return
  if(resize){
    canvas.width=width
    canvas.height=height
    ctx.imageSmoothingEnabled=false
  }
  current.last=time
  ctx.clearRect(0,0,width,height)
  const p=reduced.matches?0:time*2*Math.PI/period
  const scale=Math.min(height*.65/img.height,width*.68/img.width)
  const w=Math.round(img.width*scale),h=Math.round(img.height*scale)
  const x=Math.round((width-w)/2),y=Math.round(height*.83)-h
  const lift=Math.round(h*.014*(1-Math.cos(p)))
  const sway=Math.round(Math.sin(p)*h*.008)
  // Rigid layers overlap at the belt and knees. Boots never slide.
  const layer=(top,bottom,dx,dy)=>{
    const a=Math.round(h*top),b=Math.round(h*bottom)
    ctx.save()
    ctx.beginPath()
    ctx.rect(x+dx,y+a+dy,w,b-a)
    ctx.clip()
    ctx.drawImage(img,x+dx,y+dy,w,h)
    ctx.restore()
  }
  layer(.76,1,0,0)
  layer(.58,.81,0,-Math.round(lift*.45))
  layer(0,.64,sway,-lift)
  if(reduced.matches)return

  // Independent drifting motes, kept outside the face and weapon silhouette.
  for(let i=0;i<10;i++){
    const age=(time/(1700+i*103)+i*.371)%1
    const side=i%2?1:-1
    const px=Math.round(width/2+side*(w*(.34+i%3*.09)+9*Math.sin(6*age+i)))
    const py=Math.round(height*.84-h*age*.96)
    ctx.globalAlpha=.85*Math.sin(Math.PI*age)
    ctx.fillStyle=color||'#ffe9bb'
    ctx.fillRect(px,py,2,2)
    if(i%3===0&&age>.36&&age<.56){
      ctx.fillRect(px-2,py,6,1)
      ctx.fillRect(px,py-2,1,6)
    }
  }
  ctx.globalAlpha=1
}
