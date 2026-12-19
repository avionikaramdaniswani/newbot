import {heroes} from './heroes.js?v=ur3'

let backdrop,current
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const colors={Api:'#ffad59',Air:'#86deff',Cahaya:'#ffdf92',Es:'#cafaff',Petir:'#c5b5ff',
  Kegelapan:'#ca99ff',Bumi:'#efbd73',Angin:'#bcffb1',Divine:'#ffbfe5',Void:'#a68aff'}
const speeds={Tank:3150,Fighter:2200,Archer:2460,Mage:2900,Healer:3200,Assassin:1950}

export function showFigure(host,index,name,portraits){
  current=null
  backdrop??=document.getElementById('sky').toDataURL()
  host.style.backgroundImage='url('+backdrop+')'
  const {pack}=heroes[index]
  if(pack){
    const figure=document.createElement('div')
    figure.className='idleCanvas'
    figure.setAttribute('role','img')
    figure.setAttribute('aria-label',name)
    figure.style.cssText='aspect-ratio:1;height:80%;bottom:8%;max-width:none;background:url(/rpg/'+pack+'/idle.png) 0 0/400% 100% no-repeat'
    host.replaceChildren(figure)
    if(reduced.matches||!figure.animate)return
    const frames=[{backgroundPositionX:'0%'},{backgroundPositionX:'133.333333%'}]
    const idle=figure.animate(frames,{duration:800,easing:'steps(4,end)',iterations:Infinity})
    figure.setAttribute('role','button')
    figure.setAttribute('aria-label','Lihat serangan '+name)
    figure.tabIndex=0
    let turn=0,busy=false
    figure.onkeydown=e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();figure.click()}
    }
    figure.onclick=async()=>{
      if(busy)return
      busy=true
      const action=['attack_1','attack_2','attack_3','ultimate','run','hit','death','victory'][turn%8]
      const sheet=new Image()
      sheet.src='/rpg/'+pack+'/'+action+'.png'
      try{
        await sheet.decode()
        if(!figure.isConnected)return
        idle.pause()
        figure.style.backgroundImage='url('+sheet.src+')'
        await figure.animate(frames,{duration:action==='ultimate'?840:600,easing:'steps(4,end)'}).finished
        turn++
      }catch{ /* Keep the idle pose if loading fails. */ }
      finally{
        figure.style.backgroundImage='url(/rpg/'+pack+'/idle.png)'
        idle.play()
        busy=false
      }
    }
    return
  }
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
