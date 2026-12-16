const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
const ink = '#242c44', shade = '#475371', paper = '#fff1cc', teal = '#70e1c0'
const wood = '#cc815b', gold = '#f9bf78', red = '#dc604d'
function rect(x,y,w,h,color){
  ctx.fillStyle=color
  ctx.fillRect(x,y,w,h)
}
function tile(x,y,w,h,color){
  rect(x+1,y,w-2,h,ink)
  rect(x,y+1,w,h-2,ink)
  rect(x+1,y+1,w-2,h-2,color)
}
function sprite(lines,x,y){
  const palette={x:ink,b:shade,w:paper,t:teal,o:gold,r:red,h:'#463443',s:'#f0a574',g:'#36766a'}
  lines.forEach((line,j)=>[...line].forEach((c,i)=>{
    if(palette[c]) rect(x+i,y+j,1,1,palette[c])
  }))
}
const dev=[
'      xxxxxxxx','    xxhhhhhhhhxx','   xhhhhhhhhhhhhx','  xhhhxxxxxxxxhhhx',
'  xhhxbbbbbbbbxhhx',' xhhxbxhhhhhhxbxhx',' xhhxbxhhhhhhhxbxxx',
' xhxxxxhhhhhhxxxxsx',' xhxooxhhhhhxoooxsx',' xhxooxhhhhhxoooxsx',
'  xxxxxhhhhhxxxxxsx','   xhhhhhhhhhhxssx','    xxxhhhhhhxxsx',
'     xxxxxxxxxxx','   xxrrrrrrrrrrxx','  xrrrooooooorrrrx',' xrrrrrrrrrrrrrrrx',
' xrrxxxxxxxxxrrrrx',' xrxbbbbbbbbxrrrxx',' xxbbbbbbbbbbxrrrroxxx','  xbbbbbbbbbbxrrrrrssx',
'  xbbbbbbbbbbxxxxxxxxx','  xbbbbbbbbbbx','  xbbbbbbbbbbx','  xbbbbbbbbbbx',
'   xxxxxxxxxx','    xbbbbbbxxxxx','     xxxxxxxxxx','        xx','        xx','    xxxxxxxxxx','    xx      xx']
const robot=['      o','      x','  xxxxxxxxx',' xwwwwwwwwwx','xwxxxxxxxxxwx','xwxttxxxttxwx','xwxttxxxttxwx',' xxxxxxxxxxx','   xwwwwwx','  xwxtttxwx','  xxwwwwwxx','    xx xx']
const plant=['    gg',' gg gtg  g',' gtggg  gt','  gggg gtg','   ggggg','     g',' xxxxxxxxx','  xooooox','  xrrrrrx','   xxxxx']
const skies=[
 ['#88c9db','#ffdb9e','#99adc0','#687e9b'],
 ['#ef9894','#ffce93','#bc8493','#795979'],
 ['#737cc2','#e4acb6','#62669b','#404774'],
 ['#253054','#57558a','#474474','#313653']
]
export function drawRoom(state){
  const [sky,horizon,far,near]=skies[state.room<3?0:state.room<7?1:state.room<12?2:3]
  rect(0,0,160,160,'#f3dec0')
  rect(0,108,160,52,'#dfaf7c')
  for(let y=109;y<160;y+=10) rect(0,y,160,1,'#c9916d')
  rect(0,105,160,4,wood)
  // Wide studio window
  tile(7,13,146,66,wood)
  rect(10,16,140,59,sky)
  rect(10,49,140,26,horizon)
  rect(34,31,14,18,paper)
  rect(32,34,18,12,paper)
  for(const [x,y] of [[15,39],[72,23],[111,35]]){
    rect(x,y,23,2,paper)
    rect(x+6,y-2,11,2,paper)
    rect(x+9,y-3,5,1,paper)
  }
  for(let i=0;i<20;i++){
    const h=6+(i*13+state.room*3)%17
    rect(10+7*i,73-h,7,h,far)
  }
  for(let i=0;i<14;i++){
    const h=5+(i*7+state.room)%14
    rect(10+i*10,75-h,9,h,near)
    for(let k=0;k<h-3;k+=4) rect(12+i*10,77-h+k,4,1,horizon)
  }
  for(const x of [54,105]) rect(x,15,3,61,ink)
  tile(5,75,150,5,gold)
  // Shelves and potted ivy
  tile(5,89,33,4,wood)
  sprite(plant,8,79)
  for(let i=0;i<4;i++) rect(21+i*3,81+i%2,3,8-i%2,[red,ink,gold,shade][i])
  tile(9,103,24,22,wood)
  for(let i=0;i<2;i++){
    tile(10,104+i*10,22,10,gold)
    rect(19,107+i*10,4,1,ink)
  }
  sprite(plant,16,93)
  // Desk, workstation and rack
  rect(37,122,118,4,'#b37c62')
  for(const x of [40,122]) rect(x,98,4,26,ink)
  tile(35,93,95,6,wood)
  rect(36,94,93,2,gold)
  rect(92,84,4,9,ink)
  rect(85,91,19,2,ink)
  const width=28+Math.min(state.rig,5)*3
  tile(94-Math.floor(width/2),63,width,25,state.rig<2?paper:shade)
  tile(97-Math.floor(width/2),66,width-6,18,ink)
  rect(90,72,2,5,teal)
  rect(98,72,2,5,teal)
  rect(93,78,4,1,teal)
  if(state.job) rect(85,81,18,1,gold)
  tile(116,72,12,21,state.rig<2?paper:ink)
  rect(118,75,8,2,shade)
  for(let i=0;i<=state.rig;i++) rect(118+i%3*3,81+Math.floor(i/3)*3,2,2,teal)
  tile(136,79,19,44,shade)
  for(let i=0;i<5;i++){
    tile(138,82+i*8,15,7,ink)
    rect(140,85+i*8,5,1,shade)
    rect(149,84+i*8,2,2,i<state.server?teal:shade)
  }
  tile(45,83,9,10,paper)
  rect(47,85,5,2,wood)
  rect(49,78,1,3,paper)
  // Rug, seated developer and research companion
  tile(45,129,75,17,'#538a86')
  rect(48,131,69,1,teal)
  rect(48,143,69,1,teal)
  ctx.save()
  ctx.scale(2,2)
  sprite(dev,25,32)
  ctx.restore()
  // Near edge of the writing desk and keyboard
  tile(80,109,28,5,wood)
  rect(81,109,26,2,gold)
  rect(92,107,12,2,ink)
  rect(93,107,10,1,paper)
  rect(90,148,24,2,wood)
  ctx.save()
  ctx.scale(2,2)
  sprite(robot,45,62)
  ctx.restore()
}
