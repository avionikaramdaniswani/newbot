const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>x*x*(3-2*x)
const out=x=>1-(1-x)**3
const pi=Math.PI
const palette=[0x54dfff,0xff9a39,0xb3fa63,0xc17aff,0x59ffc0]
const white=0xfffbe2

// Shuffle in sets of three, including across the boundary between sets.
export function nextMotion(unit,random=Math.random){
  if(!unit.moves?.length)unit.moves=[0,1,2]
  const choices=unit.moves.filter(m=>m!==unit.lastMove)
  const move=choices[Math.floor(random()*choices.length)]
  unit.moves.splice(unit.moves.indexOf(move),1)
  unit.lastMove=move
  return move
}

function poseHero({sprite,pack},action,frame){
  const key=pack+'-'+action
  if(sprite.texture.key!==key||sprite.frame.name!==frame)sprite.setTexture(key,frame).setOrigin(.5,141/160)
}

// The shadow stays on the ground, including during jumps and knockback.
export function idle(units,time){
  units.forEach(({sprite,node,moving},i)=>{
    if(moving||!node.visible)return
    if(units[i].pack){
      const elapsed=time-units[i].victoryAt
      if(elapsed>=0&&elapsed<520)poseHero(units[i],'victory',Math.floor(elapsed/130))
      else poseHero(units[i],'idle',Math.floor(time/200)%4)
      return
    }
    const bat=sprite.frame.name==='p5'
    const wave=Math.sin(time/(bat?143:315)+i*1.7)
    sprite.y=bat?-11+wave*7:wave*1.6
    sprite.angle=wave*(bat?5:1.2)
  })
}

export function attack(scene,units,e,speed){
  const actor=units[e.from],victim=units[e.to]
  const {node,sprite}=actor
  const target=victim.sprite
  const ranged=e.from>=2&&e.from<=4
  const enemy=e.from>=5,dir=enemy?-1:1
  const color=palette[e.from]??0xff5367
  const heavy=e.ult||e.crit
  const motion=nextMotion(actor)
  const leap=motion===1
  const sweep=motion===2
  const kael=e.from===1
  const duration=(e.ult?1200:kael?[860,990,930][motion]:e.heal?760:[580,790,690][motion])/speed
  const impact=e.ult?.54:[.43,.56,.49][motion]
  const x=node.x,y=node.y,tx=victim.node.x,ty=victim.node.y
  const mid=ty-target.displayHeight*.48
  const reach=tx-dir*(target.displayWidth*.27+27)
  const fx=scene.add.graphics().setDepth(650)
  const text=scene.add.text(tx,mid,(e.heal?'+':'−')+e.amount+(e.crit?'!':''),{
    font:'bold '+(heavy?26:20)+'px Arial',color:e.heal?'#8effba':enemy?'#ff9c94':heavy?'#ffcf42':'#fff6cc',
    stroke:'#151129',strokeThickness:4
  }).setOrigin(.5).setDepth(700).setVisible(false)
  const sparks=Array.from({length:e.ult?30:heavy?22:14},(_,i)=>{
    const a=2*pi*(i+Math.random())/(e.ult?30:heavy?22:14)
    const r=(24+Math.random()*42)*(e.ult?1.45:1)
    return {dx:Math.cos(a)*r,dy:Math.sin(a)*r,size:2+Math.floor(Math.random()*3)}
  })
  function line(ax,ay,bx,by,width,tint,alpha=1){
    fx.lineStyle(width,tint,alpha).lineBetween(ax,ay,bx,by)
  }
  function glow(px,py,r){
    for(let i=3;i>0;i--)fx.fillStyle(color,.14).fillCircle(px,py,r*i)
    fx.fillStyle(white,1).fillCircle(px,py,r*.72)
  }
  function slash(t,flip){
    const a=clamp(t),radius=e.ult?54:38
    const point=u=>[tx+dir*(Math.sin(u*pi)*radius-22),mid+flip*(u-.5)*radius*2.4]
    for(let i=0;i<20;i++){
      const u=a*1.65-i/20
      if(u<0||u>1)continue
      const width=(1-i/20)*Math.sin(u*pi)
      line(...point(u),...point(u+.06),16*width+1,color,.65)
      line(...point(u),...point(u+.06),6*width+1,white)
    }
  }
  function projectile(p,lane=0){
    const ax=x+29,ay=y-55-(leap?24:0)
    const arc=leap?78:sweep?lane*42:6
    const pos=u=>[ax+(tx-ax)*u,ay+(mid-ay)*u-4*arc*u*(1-u)]
    const [px,py]=pos(p)
    for(let i=1;i<=12;i++){
      const u=p-i*.025
      if(u<0)break
      const [a,b]=pos(u)
      line(a,b,...pos(u+.03),e.ult?10:5,color,(13-i)/15)
      fx.fillStyle(white,(13-i)/13).fillRect(a,b+6*Math.sin(i+p*12),2,2)
    }
    if(e.from===2){
      const angle=Math.atan2(mid-ay-4*arc*(1-2*p),tx-ax)
      const c=Math.cos(angle),s=Math.sin(angle)
      line(px,py,px-c*29,py-s*29,3,white)
      for(const side of [-1,1])line(px,py,px-c*9+s*side*5,py-s*9-c*side*5,3,color)
    }else glow(px,py,lane?4:e.ult?11:6)
  }
  function channel(p){
    if(e.heal){
      // Vines spiral up, descending motes, or a growing protection circle.
      for(let i=0;i<8;i++){
        const a=i*pi/4+p*3
        const r=leap?26:sweep?36*p:19
        const px=tx+Math.cos(a)*r
        const py=ty+Math.sin(a)*r*.33-(leap?100*(1-p):sweep?3:72*p)
        line(px-3,py,px+3,py,2,white)
        line(px,py-3,px,py+3,2,color)
      }
      fx.lineStyle(2,color,p).strokeEllipse(tx,ty,68*p,19*p)
    }else if(e.from===3&&leap){
      // A lightning strike from above the marked target.
      fx.lineStyle(2,color,p).strokeEllipse(tx,ty,70,17)
      const bolt=out(clamp((p-.46)/.54))
      for(let i=0;i<10*bolt;i++){
        const a=mid-120+i*12
        const dx=j=>j===10?0:Math.sin(j*17+Math.floor(p*9))*12
        line(tx+dx(i),a,tx+dx(i+1),a+12,8,color,.7)
        line(tx+dx(i),a,tx+dx(i+1),a+12,2,white)
      }
    }else if(e.from===4&&sweep){
      const end=x+29+(tx-x-29)*out(p)
      const h=y-55+(mid-y+55)*out(p)
      line(x+29,y-55,end,h,11,color,.45)
      line(x+29,y-55,end,h,3,white)
      glow(end,h,6)
    }else{
      projectile(p)
      if(sweep||e.ult){projectile(p,-1);projectile(p,1)}
    }
  }
  function cleave(p){
    const fade=Math.sin(pi*p)
    if(leap){
      const r=out(p)*54
      fx.lineStyle(3,color,1-p).strokeEllipse(tx,ty,r*2,r*.6)
      for(const side of [-1,1]){
        for(let i=0;i<4;i++){
          const px=tx+side*(i+1)*11
          const top=ty-((4-i)*12)*fade
          fx.fillStyle(color,.75*fade).fillTriangle(px-5,ty,px+5,ty,px+side*6,top)
        }
      }
    }else if(sweep){
      for(const d of [-1,1]){
        const span=out(p)*43
        line(tx-span,mid-d*span*.66,tx+span,mid+d*span*.66,9,color,fade*.65)
        line(tx-span,mid-d*span*.66,tx+span,mid+d*span*.66,2,white,fade)
      }
    }
  }
  actor.moving=victim.moving=true
  node.setDepth(600)
  let hit=false
  const ghosts=kael?Array.from({length:3},()=>scene.add.image(x,y,'actors','p1')
    .setOrigin(sprite.originX,sprite.originY).setScale(sprite.scaleX).setDepth(599).setAlpha(0)):[]
  const history=[]
  function swordMotion(t,travel,reaction){
    // Hand-painted frames share the same pixel scale and floor anchor.
    const windup=leap?.20:.13
    const pose=t<impact-windup?'p1':t<impact-.045?'p2':
      reaction<.32?'p3':e.ult&&reaction<.46?'p2':
      e.ult&&reaction<.66?'p3':'p0'
    if(sprite.frame.name!==pose)sprite.setFrame(pose)
    const advance=smooth(clamp(t/(impact-.035)))
    const retreat=smooth(clamp((reaction-.32)/.68))
    node.x=x+(reach-x-12)*advance*(1-retreat)
    node.y=y+(ty-y)*advance*(1-retreat)+(sweep?Math.sin(advance*pi)*23:0)
    sprite.angle=pose==='p2'?-12:pose==='p3'?8*(1-reaction):0
    sprite.y=-(leap?58:6)*Math.sin(pi*advance)-19*Math.sin(pi*retreat)
    history.unshift({x:node.x,y:node.y+sprite.y,pose:sprite.frame.name})
    if(history.length>7)history.pop()
    ghosts.forEach((ghost,i)=>{
      const sample=history[2+i*2]
      if(!sample||travel>=1||Math.abs(node.x-sample.x)<6){ghost.setAlpha(0);return}
      ghost.setPosition(sample.x,sample.y).setFrame(sample.pose).setAlpha((3-i)*.085)
    })
  }
  function draw(t){
    fx.clear()
    if(actor.pack)poseHero(actor,e.ult?'ultimate':'attack_'+(motion+1),Math.min(3,Math.floor(2*t/impact)))
    if(victim.pack&&!e.heal&&t>=impact)poseHero(victim,e.remaining?'hit':'death',Math.min(3,Math.floor(4*(t-impact)/(1-impact))))
    const wind=impact*[.35,.26,.48][motion]
    const charge=smooth(clamp(t/wind))
    const travel=clamp((t-wind)/(impact-wind))
    const reaction=clamp((t-impact)/(1-impact))
    const back=smooth(clamp((reaction-(leap?.22:.11))/(leap?.74:.85)))
    const lunge=leap?travel:out(travel)
    const lean=charge*(1-travel)
    if(!ranged){
      const arc=Math.sin(pi*travel)
      const retreat=Math.sin(pi*back)
      node.x=x+(reach-x)*lunge*(1-back)-dir*(sweep?18:8)*lean
      node.y=y+(ty-y)*lunge*(1-back)+(sweep?28*arc-22*retreat:0)
      sprite.y=-arc*(leap?64:7)-retreat*(leap?14:24)
      sprite.angle=dir*((leap?-26:-10)*lean+13*lunge*(1-back)-8*retreat)
      if(kael)swordMotion(t,travel,reaction)
      if(travel>0&&reaction<.2){
        for(let j=0;j<4;j++){
          const px=node.x-dir*(12+j*5),py=node.y-20-j*8
          line(px,py,px-dir*(18+j*6),py+2,2,color,.65)
        }
      }
      if(t>impact-.09&&t<impact+.26&&!sweep)slash((t-impact+.09)/.35,leap?-dir:dir)
      if(reaction>0&&reaction<.8)cleave(reaction/.8)
      if(e.ult&&t>impact&&t<impact+.34)slash((t-impact)/.34,-dir)
    }else{
      sprite.y=-charge*(1-back)*(leap?25:e.from===2?4:11)
      sprite.x=(sweep?-9:5)*charge*(1-back)
      sprite.angle=-(leap?16:8)*lean+6*travel*(1-back)
      if(t<wind)glow(x+27,y-52,6*charge)
      else if(t<impact)channel(travel)
    }
    if(e.ult&&t<impact){
      const r=40*(1-charge)+12
      for(let j=0;j<8;j++){
        const a=j*pi/4+t*9
        fx.fillStyle(color,.95).fillRect(node.x+Math.cos(a)*r,node.y-40+Math.sin(a)*r,4,4)
      }
      fx.lineStyle(2,color,.8).strokeEllipse(node.x,node.y,78,19)
    }
    if(t<impact)return
    if(!hit){
      hit=true
      if(heavy&&!e.heal)scene.cameras.main.shake(110/speed,.006)
      victim.fill.scaleX=e.remaining/victim.max
    }
    const fade=1-reaction
    const burst=out(reaction)
    const kick=Math.sin(pi*clamp(reaction*2.6))
    if(!e.heal){
      target.x=dir*kick*(heavy?15:8)
      target.y=-(sweep?16:leap?5:0)*kick
      target.angle=dir*kick*10
      if(reaction<.19)target.setTintFill(white)
      else target.clearTint()
      if(!e.remaining)target.alpha=e.to===1?clamp((1-reaction)*4):clamp(1.5-2*reaction)
    }
    if(reaction<.45)glow(tx,mid,14*(1-reaction/.45))
    fx.lineStyle(3,color,fade*.85)
    if(e.heal)fx.strokeEllipse(tx,ty,burst*84,burst*22)
    else fx.strokeCircle(tx,mid,burst*(heavy?48:30))
    sparks.forEach(({dx,dy,size},i)=>{
      const px=tx+dx*burst*(e.heal?.55:1)
      const py=e.heal?ty-10-burst*(55+dy*.5):mid+dy*burst+reaction*reaction*20
      fx.fillStyle(i%3?color:white,fade).fillRect(px,py,size,size)
      if(e.heal)fx.fillRect(px-size,py+1,size*3,2).fillRect(px+1,py-size,2,size*3)
      else line(px,py,px-dx*.17*fade,py-dy*.17*fade,size*.65,color,fade)
    })
    text.setVisible(true).setY(mid-26-34*burst).setAlpha(clamp(fade*4)).setScale(1+.3*kick)
  }
  return new Promise(resolve=>{
    scene.tweens.addCounter({from:0,to:1,duration,onUpdate:tween=>draw(tween.getValue()),
      onComplete:()=>{
        fx.destroy()
        text.destroy()
        ghosts.forEach(ghost=>ghost.destroy())
        if(kael)sprite.setFrame('p0')
          node.setPosition(x,y).setDepth(y)
        for(const u of [actor,victim]){
          u.sprite.setPosition(0,0).setAngle(0).setAlpha(1).clearTint()
          u.moving=false
        }
        if(!e.remaining)victim.node.setVisible(false)
        resolve()
      }})
  })
}
