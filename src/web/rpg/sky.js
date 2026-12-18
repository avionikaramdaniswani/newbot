// Draw at native pixel resolution so the skyline stays crisp on tall phones.
const canvas=document.getElementById('sky')
const ctx=canvas.getContext('2d')
const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.floor(x),Math.floor(y),w,h)}
let seed=31
function rand(n){
  seed=seed*16807%2147483647
  return Math.floor(seed/2147483647*n)
}
const sky=['#393059','#684680','#985587','#ce6c81','#ef9078','#ffb77e','#ffd290']
sky.forEach((c,i)=>box(0,i*10,160,10,c))
for(let i=0;i<55;i++){
  const band=1+rand(6)
  box(rand(160),band*10-rand(4),rand(18)+3,1,sky[band])
}
for(let y=-11;y<=11;y++){
  const r=Math.floor(Math.sqrt(125-y*y))
  box(63-r,42+y,2*r+1,1,'#fff1ac')
}
for(let i=0;i<26;i++)box(rand(160),rand(26),1,1,'#fbd6b0')
for(let i=0;i<12;i++){
  const x=rand(160),y=28+rand(26)
  box(x,y,18,1,'#ffba91')
  box(x+4,y-1,10,1,'#ffba91')
}
for(const [base,c] of [[54,'#aa5974'],[61,'#683e68'],[68,'#423055']]){
  let y=base
  for(let x=0;x<160;x++){
    y+=rand(3)-1
    y=Math.min(base+4,Math.max(base-8,y))
    box(x,y,1,81-y,c)
  }
}
function tower(x,y,w){
  box(x,y,w,73-y,'#392948')
  box(x,y,2,73-y,'#714060')
  for(let i=0;i<w+3;i++)box(x-1+Math.floor(i/2),y-i,w+3-2*Math.floor(i/2),1,'#312643')
  box(x+Math.floor(w/2),y-w-7,1,6,'#312643')
  box(x+Math.floor(w/2)+1,y-w-7,5,2,'#c04a55')
  for(let i=y+3;i<62;i+=6)box(x+3,i,1,2,'#ffb86d')
}
box(96,48,31,22,'#392948')
tower(95,44,7)
tower(105,35,10)
tower(120,46,8)
function pine(x,y,h,c){
  box(x,y-h,2,h,c)
  for(let j=1;j<h-3;j++){
    const w=Math.floor(j*.24)-j%5*.23
    box(x-Math.floor(w),y-h+j,Math.floor(w)*2+2,1,c)
  }
}
for(let x=0;x<160;x+=3+rand(6))pine(x,78,8+rand(13),'#24233e')
for(const x of [2,15,26,139,153])pine(x,78,25+rand(24),'#181b34')
box(0,76,160,144,'#171c31')
for(let row=0;row<14;row++){
  const y=76+row*8+Math.floor(row*row*.27)
  const h=8+Math.floor((row+1)**2*.27)-Math.floor(row**2*.27)
  const w=19+row*2
  for(let x=row%2?-w/2:0;x<160;x+=w){
    box(x,y,w-1,h-1,['#34314a','#34334f','#39354f','#37324b'][rand(4)])
    box(x,y,w-1,1,row<2?'#88536a':'#47415c')
    box(x+rand(w-5),y+2+rand(h-4),4,1,'#423b54')
  }
}
for(let x=0;x<160;x+=16){
  box(x,70,15,7,'#382b45')
  box(x,70,15,1,'#db805e')
  if(x%32===0)box(x,66,9,5,'#31263f')
}
for(let i=0;i<60;i++){
  const x=rand(160)
  pine(x,226,10+rand(25)+Math.floor(Math.abs(x-80)/5),'#191b32')
}
