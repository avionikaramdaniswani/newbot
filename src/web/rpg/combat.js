const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>x*x*(3-2*x)
const out=x=>1-(1-x)**3
const pi=Math.PI
const palette=[0x54dfff,0xff9a39,0xb3fa63,0xc17aff,0x59ffc0]
const white=0xfffbe2

// The shadow stays on the ground, including during jumps and knockback.
export function idle(units,time){
  units.forEach(({sprite,node,moving},i)=>{
    if(moving||!node.visible)return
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
  const duration=(e.ult?1200:e.heal?700:640)/speed
  const impact=e.ult?.54:.46
  const x=node.x,y=node.y,tx=victim.node.x,ty=victim.node.y
  const mid=ty-target.displayHeight*.48
  const reach=tx-dir*(target.displayWidth*.27+27)
  const self=actor===victim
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
  function projectile(p){
    const ax=x+29,ay=y-55
    const arc=e.from===2?35:16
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
    }else glow(px,py,e.ult?11:6)
  }
  actor.moving=victim.moving=true
  node.setDepth(600)
  let hit=false
  const pose=frame=>{if(e.from===1&&sprite.frame.name!==frame)sprite.setFrame(frame)}
  function draw(t){
    fx.clear()
    const wind=impact*.39
    const charge=smooth(clamp(t/wind))
    const travel=clamp((t-wind)/(impact-wind))
    const reaction=clamp((t-impact)/(1-impact))
    const back=smooth(clamp((reaction-.19)/.74))
    const lunge=(1-Math.cos(pi*travel))/2
    const lean=charge*(1-travel)
    if(!ranged){
      node.x=x+(reach-x)*lunge*(1-back)-dir*10*lean
      node.y=y+(ty-y)*lunge*(1-back)
      sprite.y=-Math.sin(pi*travel)*15-Math.sin(pi*back)*9
      sprite.angle=dir*(-10*lean+9*lunge*(1-back))
      pose(t<wind?'p2':travel<.75?'p1':reaction<.38?'p3':'p0')
      if(travel>0&&reaction<.2){
        for(let j=0;j<4;j++){
          const px=node.x-dir*(12+j*5),py=node.y-20-j*8
          line(px,py,px-dir*(18+j*6),py+2,2,color,.65)
        }
      }
      if(t>impact-.09&&t<impact+.26)slash((t-impact+.09)/.35,dir)
      if(e.ult&&t>impact&&t<impact+.34)slash((t-impact)/.34,-dir)
    }else{
      sprite.y=-charge*(1-back)*(e.from===2?4:11)
      sprite.angle=-8*lean+6*travel*(1-back)
      if(t<wind)glow(x+27,y-52,6*charge)
      else if(t<impact&&!self)projectile(travel)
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
      target.angle=dir*kick*10
      if(reaction<.19)target.setTintFill(white)
      else target.clearTint()
      if(!e.remaining)target.alpha=clamp(1.5-2*reaction)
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
        pose('p0')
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
