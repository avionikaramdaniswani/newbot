// Pixel rig baked once into a texture atlas. Feet are anchored at (48, 74).
export const clips={idle:8,run:8,cut:12,jump:12,cross:12,ultimate:24,hit:6,down:10}
const pi=Math.PI
const colors=['16121f','2d2331','493844','765144','b26b45','ffc087','ffe0ab','4a1428','982032','dd3438','ff7951','404159','777e99','b7c9dd','f4fbff','df8c33','ffdc78','302e40','50475b','8fcfff']
const ink=colors.map(hex=>parseInt(hex,16))
const mix=(a,b,t)=>a+(b-a)*t
const curves={
  // time, pelvis shift, crouch, lean, sword hand x/y from shoulder, blade angle
  cut:[[0,0,0,0,9,9,22],[.24,-3,4,-4,0,-9,-135],[.45,4,1,6,12,-2,-49],[.52,6,5,8,15,2,2],[.69,5,6,6,9,9,55],[1,0,0,0,9,9,22]],
  jump:[[0,0,0,0,9,9,22],[.16,-2,6,3,10,4,-30],[.36,1,-1,-5,0,-11,-142],[.49,3,0,2,10,-8,-78],[.56,5,6,7,13,3,19],[.7,5,7,6,9,7,49],[1,0,0,0,9,9,22]],
  cross:[[0,0,0,0,9,9,22],[.2,-3,5,-4,-7,9,115],[.39,0,6,4,7,10,45],[.5,6,2,8,14,1,-10],[.65,4,0,1,6,-10,-104],[.79,2,3,3,13,4,9],[1,0,0,0,9,9,22]],
  ultimate:[[0,0,0,0,9,9,22],[.17,-4,5,-4,3,-11,-104],[.32,0,2,4,9,-7,-52],[.43,3,4,7,11,6,47],[.54,5,2,7,14,0,-8],[.66,1,-1,-3,1,-12,-147],[.78,6,6,7,13,4,24],[.88,4,6,5,8,10,61],[1,0,0,0,9,9,22]],
  hit:[[0,0,0,0,9,9,22],[.3,-3,2,-7,6,4,-35],[.65,-2,5,-3,5,8,50],[1,0,0,0,9,9,22]],
  down:[[0,0,0,0,9,9,22],[.28,-3,3,-7,3,8,-18],[.57,-3,10,4,8,7,44],[1,-5,14,14,10,5,-6]]
}
function pose(clip,t){
  const keys=curves[clip]||curves.cut
  if(!curves[clip])return keys[0]
  const j=keys.findIndex(k=>k[0]>=t)
  if(j<=0)return keys[0]
  const a=keys[j-1],b=keys[j]
  return b.map((v,i)=>mix(a[i],v,(t-a[0])/(b[0]-a[0])))
}

export function pixels(clip,index){
  const data=new Uint8ClampedArray(112*104*4)
  function rect(x,y,w,h,c){
    const rgb=ink[c]
    x=Math.round(x);y=Math.round(y)
    for(let j=Math.max(y,0);j<Math.min(104,y+h);j++)
      for(let i=Math.max(x,0);i<Math.min(112,x+w);i++){
        const p=(112*j+i)*4
        data[p]=rgb>>16;data[p+1]=(rgb>>8)&255;data[p+2]=rgb&255;data[p+3]=255
      }
  }
  function line(x,y,u,v,w,c){
    const n=Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v)))||1
    const r=Math.floor(w/2)
    for(let i=0;i<=n;i++)rect(mix(x,u,i/n)-r,mix(y,v,i/n)-r,w,w,c)
  }
  const run=clip==='run',idle=clip==='idle',dead=clip==='down'
  const t=index/(clips[clip]-(idle||run?0:1))
  const phase=2*pi*t
  const [,dx,dy,lean,hx,hy,angle]=pose(clip,t)
  const x=48+dx,y=56+dy-(run?3*Math.abs(Math.sin(phase)):0)
  const sx=x+lean+(run?6:0),sy=y-12+(idle?Math.sin(phase):0)+(dead?9*t*t:0)
  // Layered scarf tails follow the shoulder with a delayed wave.
  for(let i=0;i<30;i++){
    const u=i/30
    const py=sy+u*(idle?16:6)+Math.sin(phase*2-u*5)*u*4
    const px=sx-i-2
    const h=6+Math.round(7*Math.sin(u*pi))
    rect(px,py,1,h,0)
    if(i<29){
      rect(px,py+1,1,h-2,7)
      rect(px,py+1,1,Math.ceil(h*.57),8)
      rect(px,py+1,1,2,9)
    }
  }
  for(const side of [1,-1]){
    const stride=run?Math.sin(phase)*side:side
    const footX=48+stride*(run?13:7)+(dead?-t*8:0)
    const footY=71-(run?Math.max(0,Math.cos(phase)*side)*10:0)
    const kneeX=mix(x,footX,.55)+3+(run?4:0)
    const kneeY=mix(y,footY,.48)-(dead?5*t:0)
    line(x,y,kneeX,kneeY,8,0)
    line(x,y,kneeX,kneeY,6,side>0?1:2)
    line(kneeX,kneeY,footX,footY,7,0)
    line(kneeX,kneeY,footX,footY,5,3)
    rect(footX-3,footY-2,10,5,0);rect(footX-2,footY-1,8,2,3)
    rect(footX+2,footY-1,3,1,4)
    rect(kneeX-3,kneeY-2,6,4,11);rect(kneeX-2,kneeY-2,4,2,13)
  }
  line(sx,sy,x,y,13,0);line(sx,sy,x,y,10,2)
  line(sx+3,sy,x+3,y,3,3)
  rect(x-6,y-2,14,4,0);rect(x-5,y-1,12,2,3);rect(x+2,y-2,4,3,15)
  rect(x+3,y-2,3,1,16)
  const headX=sx+2,headY=sy-10+(dead?6*t*t:0)
  // Original black-haired swordsman, facing right.
  const hair=[
    '         00   0    ',
    '    00  0aa000a0   ',
    ' 000aa00aaaaaaa00  ',
    '  0aaabbaaabbaaa00 ',
    ' 0aaabbbaabaaaaaa0 ',
    '0aaaaaaaaaaaaaaaa00',
    ' 0aaaaa0aaa0aaa0aa0',
    '0aaaaa00aa050a050a0',
    ' 0aaa040a0550055500',
    ' 0aaa0440555505050 ',
    '0aaaa0455555505050 ',
    ' 0aaa0445555555550 ',
    '  0a0a04455555550  ',
    '  00 00444455500   ',
    '       0000000     ']
  hair.forEach((row,j)=>[...row].forEach((p,i)=>{
    if(p===' ')return
    const blink=idle&&index===6&&j===10&&i>10
    rect(headX+i-10+(i<6&&j<6?Math.sin(phase):0),headY+j-7,1,1,blink?5:p==='a'?17:p==='b'?18:Number(p))
  }))
  rect(sx-7,sy-4,15,6,7);rect(sx-6,sy-4,14,3,9);rect(sx-4,sy-3,9,2,8)
  const handX=sx+(run?2+4*Math.sin(phase):hx),handY=sy+(run?10:hy)
  const elbowX=mix(sx-4,handX,.45)-3,elbowY=mix(sy,handY,.5)+4
  line(sx-4,sy,elbowX,elbowY,7,0)
  line(elbowX,elbowY,handX,handY,6,0)
  line(elbowX,elbowY,handX,handY,4,12)
  line(elbowX,elbowY-1,handX,handY-1,1,14)
  rect(sx-9,sy-1,10,7,0);rect(sx-8,sy-2,8,7,11)
  rect(sx-8,sy-2,7,5,12);rect(sx-7,sy-2,5,3,13);rect(sx-6,sy-2,3,1,14)
  const a=(run?163:angle)*pi/180
  const point=(r,d=0)=>[handX+r*Math.cos(a)-d*Math.sin(a),handY+r*Math.sin(a)+d*Math.cos(a)]
  const blade=(r,d,b,f,w,c)=>line(...point(r,d),...point(b,f),w,c)
  blade(-4,0,23,0,5,0);blade(4,0,23,0,3,clip==='ultimate'?19:12)
  blade(5,-1,25,0,1,14);blade(5,0,24,0,1,13)
  blade(3,-4,3,4,3,0);blade(3,-4,3,4,2,15);blade(3,-3,3,0,1,16)
  rect(handX-3,handY-2,5,5,0);rect(handX-2,handY-1,3,3,3)
  return data
}

export function bakeKael(scene){
  const sheet=scene.textures.createCanvas('kael',112*12,104*8)
  let slot=0
  for(const [name,count] of Object.entries(clips)){
    for(let i=0;i<count;i++){
      const x=slot%12*112,y=Math.floor(slot/12)*104
      sheet.context.putImageData(new ImageData(pixels(name,i),112,104),x,y)
      sheet.add(name+i,0,x,y,112,104)
      slot++
    }
  }
  sheet.refresh()
}
export function frame(sprite,clip,time){
  const i=Math.max(0,Math.min(clips[clip]-1,Math.floor(time*clips[clip])))
  sprite.setFrame(clip+i)
}
