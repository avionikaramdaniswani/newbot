// Hair, clothing, trim, silhouette. The five battle members use Phaser frames.
const looks=[
  '834929 546382 dcb674 crop','362436 a5473a f1b465 curls','cb5727 306459 c58b4d beard','242039 824543 f69e61 tail',
  'ffc867 54764b e3c471 crop','763c32 704671 f7ce73 glasses','e4dbce 487e73 aace77 bun','342738 53516a b9bcc8 hood',
  'bfc6dc 47597d a7e4ff helm','351d32 b53342 f7c77d braid','e7edff 394681 aabffd crop','da602d 2b69a6 ffe39a crop',
  '282336 dae6dc 72e4bc bob','20192f 352549 a497ff mask','d8ccde b63341 efbd72 veil','68322a 88502b ffba49 ram',
  '241938 982a38 e6993d knot','a7defc 406cb5 d7ffff braid','703434 62418d ffcc64 glasses','22223e 226569 4eedcf mask',
  'ffcd6d f8e8c9 f7ab37 crown','e44623 712539 ff8644 flame','c7f7ff 5879c7 82ffff crown','ede9ff 522245 ff586b mask',
  'fff2d2 465797 ffd86b wings','1aa779 256055 b8fb85 tail','819bce 453372 60cdff ram','48233b e59f45 fff1b2 wings',
  '28213f 8c1c43 ff443b ram','ffbcd9 9361b2 fff3aa halo','6740ab 282049 d16aff ram'
]
export function previewSprite(i,role){
  const [hair,coat,trim,style]=looks[i-5].split(' ')
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const ctx=canvas.getContext('2d')
  const ink='171427',metal='d7ebf7',leather='54303b',skin=[6,14,26,32].includes(i)?'b16a49':'ffc595'
  function box(x,y,w,h,c){
    ctx.fillStyle='#'+c
    ctx.fillRect(x,y,w,h)
  }
  function line(x,y,u,v,w,c){
    const n=Math.max(Math.abs(x-u),Math.abs(y-v),1)
    for(let k=0;k<=n;k++)box(Math.round(x+(u-x)*k/n),Math.round(y+(v-y)*k/n),w,w,c)
  }
  function rim(x,y,w,h,c){
    box(x-1,y-1,w+2,h+2,ink)
    box(x,y,w,h,c)
  }
  const has=(...keys)=>keys.includes(style)
  if(has('wings','halo')){
    for(const dir of [-1,1])for(let j=0;j<4;j++){
      line(28,34,28+dir*(25-j*3),10+j*8,4,trim)
      line(28,33,28+dir*(25-j*3),10+j*8,2,'fffbea')
    }
  }
  if(has('halo')){
    for(let k=0;k<36;k++)box(28+Math.round(14*Math.cos(k*.175)),18+Math.round(14*Math.sin(k*.175)),2,2,trim)
  }
  // Cape, boots and tunic
  for(let k=0;k<16;k++){
    const x=17-Math.floor(k*.55)
    box(x,30+k,15,1,ink)
    box(x+1,30+k,13,1,k===15?trim:coat)
    box(x+2,30+k,3,1,'00000055')
  }
  for(const x of [20,33]){
    line(26,42,x,53,7,ink);line(27,42,x+1,53,5,leather)
    rim(x,53,9,4,leather);box(x,51,6,2,trim)
  }
  const robe=['Mage','Healer'].includes(role)
  rim(21,30,16,robe?22:15,coat)
  if(robe){rim(18,45,22,8,coat);box(18,51,22,2,trim)}
  box(22,33,4,11,'00000055');box(34,31,2,12,trim)
  box(20,40,19,4,leather);rim(29,41,3,2,trim)
  rim(37,34,9,5,leather)
  // Head and hair
  rim(19,14,20,15,hair);rim(21,12,16,2,hair)
  box(21,14,16,4,hair)
  box(24,20,15,9,skin);box(24,26,15,3,'ad534950')
  for(let k=0;k<4;k++)line(21+k*5,16,19+k*5,22-k%2*2,3,hair)
  box(28,22,2,4,ink);box(36,22,2,4,ink)
  box(23,14,7,1,'ffffff61')
  if(has('crop','flame'))for(let j=0;j<4;j++)line(21+j*4,15,19+j*5,9+j%2*3,3,hair)
  if(has('tail','braid','knot','bun'))rim(19,8,9,6,hair)
  if(has('tail','braid'))for(let j=0;j<6;j++)rim(15-j,13+j*3,4,4,j===5?trim:hair)
  if(has('curls'))for(let j=0;j<7;j++)rim(16+j*3,11+j%2*2,5,6,hair)
  if(has('bob','crown','wings','halo'))box(18,20,6,14,hair)
  if(has('glasses'))for(const x of [26,34]){box(x,21,6,1,trim);box(x,25,6,1,trim);box(x,21,1,5,trim)}
  if(has('beard','helm')||i===31){box(24,26,14,5,hair);box(27,30,8,4,hair)}
  if(has('mask','veil','hood','helm')){
    rim(18,12,22,6,coat);box(18,18,5,12,coat);box(20,17,20,2,trim)
    if(!has('helm'))box(25,26,15,5,coat)
  }
  if(has('ram','crown')||i===29){
    for(let x of [17,37]){line(x,16,x+(x<20?-4:4),7,4,trim);box(x,12,4,2,metal)}
    box(20,15,19,2,trim);rim(29,14,3,3,coat)
  }
  // Weapon silhouettes
  if(role==='Tank'){
    rim(12,31,15,17,coat);box(14,32,2,15,trim);box(17,38,9,2,trim);box(20,35,2,9,trim)
    line(45,14,45,54,2,leather);line(45,9,45,18,3,metal)
  }else if(role==='Archer'){
    for(const d of [-1,1]){
      line(44,19,44,53,1,metal)
      line(44,36+d*17,51,36+d*9,3,trim);line(51,36+d*9,53,36,3,trim)
    }
    line(33,36,59,36,2,metal)
  }else if(robe){
    line(45,17,45,56,3,leather);rim(42,15,9,9,trim);rim(44,17,5,5,coat);box(45,17,2,3,metal)
    if(role==='Healer'){box(46,14,1,11,metal);box(41,19,11,1,metal)}
  }else{
    const short=role==='Assassin'
    line(44,37,short?55:60,short?28:17,4,ink)
    line(45,37,short?56:61,short?28:17,2,i===8?leather:metal)
    line(42,31,50,37,2,trim)
    if(short)line(21,40,6,48,3,metal)
    if(i===7)rim(51,15,10,9,metal)
  }
  if(role!=='Tank'){rim(18,31,8,7,coat);box(18,31,8,2,trim);rim(19,39,6,5,leather)}
  return canvas.toDataURL()
}
