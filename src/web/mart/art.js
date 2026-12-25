const ink='#342e40',cream='#fff0be',mint='#3fb899',red='#ef6041'
const shades=['#43b1de','#ec5942','#f7f5df','#ffa348','#ffce4b','#9b583f','#92ca4c','#fbaac9']
export function scene(canvas){
 const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height
 let ox=W/2,oy=H/2-36,seed=1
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
 function walls(size,theme){
  const [light,paint,shade]=[['#a3efd1',mint,'#22635a'],['#ffbc92','#de7360','#924439'],['#c8ceff','#7887d1','#484f91']][theme]
  const length=14*size
  for(const side of [-1,1]){
   for(let k=0;k<length;k++){
    const x=ox+(side<0?-1-k:k),base=oy-7+(k>>1)
    const band=(z,h,color)=>r(x,base-z,1,h,color)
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
 let truckX=-38,lastFrame=0
 function deliveryTruck(x,y,rolling,night){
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
   const cold=a.kind>0
   box(0,0,12,26,cold?'#efeddd':'#ffcc83',cold?'#325e72':'#643d37',cold?'#6599ab':'#af5a38')
   for(let j=0;j<3;j++){
    for(let k=0;k<12;k++){
     const h=-3-j*8+Math.floor(k/2)
     r(k-12,h,1,2,cold?'#c9eeee':'#e29857')
     r(k,h+5-k,1,2,cold?'#93ced3':'#d17d40')
    }
    for(let k=0;k<4;k++)if(j*4+k<Math.ceil(a.n*12/[12,20,28][a.kind])){
     const u=k*3-12,v=-9+Math.floor(k*1.5)-j*8
     r(u,v,2,6,shades[a.i]);r(u,v+2,2,2,k%2?cream:red);dot(u,v-1,cream)
    }
   }
   r(3,-18,7,5,cream);r(4,-16,4,1,red)
   if(!a.n)bubble(0,-34,'!',red)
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
  const hair=[ink,'#833c37','#583b34','#424061','#b66b3c'][(a.id||0)%5]
  r(x-5,y-12,10,9,ink);r(x-4,y-11,8,7,player?mint:shades[a.id%8])
  for(const k of [-6,4])r(x+k,y-9,2,4,'#ffba87')
  r(x-6,y-21,12,11,hair);r(x-7,y-19,14,7,hair);r(x-4,y-23,8,4,hair)
  r(x-5,y-17,10,6,'#ffcc99');r(x-4,y-11,8,1,'#e59372')
  for(const k of [-3,2]){r(x+k,y-16,1,3,ink);r(x+k,y-13,2,1,'#f28770')}
  r(x-5,y-18,5,2,hair);r(x-3,y-21,5,1,'#ffffff44')
  if(player){r(x-6,y-23,12,5,'#18554e');r(x-5,y-23,10,4,mint);r(x-7,y-20,15,2,cream);r(x-1,y-22,3,2,cream);r(x,y-9,3,2,cream)}
  if(player&&a.carry)box(x,y-4,7,8,'#ffde94','#cb8045','#995332')
  if(a.ready)bubble(x,y-34+phase,'$')
 }
 const backdrop=document.createElement("canvas")
 backdrop.width=W;backdrop.height=H
 let cached,afterSeed
 return function draw(s,t,ghost){
  seed=51
  oy=Math.round(H*.51-s.size*7+10)
  const xy=(i,j)=>[Math.round(ox+(i-j)*14),oy+(i+j)*7]
  const pos=p=>xy(p%16,Math.floor(p/16))
  const key=s.size*10+s.theme
  if(cached===key){c.drawImage(backdrop,0,0);seed=afterSeed}else{
  r(0,0,W,H,'#91c86d')
  for(let i=-20;i<25;i++)for(let j=-20;j<25;j++){
   const [x,y]=xy(i,j)
   if(i===-5||i===-4)tile(x,y,'#62bcbd')
   else if(j>s.size+1&&j<s.size+7){
    tile(x,y,j===s.size+2?'#535970':'#6a7084')
    if(j===s.size+4&&i%2===0)for(let k=0;k<14;k++)r(x+k,y+(k>>1),1,2,cream)
   }else if((i>=-2&&i<=s.size+1&&j>=-2&&j<=s.size+1)||i===1&&j>s.size){
    tile(x,y,'#afa38e');tile(x,y-1,(i+j)%2?'#dfc69e':'#ead2a8')
   }else for(let k=0;k<6;k++)r(x+rand(22)-11,y+rand(10),3,2,['#adde78','#76b763','#fff5ac'][rand(3)])
  }
  for(let i=-12;i<15;i++){
   if(i%2===0)tree(...xy(i,-7),i%4===0)
   if(i%3===0)tree(...xy(-7,i),true)
   if(i%2===0)tree(...xy(i,-3),i%4===0)
   if(i%2===0)tree(...xy(-3,i),i%4!==0)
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
  walls(s.size,s.theme)
  for(const [x,y] of lamps(s.size)){
   r(x-1,y-12,2,10,ink);oval(x,y,4,4,'#b75934');oval(x,y,3,3,'#ffbc45');r(x-1,y-2,2,4,'#ffffbb')
  }
  const logo=['10001001110011110011111','11011010001010001000100','10101011111011110000100','10001010001010100000100','10001010001010010000100']
  r(ox-27,oy-56,54,17,ink);r(ox-26,oy-55,52,15,red);r(ox-25,oy-54,50,1,'#ffb174')
  logo.forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='1')r(ox-23+i*2,oy-52+j*2,2,2,cream)}))
  const entr=xy(1,s.size)
  tile(...entr,'#bf5040')
  for(let k=-5;k<6;k++)r(entr[0]+k,entr[1]+(k>>1),1,2,cream)
  backdrop.getContext("2d").drawImage(canvas,0,0);cached=key;afterSeed=seed
  }
  if(ghost)tile(...pos(ghost.p),ghost.ok?'#66cd77':'#ff6551')
  const objects=[...s.items,...s.people,{...s.player,player:true,carry:s.task?.type==='fill'}]
  if(s.staff[0])objects.push({p:s.items[0].p,id:0,player:true})
  for(const obj of objects.sort((a,b)=>pos(a.p)[1]-pos(b.p)[1])){
   const [x,y]=pos(obj.p)
   if(obj.kind!=null){oval(x,y+2,13,5,'#82412444');shelf(x,y,obj)}
   else person(x,y-(obj.id===0?12:0),obj,t,obj.player)
  }
  for(const key of positions.keys())if(key&&key<s.id-10)positions.delete(key)
  if(ghost){c.globalAlpha=.72;shelf(...pos(ghost.p),ghost);c.globalAlpha=1}
  const dt=Math.min(80,t-lastFrame)
  lastFrame=t
  const stop=ox-36
  const arriving=s.delivery&&truckX<=stop
  truckX=Math.min(arriving?stop:W+40,truckX+dt*(arriving ? .09 : .021))
  if(truckX>=W+40)truckX=-38
  deliveryTruck(truckX,oy+14*(s.size+3.2)+(truckX-ox)/2,Math.floor(truckX/3)%2,s.t>260)
  for(let i=-8;i<16;i+=2)if(i!==2)tree(...xy(i,s.size+9),i%4===0)
  const dark=Math.max(0,(s.t-233)/127)
  r(0,0,W,H,'rgba(30,30,83,'+dark*.49+')')
  if(dark)for(const [x,y] of lamps(s.size)){
   const g=c.createRadialGradient(x,y,1,x,y,29);g.addColorStop(0,'rgba(255,217,107,'+dark+')');g.addColorStop(1,'transparent');r(x-30,y-30,60,60,g)
  }
  for(let k=0;k<26;k++)r((k*47+t/160+Math.sin(t/800+k)*8)%W,(k*73+t/90)%H,2,1,'#ffd2cc')
  return {pos,oy,ox}
 }
}
