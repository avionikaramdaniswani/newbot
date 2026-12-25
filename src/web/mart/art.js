import {passage,arrivalAt,unloadAt,departAt,goods,limit,total,binLoads,binSize} from './engine.js'
const icons=new Map()
export function productIcon(id){
 if(!icons.has(id)){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=16
  const c=canvas.getContext('2d'),[, , ,kind,hex]=goods[id]
  const paint='#'+hex,brown='#683c29',milk='#fff5d1'
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const pack=(x,y,w,h)=>{rect(x,y,w,h,brown);rect(x+1,y+1,w-2,h-2,paint);rect(x+1,y+1,1,h-2,'#ffffff66')}
  if(id===4){
   for(const x of [2,6,10]){
    rect(x,5,4,7,brown);rect(x+1,4,2,7,'#ffc686');rect(x+1,5,1,3,milk)
   }
   rect(1,10,14,4,brown);rect(2,11,12,2,'#99bcbd')
  }else if(id===1){
   pack(1,3,14,11);rect(2,4,12,2,'#ffc93a')
   for(let x=3;x<13;x++)rect(x,7+x%2,1,3,milk)
   rect(4,11,8,1,'#ffaf28')
  }else if(kind===1||kind===11&&id%2){
   pack(3,5,10,11);pack(5,2,6,5);rect(5,1,6,2,brown);rect(4,8,8,4,milk);rect(6,9,4,2,paint)
  }else if(kind===6||kind===7){
   pack(2,5,12,9);rect(4,4,8,11,brown);rect(4,5,8,9,paint);rect(4,7,2,3,milk)
   rect(7,2,2,4,brown);rect(9,1,4,2,'#338c4a');rect(9,3,2,1,'#76b942')
  }else if(kind===5){
   pack(1,6,14,8);rect(3,4,10,7,brown);rect(4,5,8,7,paint)
   for(let i=4;i<13;i+=3)rect(i,6,1,3,milk)
  }else if(kind===2){
   rect(7,9,2,7,brown);pack(3,3,10,10);rect(5,2,6,4,paint);rect(5,5,2,4,milk);rect(9,8,2,2,milk)
  }else if(kind===12){
   pack(1,5,11,7);rect(4,4,5,1,brown);rect(12,6,2,5,brown);rect(14,5,2,7,paint);rect(3,7,2,2,brown);rect(6,10,4,1,milk)
  }else if(kind===13){
   pack(2,3,12,10);rect(1,1,4,4,paint);rect(11,1,4,4,paint)
   rect(4,6,2,2,brown);rect(10,6,2,2,brown);rect(6,9,4,2,milk)
  }else if(kind===14){
   pack(1,2,14,10);rect(3,4,10,6,'#79d7ea');rect(6,12,4,2,brown);rect(4,14,8,1,brown)
  }else if(kind===15){
   pack(3,6,10,9);rect(5,2,6,4,brown);rect(6,3,4,2,'#ffcd54');rect(6,9,4,3,milk)
  }else if(kind===16){
   pack(1,5,14,5);rect(4,3,8,3,paint)
   for(let j=0;j<5;j++)rect(3+j,10+j,10-2*j,1,paint)
   rect(5,5,2,4,milk)
  }else if(kind===9){
   rect(0,4,16,10,brown);rect(1,5,14,8,milk)
   for(let x=2;x<13;x+=4){rect(x,6,3,6,paint);rect(x+1,7,2,1,milk)}
  }else{
   pack(2,2,12,13);rect(2,1,12,2,brown);rect(3,4,10,2,milk)
   rect(5,7,6,5,milk);rect(6,8,4,2,paint);rect(3,13,10,1,brown)
  }
  icons.set(id,canvas.toDataURL())
 }
 return '<img width="38" height="38" alt="" src="'+icons.get(id)+'">'
}

const ink='#342e40',cream='#fff0be',mint='#3fb899',red='#ef6041'
const shades=['#43b1de','#ec5942','#f7f5df','#ffa348','#ffce4b','#9b583f','#92ca4c','#fbaac9']
export function scene(canvas){
 const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height
 let ox=Math.round(W/2)+28,oy=H/2-36,seed=1
 const rand=n=>{seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n)}
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
 const dot=(x,y,color)=>r(x,y,1,1,color)
 function oval(x,y,w,h,color){
  for(let j=-h;j<=h;j++){
   const a=Math.round(Math.sqrt(1-j*j/(h+.3)**2)*w)
   r(x-a,y+j,2*a+1,1,color)
  }
 }
 function tile(x,y,color){
  for(let j=-7;j<7;j++){const a=14-2*(j<0?-j-1:j);r(x-a,y+j,a*2,1,color)}
 }
 function box(x,y,w,h,top,left,right){
  for(let j=0;j<w;j++){
   const d=Math.floor(j/2)
   r(x-w+j,y+d-h,1,h,left);r(x+j,y+(w>>1)-1-d-h,1,h,right)
   r(x-w+j,y-d-h-1,1,2*d+1,top);r(x+j,y-(w>>1)+d-h,1,w-1-2*d,top)
  }
 }
 function tree(x,y,pink){
  oval(x,y,18,6,'#518560')
  r(x-4,y-23,8,24,'#553745');r(x-3,y-21,3,21,'#aa694c')
  const colors=pink?['#9d506c','#d96c89','#f68ca2','#ffb3b4','#ffddd0']:['#285956','#337762','#59a361','#92c958','#d5e974']
  for(const [dx,dy] of [[0,-21],[-10,-26],[10,-26],[0,-38]]){
   for(let i=0;i<4;i++)oval(x+dx-i,y+dy-i*2,15-i*2,12-i*2,colors[i])
   for(let j=0;j<45;j++){
    const u=rand(24)-12,v=rand(14)-9
    r(x+dx+u,y+dy+v,rand(3)+1,2,colors[Math.max(1,Math.min(4,3-Math.floor((u+v+9)/10)+rand(2)))])
   }
  }
 }
 // One continuous run per side, aligned to the back edges of the floor diamonds.
 function walls(size,theme,shared=false){
  const [light,paint,shade]=[['#a3efd1',mint,'#22635a'],['#ffbc92','#de7360','#924439'],['#c8ceff','#7887d1','#484f91']][theme]
  const length=14*size
  for(const side of [-1,1]){
   for(let k=0;k<length;k++){
    const x=ox+(side<0?-1-k:k),base=oy-7+(k>>1)
    const band=(z,h,color)=>r(x,base-z,1,h,color)
    if(shared&&side<0&&k>=length-56){
     band(5,6,shade);band(5,3,light);band(2,2,paint)
     continue
    }
    const pane=k%14,post=k%28,edge=length-1-k
    // Plinth, painted timber and continuous window sill.
    band(44,45,'#724331')
    band(40,38,side<0?'#ffdf9c':'#edba7b')
    band(7,4,paint);band(3,2,shade)
    band(34,25,'#925438');band(33,23,cream)
    band(31,19,side<0?'#88d7e2':'#70bacf')
    band(31,5,side<0?'#61b5cf':'#5497b7')
    for(let z=13;z<31;z++){
     const glint=(k+Math.floor(z/2))%28
     if(glint<3||glint===5)band(z,1,'#ffffff44')
    }
    band(24,1,'#fffae0')
    if(pane<2)band(32,21,pane?'#fff2c8':'#ba8860')
    band(11,2,'#fff6d9');band(9,1,'#b27649')
    if(post<3||edge<4){
     const part=edge<4?edge:post
     band(39,39,part===0?shade:part===2?light:paint)
     band(3,3,shade)
    }
    // Stripes follow the same pixel slope across bays and at the corner.
    const stripe=Math.floor(k/7)%4
    band(39,6,[red,cream,paint,cream][stripe])
    band(33,2,['#ae493b','#dfa96a',shade,'#dfa96a'][stripe])
    band(45,2,light);band(43,3,paint);band(40,1,shade)
   }
  }
  r(ox-2,oy-46,4,39,shade);r(ox-1,oy-46,2,38,paint)
 }
 function lamps(size){
  const lights=[]
  for(const side of [-1,1])for(let k=21;k<size*14-5;k+=28){
   lights.push([ox+side*k,oy-7+(k>>1)-26])
  }
  return lights
 }
 // Truck coordinates follow the two axes of the isometric street.

 function vehicle(x,y,rolling,night,car){
  c.save()
  c.translate(Math.round(x),Math.round(y))
  const outline='#402f3a',glass='#34516a',white='#fff9e4'
  function side(u,v,z,w,h,color,front=false){
   for(let j=0;j<w;j++){
    const px=u-v+(front?-j:j),py=Math.floor((u+v+j)/2)-z
    r(px,py,1,h,color)
   }
  }
  const face=(...args)=>side(...args,true)
  function roof(u,v,z,w,d,color){
   for(let j=0;j<w;j++)face(u+j,v,z,d,1,color)
  }
  function body(u,v,z,w,d,h,top,left,right){
   side(u,v+d-1,z,w,h,left)
   face(u+w-1,v,z,d,h,right)
   roof(u,v,z,w,d,top)
  }
  if(car){
   const [paint,top,reverse]=car
   roof(-17,-8,0,36,18,'#383a50')
   body(-17,-8,10,35,17,8,top,paint,paint)
   body(-10,-7,18,20,15,8,top,glass,'#587990')
   side(-1,7,18,2,8,paint)
   side(-17,8,5,35,2,outline)
   for(const u of [-11,10]){
    const px=u-8,py=Math.floor((u+8)/2)-3
    oval(px,py,4,5,'#292537');oval(px,py,2,2,'#b9c2c6')
   }
   for(const d of [-7,4])face(17,d,9,4,3,reverse?'#ff5942':white)
   face(17,-2,8,5,3,outline)
   side(-17,8,10,3,3,reverse?white:'#ff6754')
   c.restore()
   return
  }
  roof(-25,-11,0,52,24,'#363248')
  oval(25,0,4,5,'#242232')
  body(-24,-10,7,48,21,4,outline,'#423b48','#403344')
  // Cream refrigerated box with a mint stripe and a tiny sprout emblem.
  body(-24,-11,29,30,23,24,outline,outline,outline)
  side(-23,11,27,28,21,'#ffecbb')
  face(5,-10,27,21,21,'#c48c5c')
  roof(-23,-10,29,28,21,white)
  side(-23,11,27,28,2,white)
  side(-23,11,12,28,4,'#2ba58a')
  side(-23,11,8,28,2,'#186e65')
  for(const u of [-23,3])side(u,11,25,2,13,'#dfb783')
  for(const [j,line] of ['ggg....mmm','mggg..mmgg','.mgg..ggg.','...gggg...','....gg....','....gg....'].entries()){
   for(let k=0;k<10;k++)if(line[k]!=='.')side(k-14,11,23-j,1,1,line[k]==='g'?'#127866':'#55c56e')
  }
  // Cab, windshield, mirrors, bumper and lights.
  body(6,-10,23,19,21,18,outline,outline,outline)
  roof(7,-9,23,17,19,'#ffdd70')
  side(7,10,21,17,15,'#f9a338')
  face(24,-9,21,19,15,'#ee7931')
  side(9,10,20,13,9,glass)
  side(10,10,19,10,6,'#6dbed1')
  side(11,10,19,3,6,'#c5f3e5')
  face(24,-8,20,17,9,glass)
  face(24,-7,19,15,6,'#66b3c9')
  for(let j=0;j<6;j++)face(24,j-5,14+j,3,1,'#b5ebeb')
  side(9,10,10,4,1,outline)
  side(22,11,15,3,4,outline)
  face(24,-1,10,5,4,outline)
  for(const v of [-8,5]){
   face(24,v,10,4,3,night?'#ffff9c':white)
   face(24,v,7,4,1,'#ffb640')
  }
  face(25,-10,6,21,3,'#655563')
  face(25,-9,6,19,1,'#d9dad0')
  face(25,-2,5,5,2,cream)
  for(const [u,v] of [[-16,11],[17,11]]){
   const a=u-v,b=Math.floor((u+v)/2)-4
   oval(a,b,4,5,'#242232');oval(a-1,b,3,4,'#414050')
   oval(a-1,b,2,2,'#c3c6c6');r(a-2,b-1,2,2,'#636275')
   dot(a-1+rolling,b-2,white)
  }
  c.restore()
 }
 function shelf(x,y,a){
  c.save();c.translate(x,y);if(a.turn)c.scale(-1,1)
  if(a.kind===3){
   box(0,0,7,9,'#ffe4a1','#c67452','#894036')
   for(let i=0;i<12;i++)oval(rand(14)-7,-10-rand(11),3,4,['#37735a','#62a74f','#a8d753'][i%3])
  }else if(a.kind===4){
   box(0,0,13,13,'#fff4ce','#287068','#244753')
   box(0,-4,13,6,'#f4be69',mint,'#278c81')
   box(0,-12,14,3,cream,'#e49a56','#a64f38')
   r(-7,-23,12,9,ink);r(-6,-22,10,6,'#57bab2');r(-5,-21,5,1,cream);r(-5,-18,7,1,'#32848a')
   r(6,-19,4,5,ink);r(7,-18,2,1,red)
  }else{
   const kind=a.kind,grade=a.grade
   const chilled=kind===1||kind===8,produce=kind===6||kind===7
   const trim=grade===3?'#ffd149':grade===2?'#72ead2':cream
   const accent=({0:'#476782',1:'#278ca6',2:'#e77998',5:'#ab5d34',6:'#44944e',7:'#cf813c',8:'#6773c6',9:'#ae4140',10:'#4285bd',11:'#8261a1',12:'#318ca8',13:'#c3473e',14:'#384868',15:'#ce7397',16:'#805728'})[kind]
   const count=(b,j,max)=>Math.ceil(max*b.n/limit(a,j))
   if([2,9,10,12].includes(kind)){
    // Horizontal glass chest with three separate bins.
    const h=(kind===9?16:12)+grade
    box(0,0,14,h,'#eafffb',accent,'#325170')
    box(0,-h+2,14,2,'#9cd7e3',trim,trim)
    for(let j=0;j<3;j++){
     const b=a.slots[j],u=-6+j*6,v=-h-3+j*3
     box(u,v,5,1,kind===9?'#fff3d9':'#51889e',cream,cream)
     for(let k=0;k<count(b,j,4);k++){
      const dx=u-3+(k%2)*3,dy=v-3+(k>>1)*2
      r(dx,dy,3,2,'#'+goods[b.i][4]);dot(dx,dy,cream)
     }
    }
    for(let k=0;k<9;k++)r(k-10,-h+(k>>1),1,1,'#ffffffba')
    r(-10,-h+6,6,3,trim);r(-9,-h+7,3,1,accent)
    if(kind===12){
     r(-10,-3,8,2,'#a4f1ff');r(-8,-4,4,4,cream);r(-3,-5,1,5,cream)
     for(let t=0;t<10;t++)dot(t,-h+3-(t>>1),'#eaffff')
    }
    if(kind===9)r(9,-h+3,2,6,trim)
   }else if(produce){
    // Open stepped wooden bins with a different lip and backboard for each crop.
    const lift=kind===6?3:5
    for(let j=0;j<3;j++){
     const b=a.slots[j],x=5-j*5,y=-3+j*3,h=5+grade+(2-j)*lift
     box(x,y,8,h,'#76432b','#d88a48','#985332')
     box(x,y-h,8,1,accent,trim,'#d88a48')
     for(let k=0;k<count(b,j,8);k++){
      const u=x+(k%4)*2-3-(k>>2)*2,v=y-h-3+(k%4>>1)+(k>>2)
      if(kind===6){r(u,v-1,2,4,'#'+goods[b.i][4]);dot(u,v-2,'#65b849')}
      else{oval(u,v,1,1,'#'+goods[b.i][4]);dot(u,v-1,cream)}
     }
     r(x-7,y-h+2,5,1,'#f2b965')
    }
    r(8,-15,1,14,'#864635');r(5,-17,7,5,trim);r(6,-15,5,1,accent)
   }else{
    const step=kind===5?6:8
    const h=step*3+grade+2+(chilled?4:0)
    const wood=kind===5
    box(0,0,12,h,wood?'#ffcc83':trim,chilled?'#214564':'#5e4138',wood?'#ae6037':accent)
    box(0,-h+2,12,2,trim,accent,accent)
    if(chilled){r(-10,-h+4,8,2,'#caffff');r(3,-h+5,6,3,'#eafaff')}
    for(let j=0;j<3;j++){
     const b=a.slots[j],z=-2-(2-j)*step
     for(let k=0;k<12;k++)r(k-12,z+(k>>1),1,2,wood?'#e09953':trim)
     for(let k=0;k<count(b,j,4);k++){
      const u=k*3-12,v=z+(k>>1)+k-step+2,color='#'+goods[b.i][4]
      if(kind===5){r(u,v+1,3,3,color);r(u+1,v,1,3,cream)}
      else{r(u,v,2,step-2,color);r(u,v+2,2,2,cream);if(chilled)dot(u,v-1,trim)}
     }
    }
    if(kind===5){
     for(let k=0;k<14;k++)r(k-14,-h-3+(k>>1),1,5,k%6<3?'#ee7351':cream)
    }
    if(kind===13){
     for(let t=0;t<4;t++)box(t*4-6,-h-2+(t*2),2,3,['#ffd557',red,mint,cream][t],accent,'#db9131')
    }
    if(kind===14){r(2,-h+5,8,6,ink);r(3,-h+6,6,4,'#82dff7');r(5,-h+11,2,2,ink)}
    if(kind===15){oval(0,-h-3,5,5,'#dd8757');oval(0,-h-3,4,4,'#d4f5fc');r(-2,-h-5,2,4,cream)}
    if(kind===16){r(1,-h+4,1,h,trim);r(10,-h,1,h,trim);oval(6,-h+8,3,3,'#ffcb44');dot(5,-h+7,cream)}
    if(kind===11){r(3,-h+4,6,3,cream);r(4,-h+3,4,2,accent)}
    if(chilled){
     for(let k=0;k<12;k++)r(k-12,-h+6+(k>>1),1,h-6,k%5===1?'#ffffff70':'#69dcff26')
     r(-2,-15,1,7,trim)
    }
    if(wood){r(-12,-h+2,1,h-2,'#ca7c43');r(-1,-h+7,1,h-2,'#ca7c43')}
    r(3,-h+10,7,4,trim);r(4,-h+11,4,1,accent)
   }
   for(let k=1;k<grade;k++)r(k*3,-4,2,2,'#ffdb54')
   if(!total(a))bubble(0,-([2,9,10,12,6,7,5].includes(kind)?27:42),'!',red)

  }
  c.restore()
 }
 function bubble(x,y,label,color){
  oval(x,y,7,7,ink);oval(x,y-1,7,7,cream);r(x-1,y+5,3,3,cream)
  if(label==='$'){oval(x,y-1,5,5,'#ec9024');oval(x,y-2,4,4,'#ffd641');r(x-1,y-4,2,5,'#ae5f28')}
  else{r(x-1,y-6,3,6,color);r(x-1,y+2,3,2,color)}
 }
 const positions=new Map()
 function person(x,y,a,t,player){
  const prev=positions.get(a.id)||[x,y],moving=prev[0]!==x||prev[1]!==y
  if(moving)for(let k=0;k<2;k++)prev[k]+=Math.sign([x,y][k]-prev[k])*Math.min(2,Math.abs([x,y][k]-prev[k]))
  positions.set(a.id,prev);[x,y]=prev
  const phase=Math.floor(t/130)%2
  oval(x,y,7,2,'#52374366')
  r(x-4,y-4,3,5-phase*moving,ink);r(x+1,y-4,3,5-(1-phase)*moving,ink)
  y-=moving?phase:Math.floor(t/850+(a.id||0))%2
  const hair=[ink,'#833c37','#583b34','#424061','#b66b3c'][Math.abs(a.id||0)%5]
  r(x-5,y-12,10,9,ink);r(x-4,y-11,8,7,player?mint:shades[a.id%8])
  for(const k of [-6,4])r(x+k,y-9,2,4,'#ffba87')
  r(x-6,y-21,12,11,hair);r(x-7,y-19,14,7,hair);r(x-4,y-23,8,4,hair)
  r(x-5,y-17,10,6,'#ffcc99');r(x-4,y-11,8,1,'#e59372')
  for(const k of [-3,2]){r(x+k,y-16,1,3,ink);r(x+k,y-13,2,1,'#f28770')}
  r(x-5,y-18,5,2,hair);r(x-3,y-21,5,1,'#ffffff44')
  if(player){r(x-6,y-23,12,5,'#18554e');r(x-5,y-23,10,4,a.id===-2?'#ffac42':mint);r(x-7,y-20,15,2,cream);r(x-1,y-22,3,2,cream);r(x,y-9,3,2,cream)}
  if(player&&a.carry)box(x,y-4,7,8,'#ffde94','#cb8045','#995332')
  if(a.ready)bubble(x,y-34+phase,'$')
 }
function depot(x,y,s){
  const base=y-25
  c.save()
  c.translate(x-ox,base-oy)
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   const u=ox+(i-j)*14,v=oy+(i+j)*7
   box(u,v+4,14,4,'#dab883','#ae7246','#794237')
   tile(u,v,(i+j)%2?'#f8daa7':'#ffe7bc')
  }
  walls(4,s.theme)
  for(const side of [-1,1]){
   r(ox+side*35,oy-27,1,10,ink)
   oval(ox+side*35,oy-16,3,4,'#f1912c')
   r(ox+side*35-1,oy-18,2,4,'#fffac2')
  }
  r(ox-25,oy-56,50,17,ink);r(ox-24,oy-55,48,15,'#277b70')
  // Small pixel sign above the corner.
  const letters=['1111/1000/1011/1001/1111','1001/1001/1001/1001/1111','1110/1001/1001/1001/1110','0110/1001/1111/1001/1001','1001/1101/1011/1001/1001']
  ;[0,1,2,3,4,0].forEach((n,i)=>letters[n].split('/').forEach((row,j)=>[...row].forEach((v,k)=>{
   if(v==='1')r(ox-17+6*i+k,oy-52+j*2,1,2,cream)
  })))
  c.restore()
  const bins=[[x,base+6],[x-27,base+16],[x+27,base+16],[x,base+31]]
  const loads=binLoads(s)
  bins.forEach(([u,v],i)=>{
   const b=s.bins[i]
   if(!b){
    tile(u,v,'#d9b681');tile(u,v-1,'#f1d39c')
    r(u-3,v-2,7,2,cream);r(u,v-4,1,6,cream)
    return
   }
   const [light,edge]=[['#edab60','#91542b'],['#c0dce1','#547184'],['#ffad47','#35618b'],['#ffd345','#3c454f']][b.kind]
   const rows=b.grade+1,h=rows*7+2
   oval(u,v,12,5,'#77433044')
   box(u,v,11,h,light,'#563937',edge)
   const amount=Math.ceil(loads[i]*rows*3/binSize(b))
   for(let j=0;j<rows;j++){
    for(let k=0;k<11;k++)r(u-11+k,v-2-7*j+(k>>1),1,2,light)
    for(let k=0;k<3&&j*3+k<amount;k++){
     const a=u-10+k*3,z=v-8-7*j+(k*3>>1)
     r(a,z,3,6,'#dd8642');r(a,z,3,2,'#ffd795');r(a+1,z,1,4,cream)
    }
   }
   r(u-11,v-h,1,h,edge);r(u-1,v-h+5,2,h,edge)
   for(let j=0;j<b.grade;j++)r(u+2+j*3,v-h+7-j,2,2,cream)
   if(b.kind===0)r(u+7,v-h+3,1,h,'#bb743d')
   if(b.kind===1)for(let k=0;k<9;k++){
    r(u+1+k,v-h+8+k,1,2,light)
    r(u+1+k,v-h+16-k*2,1,2,light)
   }
   if(b.kind>=2)r(u+8,v-h+2,2,h,light)
   if(b.kind===2)for(let j=0;j<rows;j++)r(u+2,v-7*j,6,2,'#cd8646')
   if(b.kind===3)for(let k=0;k<10;k++)r(u+k,v+1-(k>>1),1,4,k%4<2?light:'#282438')
  })
  return bins
 }
 let stageTime=0,stamp=-1,eastX,lastDrive
 function shipment(s,t,x,y){
  const batch=s.shipments[0]
  if(!batch){stageTime=0;stamp=-1;return}
  if(batch.age!==stamp){stamp=batch.age;stageTime=t}
  const z=stamp+Math.min(1.95,(t-stageTime)/500)
  const ease=v=>v*v*(3-2*v)
  const road=u=>oy+14*(s.size+3.2)+(u-ox)/2
  const stop=x-30
  const u=z<arrivalAt?-40+(stop+40)*ease(z/arrivalAt):
   stop+(W+48-stop)*ease(Math.min(1,Math.max(0,(z-unloadAt)/(departAt-unloadAt))))
  const v=road(u)
  c.save();c.translate(Math.round(u),Math.round(v))
  vehicle(0,0,Math.floor(u/3)%2,s.t>260)
  if(z>=arrivalAt&&z<unloadAt){
   const lift=Math.min(1,z-arrivalAt,unloadAt-z)
   r(-35,-34,3,Math.round(20*lift),'#52382d')
   r(-35-Math.round(10*lift),-35,Math.ceil(10*lift),3,cream)
  }
  c.restore()
  if(z>=arrivalAt&&z<unloadAt){
   const f=(z-arrivalAt)/(unloadAt-arrivalAt)
   const k=Math.min(1,2*Math.min(f,1-f))
   person(Math.round(u-32+49*k),Math.round(v-6-32*k),{id:-2,carry:f<.5},t,true)
  }else positions.delete(-2)
 }
 const backdrop=document.createElement("canvas")
 backdrop.width=W;backdrop.height=H
 let cached,afterSeed
 return function draw(s,t,ghost){
  seed=51
  oy=Math.round(H*.51-s.size*7+10)
  const xy=(i,j)=>[Math.round(ox+(i-j)*14),oy+(i+j)*7]
  // Four by four, sharing the store's front row and left wall.
  const [wx,top]=xy(-4,s.size-4),wy=top+25
  const entry=passage(s),jDoor=entry>>4
  const pos=p=>p<0?xy(p/2,jDoor):xy(p%16,Math.floor(p/16))
  const key=s.size*10+s.theme
  if(cached===key){c.drawImage(backdrop,0,0);seed=afterSeed}else{
  r(0,0,W,H,'#91c86d')
  const extent=Math.ceil(W/56+H/28)+s.size
  for(let i=-extent;i<=extent;i++)for(let j=-extent;j<=extent;j++){
   const [x,y]=xy(i,j)
   if((i===-5||i===-4)&&j<s.size-4)tile(x,y,'#62bcbd')
   else if((i>=-2&&i<=s.size+1&&j>=-2&&j<=s.size+1)||i===1&&j>s.size){
    tile(x,y,'#afa38e');tile(x,y-1,(i+j)%2?'#dfc69e':'#ead2a8')
   }else for(let k=0;k<6;k++)r(x+rand(22)-11,y+rand(10),3,2,['#adde78','#76b763','#fff5ac'][rand(3)])
  }
  // Continuous road edges and raised median parallel to the storefront.
  for(let x=0;x<W;x++){
   const y=oy+14*s.size+21+Math.floor((x-ox)/2)
   r(x,y,1,112,'#505567')
   for(const lane of [0,60]){
    r(x,y+lane+3,1,46,'#666c81')
    r(x,y+lane+4,1,1,'#e7dcc2')
    r(x,y+lane+47,1,1,'#e7dcc2')
   }
   r(x,y+52,1,8,'#444658')
   r(x,y+50,1,6,(x>>4)%2?'#f7c256':'#fff0c3')
   r(x,y+50,1,1,'#ffefb6')
   r(x,y+112,1,4,'#c8b69a')
  }
  for(let i=-12;i<15;i++){
   if(i%2===0)tree(...xy(i,-7),i%4===0)
   if(i%3===0&&i<s.size)tree(...xy(-7,i),true)
   if(i%2===0)tree(...xy(i,-3),i%4===0)
   if(i%2===0&&i<s.size-6)tree(...xy(-3,i),i%4!==0)
  }
  for(let i=-4;i<1;i++)for(let j=s.size-4;j<=s.size+1;j++){
   const [x,y]=xy(i,j)
   tile(x,y,'#ad9986');tile(x,y-1,'#decbb2')
   if(j===s.size+1)for(let k=-8;k<8;k++)r(x+k,y+(k>>1),1,2,cream)
  }
  // A single foundation meets both end posts without gaps at the corners.
  const half=s.size*14
  for(let k=0;k<half;k++){
   const top=oy-7+(k>>1),depth=half-2*(k>>1)
   r(ox-k-1,top,1,depth+4,'#9a5c42')
   r(ox+k,top,1,depth+4,'#703e3b')
  }
  for(let i=0;i<s.size;i++)for(let j=0;j<s.size;j++){
   const [x,y]=xy(i,j)
   tile(x,y,[['#ffdfaa','#ffe6b9'],['#e4dcc6','#fff9df'],['#c4e3d7','#e7f4dc']][s.theme][(i+j)%2])
   r(x-5,y-3,5,1,'#ffffff55')
  }
  const entr=xy(1,s.size)
  tile(...entr,'#bf5040')
  for(let k=-5;k<6;k++)r(entr[0]+k,entr[1]+(k>>1),1,2,cream)
  backdrop.getContext("2d").drawImage(canvas,0,0);cached=key;afterSeed=seed
  }
  const bins=depot(wx,wy,s)
  walls(s.size,s.theme,true)
  const logo=['10001001110011110011111','11011010001010001000100','10101011111011110000100','10001010001010100000100','10001010001010010000100']
  r(ox-27,oy-56,54,17,ink);r(ox-26,oy-55,52,15,red);r(ox-25,oy-54,50,1,'#ffb174')
  logo.forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='1')r(ox-23+i*2,oy-52+j*2,2,2,cream)}))

  const center=14*jDoor+7
  for(let k=center-9;k<=center+9;k++){
   const x=ox-1-k,y=oy-7+(k>>1),d=Math.abs(k-center)
   r(x,y-31,1,32,'#653729')
   if(d<9)r(x,y-30,1,31,'#ffca79')
   if(d<7){
    r(x,y-27,1,27,'#473234')
    r(x,y-23,1,23,'#83523c')
    r(x,y-6,1,7,'#f1ca89')
   }
  }
  tile(...xy(0,jDoor),'#348e81')
  for(const [x,y] of lamps(s.size)){
   if(x<ox&&ox-x>=14*s.size-56)continue
   r(x-1,y-12,2,10,ink);oval(x,y,4,4,'#b75934');oval(x,y,3,3,'#ffbc45');r(x-1,y-2,2,4,'#ffffbb')
  }
  if(ghost)tile(...pos(ghost.p),ghost.ok?'#66cd77':'#ff6551')
  const objects=[...s.items,...s.people,{...s.player,player:true,carry:s.task?.carry}]
  if(s.worker)objects.push({...s.worker,id:-1,player:true,carry:s.worker.task.carry})
  else positions.delete(-1)
  if(s.staff[0])objects.push({p:s.items[0].p,id:0,player:true})
  for(const obj of objects.sort((a,b)=>pos(a.p)[1]-pos(b.p)[1])){
   const [x,y]=pos(obj.p)
   if(obj.kind!=null){oval(x,y+2,13,5,'#82412444');shelf(x,y,obj)}
   else person(x,y-(obj.id===0?12:0),obj,t,obj.player)
  }
  for(const key of positions.keys())if(key>0&&key<s.id-10)positions.delete(key)
  if(ghost){c.globalAlpha=.72;shelf(...pos(ghost.p),ghost);c.globalAlpha=1}
  const laneY=(x,lane)=>oy+14*s.size+47+60*lane+Math.floor((x-ox)/2)
  // Let through traffic clear the delivery lane before admitting another car.
  const delivering=s.shipments.length>0
  eastX??=delivering?-80:W*.52-40
  const elapsed=Math.max(0,t-(lastDrive??t))
  lastDrive=t
  if(delivering&&eastX<=-30)eastX=-80
  else eastX+=elapsed*(delivering?Math.max(1/16,W/6000):1/32)
  if(eastX>W+35)eastX=-80
  const east=Math.floor(eastX)
  const west=W+40-Math.floor((t/27+W*.34)%(W+130))
  if(east>-30)vehicle(east,laneY(east,0),0,false,['#c54a38','#ff9970',false])
  shipment(s,t,wx,wy)
  vehicle(west,laneY(west,1),0,false,['#287e93','#83dcd7',true])
  for(let i=-8;i<16;i+=2)if(i!==2)tree(...xy(i,s.size+15),i%4===0)
  const dark=Math.max(0,(s.t-233)/127)
  r(0,0,W,H,'rgba(30,30,83,'+dark*.49+')')
  if(dark)for(const [x,y] of lamps(s.size)){
   const g=c.createRadialGradient(x,y,1,x,y,29);g.addColorStop(0,'rgba(255,217,107,'+dark+')');g.addColorStop(1,'transparent');r(x-30,y-30,60,60,g)
  }
  for(let k=0;k<26;k++)r((k*47+t/160+Math.sin(t/800+k)*8)%W,(k*73+t/90)%H,2,1,'#ffd2cc')
  return {pos,oy,ox,wx,wy,bins}
 }
}
