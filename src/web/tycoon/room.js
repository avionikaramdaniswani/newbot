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
function disk(x,y,r,color){
  for(let dy=-r;dy<=r;dy++){
    const dx=Math.floor(Math.sqrt(r*r-dy*dy))
    rect(x-dx,y+dy,2*dx+1,1,color)
  }
}
function crate(x,y){
  tile(x,y,23,18,'#b78255')
  rect(x+1,y+2,21,2,gold)
  rect(x+10,y+1,4,7,paper)
  rect(x+4,y+11,6,3,paper)
}
function rack(x,y,phase){
  tile(x,y,21,59,shade)
  for(let i=0;i<7;i++){
    tile(x+2,y+3+i*8,17,7,ink)
    rect(x+4,y+5+i*8,7,1,shade)
    rect(x+15,y+5+i*8,2,2,(i+phase)%3?teal:gold)
  }
}
function board(x,y){
  tile(x,y,48,29,paper)
  for(let i=0;i<4;i++){
    rect(x+5+i*10,y+5,7,6,[gold,teal,wood,red][i])
    rect(x+5+i*10,y+14,6,1,shade)
    rect(x+5+i*10,y+18,4,1,shade)
  }
}
function skyline(stage,tick){
  const [sky,horizon,far,near]=skies[stage]
  rect(0,0,160,81,sky)
  rect(0,48,160,33,horizon)
  disk(32,33,10,paper)
  for(let i=0;i<16;i++){
    const h=8+(i*17+stage*9)%24
    rect(i*10,76-h,10,h,far)
    const height=9+(i*7)%16
    rect(i*10,79-height,9,height,near)
    for(let j=0;j<height-3;j+=4) rect(i*10+2,81-height+j,4,1,horizon)
  }
  rect(0,72,160,6,ink)
  const car=tick*3%175-12
  rect(car,72,11,3,gold)
  rect(car+3,70,5,2,paper)
  for(const x of [0,52,106,157]) rect(x,0,3,81,ink)
  rect(0,78,160,4,shade)
}
function space(final,tick){
  ctx.save()
  ctx.beginPath()
  ctx.rect(0,0,160,87)
  ctx.clip()
  rect(0,0,160,87,'#151933')
  for(let i=0;i<75;i++) rect((i*67)%160,i*i%83,1,1,i%4===tick%4?paper:shade)
  if(final){
    disk(34,37,20,'#ad6299')
    disk(29,33,16,'#e59b94')
    for(let i=0;i<62;i++) rect(3+i,47-Math.floor(i/3),1,3,gold)
    for(let x=78;x<153;x+=18) rack(x,27+(x%4)*3,tick)
    disk(110,41,15,ink)
    disk(110,41,12,'#318a9a')
    disk(110,41,7+tick%3,teal)
    disk(110,41,4,paper)
  } else {
    disk(45,84,59,'#9ce9ed')
    disk(45,85,57,'#426dbc')
    for(const [x,y,r] of [[28,43,9],[36,51,12],[53,62,7],[9,65,6]]) disk(x,y,r,'#4cb7a6')
    rect(14,41,24,2,paper)
    rect(49,57,30,2,paper)
    rect(110,38,38,7,'#4879b2')
    tile(123,34,11,15,paper)
  }
  for(const x of [3,69,150]) rect(x,0,5,89,shade)
  rect(0,80,160,6,ink)
  ctx.restore()
}
function background(room,tick){
  const modern=room>=6
  rect(0,0,160,160,modern?'#bed4dc':'#f3dec0')
  rect(0,107,160,53,modern?'#8396aa':'#dfaf7c')
  for(let y=108;y<160;y+=13) rect(0,y,160,1,modern?'#677e98':'#c9916d')
  if(modern) for(let x=0;x<160;x+=22) rect(x,108,1,52,'#677e98')
  switch(room){
    case 0:
      rect(0,0,160,107,'#afa191')
      for(let i=0;i<6;i++) rect(i*30,0,3,107,'#867769')
      rect(0,18,160,5,'#644b44')
      tile(84,31,56,28,shade)
      rect(86,33,52,24,'#ffce94')
      for(let x=97;x<137;x+=13) rect(x,32,2,26,shade)
      rect(26,23,1,17,ink)
      tile(18,39,18,5,ink)
      rect(21,44,12,2,paper)
      for(const [x,y] of [[1,91],[24,91],[12,73],[6,55],[5,119]]) crate(x,y)
      break
    case 1:
      tile(1,12,102,82,shade)
      for(let y=15;y<75;y+=7) rect(4,y,96,6,'#96a9af')
      rect(4,78,96,14,'#7bb599')
      tile(109,23,46,36,wood)
      for(let i=0;i<4;i++){
        rect(115+i*10,33,3,19,ink)
        rect(113+i*10,29,7,6,paper)
      }
      for(const y of [99,113]) tile(4,y,29,14,ink)
      tile(8,83,22,16,red)
      disk(24,41,12,ink)
      disk(24,41,10,shade)
      for(let blade=0;blade<3;blade++){
        const angle=tick*.5+blade*Math.PI*2/3
        for(let r=0;r<8;r++) rect(23+Math.round(Math.cos(angle)*r),40+Math.round(Math.sin(angle)*r),3,3,paper)
      }
      break
    case 2:
      tile(8,15,72,49,wood)
      rect(10,17,68,45,'#93cde1')
      disk(33,34,9,paper)
      rect(43,17,3,45,wood)
      tile(105,20,30,34,shade)
      disk(120,36,10,gold)
      tile(0,95,42,29,wood)
      tile(0,87,42,29,'#9984bf')
      tile(2,83,25,10,paper)
      rect(7,101,30,3,'#c5addb')
      break
    case 3:
      board(10,20)
      board(91,18)
      tile(3,69,35,24,shade)
      rect(6,72,29,17,teal)
      tile(0,93,38,7,wood)
      rect(4,100,4,23,ink)
      sprite(plant,15,59)
      break
    case 4:
    case 5:
      skyline(room===4?0:1,tick)
      if(room===5) board(92,19)
      for(let i=0;i<room-3;i++){
        sprite(dev,4+i*22,68)
        tile(2+i*22,86,20,13,shade)
      }
      tile(0,99,44,6,wood)
      break
    case 6:
      for(let x=5;x<160;x+=51){
        tile(x,22,46,41,paper)
        rect(x+3,25,40,34,'#79bfc7')
        sprite(robot,x+17,42)
        rect(x+6,29,32,2,'#baf7ec')
      }
      tile(4,73,30,48,paper)
      sprite(robot,12,85)
      break
    case 7:
      skyline(1,tick)
      tile(1,98,30,26,shade)
      sprite(plant,12,88)
      break
    case 8:
      rect(0,0,160,108,ink)
      for(let x=2;x<160;x+=23) rack(x,15,tick)
      rack(7,70,tick)
      break
    case 9:
      skyline(0,tick)
      rect(0,51,160,26,'#68a483')
      for(let x=6;x<155;x+=39){
        tile(x,38,31,23,paper)
        rect(x+3,42,25,11,shade)
        disk(x,56,5,'#317464')
      }
      sprite(plant,12,84)
      break
    case 10:
      skyline(2,tick)
      tile(15,17,28,54,ink)
      rect(27,6,3,12,ink)
      for(let y=24;y<70;y+=6) rect(19,y,20,2,gold)
      tile(3,89,30,34,wood)
      sprite(plant,13,79)
      break
    case 11:
      skyline(3,tick)
      for(let x=6;x<160;x+=31){
        rect(x,26+x%19,13,42,ink)
        rect(x+2,28+x%19,2,31,teal)
      }
      rect(0,56,160,3,'#c58ee7')
      tile(150-tick*4%180,49,22,7,teal)
      break
    case 12:
    case 13:
      space(room===13,tick)
      rack(7,66,tick)
      break
  }
}
export function drawRoom(state){
  const tick=matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.floor(performance.now()/200)
  background(state.room,tick)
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
    rect(149,84+i*8,2,2,i<state.server && (tick+i)%5?teal:shade)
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
  rect(88,106+tick%2,5,2,gold)
  rect(93,107,10,1,paper)
  rect(90,148,24,2,wood)
  ctx.save()
  ctx.scale(2,2)
  const stage=state.tier
  const accent=[teal,gold,'#84bbff','#f598ce','#b79bff','#ff806c','#58f4ff','#bcfd92','#ffde62'][stage]
  if(stage>=2){
    for(const x of [43,57]) tile(x,65,3,5,accent)
  }
  if(stage>=4) sprite(['oot   too',' oot tot','  ooooo'],47,60)
  if(stage>=6){
    for(const x of [41,58]) sprite(['toot',' tt','  t'],x,71)
  }
  sprite(robot,45,62)
  for(const x of [48,53]) rect(x,67,2,2,accent)
  if(stage>=1) rect(50,62,3,1,accent)
  if(stage>=3) tile(49,70,5,3,accent)
  if(stage>=5) rect(46,65,11,1,accent)
  if(stage>=7) sprite(['t       t','tt  o  tt',' ttttttt'],47,60)
  if(stage===8) sprite(['  ooooo',' o     o','  ooooo'],47,56)
  ctx.restore()
}

let currentRoom
export function displayRoom(state){
  if(!currentRoom && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    setInterval(()=>{if(!document.hidden) drawRoom(currentRoom)},200)
  }
  currentRoom=state
  drawRoom(state)
}
