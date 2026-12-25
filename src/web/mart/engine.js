// Existing IDs 0–7 are persistent inventory keys. Append new products only.
// Name, purchase price, suggested price, fixture, sprite colour
export const goods=[
 ['Air mineral',2000,3500,1,'63cfee'],['Mi instan',2500,4000,0,'e94d36'],
 ['Susu',5000,8000,8,'74b8f4'],['Roti',6000,9500,5,'d58a42'],
 ['Telur',24000,30000,0,'efd2a5'],['Kopi',4000,6500,1,'99573b'],
 ['Jus',8000,12000,1,'ff9528'],['Es krim',9000,14500,2,'f89dbe'],
 ['Ciki',3200,5000,0,'f6af21'],['Biskuit',5200,8000,0,'4989d9'],
 ['Keripik kentang',7000,10500,0,'82c145'],['Wafer',4200,6500,0,'aa639e'],
 ['Soda',4500,7000,1,'f25947'],['Teh melati',3000,5000,1,'c77a29'],['Isotonik',5500,8500,1,'418ee5'],
 ['Donat',4000,6500,5,'ed87a6'],['Croissant',7500,11500,5,'d5822f'],
 ['Baguette',9000,13500,5,'f1b65e'],['Roti cokelat',4500,7000,5,'a86540'],['Bolu pandan',12000,17000,5,'9bc452'],
 ['Wortel',4000,6500,6,'ff8a2c'],['Tomat',3500,5500,6,'df5030'],['Kentang',6500,9500,6,'c69c53'],
 ['Brokoli',8000,12000,6,'46a05e'],['Jagung',5000,7500,6,'f4ca37'],['Terong',4500,7000,6,'86519e'],
 ['Apel',9000,13500,7,'ed4236'],['Jeruk',6000,9000,7,'ff972b'],['Pisang',7000,10500,7,'ffd84c'],
 ['Anggur',15000,22000,7,'9169c2'],['Pir',9500,14000,7,'b7d953'],['Stroberi',18000,26000,7,'ed5067'],
 ['Yoghurt',9000,13500,8,'e880b7'],['Keju',17000,24000,8,'f6c538'],['Mentega',14000,21000,8,'ff9e42'],
 ['Susu cokelat',6500,10000,8,'996451'],['Susu stroberi',6500,10000,8,'e47795'],
 ['Es stik',3500,6000,2,'e75938'],['Es kerucut',7000,11000,2,'bd7a50'],['Gelato',16000,24000,2,'9d80ce'],
 ['Es mochi',12000,18000,2,'91cb79'],['Sorbet mangga',11000,16500,2,'ffbc20'],
 ['Ayam',26000,36000,9,'f5afa0'],['Daging sapi',54000,72000,9,'c44348'],['Ikan',22000,30500,9,'82abbd'],
 ['Udang',36000,49000,9,'ed896f'],['Salmon',65000,87000,9,'f97552'],['Domba',58000,79000,9,'af3942'],
 ['Nugget',20000,28500,10,'ffc235'],['Sosis',15000,22000,10,'dc4840'],['Kentang beku',19000,27000,10,'58a8da'],
 ['Bakso',18000,26000,10,'b76b46'],['Dimsum',25000,35000,10,'ea8737'],['Tempura',21000,30000,10,'67bca6'],
 ['Sabun',4000,6500,11,'5ec4ad'],['Sampo',17000,24500,11,'7863cc'],['Tisu',8000,12000,11,'7dbdeb'],
 ['Detergen',22000,32000,11,'ef628f'],['Pasta gigi',10500,16000,11,'488cd5'],['Pembersih lantai',18000,27000,11,'85c240']
]
// Name, price, base capacity, required store level, electricity per day
export const fixtures=[
 ['Rak reguler',75000,24,1],['Kulkas minuman',175000,30,1,800],
 ['Freezer es krim',250000,24,13,1200],['Tanaman',30000,0,1],null,
 ['Rak roti',95000,16,3],['Rak sayuran',120000,20,5],['Rak buah',120000,20,7],
 ['Kulkas susu',200000,24,10,800],['Freezer daging',300000,18,16,1200],
 ['Freezer frozen food',275000,24,20,1200],['Rak rumah tangga',100000,20,25]
]
export const categories=[0,1,5,6,7,8,2,9,10,11]
export const products=kind=>goods.flatMap((g,i)=>g[3]===kind?[i]:[])
export const capacity=a=>fixtures[a.kind][2]*(a.grade+1)/2
export const limit=(a,j)=>Math.floor((capacity(a)+2-j)/3)
export const upgradeCost=a=>Math.round(fixtures[a.kind][1]*(a.grade===1 ? .75 : 1.25)/100)*100
export const total=a=>a.slots?.reduce((sum,b)=>sum+b.n,0)||0
export const unlocked=(s,kind)=>level(s)>=fixtures[kind][3]||s.items.some(a=>a.kind===kind)
export function rack(kind,p,first=products(kind)[0],amount=0){
 if(kind===3)return {kind,p}
 const a={kind,p,grade:1,slots:[]}
 while(capacity(a)<amount&&a.grade<3)a.grade++
 for(let j=0;j<3;j++){
  const n=Math.min(amount,limit(a,j))
  a.slots.push({i:j===0||n?first:null,n})
  amount-=n
 }
 return a
}
export function migrate(s){
 if(s.schema===2)return s
 for(const [j,g] of goods.entries()){
  s.stock[j]??=0;s.prices[j]??=g[2];s.average[j]??=g[1]
 }
 s.items=s.items.map(a=>{
  if(a.kind>=3)return a
  const kind=goods[a.i][3]
  if(!a.n&&a.kind!==0)return {...rack(a.kind,a.p),turn:!!a.turn}
  return {...rack(kind,a.p,a.i,a.n),turn:!!a.turn}
 })
 s.schema=2
 delete s.task
 s.player.path=[]
 return s
}
export const staff=[['Kasir',2,9000,'Melayani antrean'],['Pramuniaga',3,7000,'Mengisi rak dari gudang'],['Pembelian',6,12000,'Membeli stok saat hampir habis']]
export const level=s=>Math.min(100,1+Math.floor(Math.sqrt(s.sales/4)))
export const stage=s=>['Warung','Toko kelontong','Minimarket','Supermarket','Hypermarket','Mega Mart','Shopping Empire'][[6,11,21,36,51,76,101].findIndex(n=>level(s)<n)]
export const cost=(s,i)=>Math.round(goods[i][1]*(1+((s.day-1)*(i+3)%11-5)*(s.day===1?0:.015))/100)*100
export const rent=s=>2500+s.items.reduce((v,a)=>v+(fixtures[a.kind]?.[4]||0),0)+staff.reduce((v,a,i)=>v+((s.staff[i]||(s.wages&(1<<i)))?a[2]:0),0)
const report=()=>({income:0,capital:0,lost:0,sold:0,expense:0})
export function fresh(){
 return {schema:2,cash:500000,day:1,t:0,size:6,sales:0,report:report(),staff:[false,false,false],
  stock:goods.map(()=>0),prices:goods.map(g=>g[2]),average:goods.map(g=>g[1]),
  items:[{p:68,kind:4},rack(1,33,0,9),rack(0,19,1,10)],
  player:{p:67,path:[]},people:[{p:69,path:[],pay:3500,base:2000,id:1,arrival:0},{p:32,path:[],target:1,id:2},{p:81,path:[],target:2,id:3}],id:3,theme:0}
}
export const inside=(s,p)=>Number.isInteger(p)&&p>=0&&p%16<s.size&&p<s.size*16
const door=s=>16*(s.size-1)+1
function route(s,start,end,adjacent=true){
 const queue=[start],paths=new Map([[start,[]]])
 for(const p of queue){
  if(adjacent?[1,16].includes(Math.abs(p-end)):p===end)return paths.get(p)
  for(const q of [p+1,p-1,p+16,p-16]){
   if(!inside(s,q)||paths.has(q)||s.items.some(a=>a.p===q))continue
   queue.push(q);paths.set(q,[...paths.get(p),q])
  }
 }
}
export function valid(s,index,p){
 if(!inside(s,p)||p===door(s)||[s.player,...s.people].some(a=>a.p===p)||s.items.some((a,j)=>j!==index&&a.p===p))return false
 const copy={...s,items:s.items.filter((_,j)=>j!==index).concat({p})}
 return copy.items.every(a=>route(copy,door(s),a.p))&&[s.player,...s.people].every(a=>route(copy,a.p,door(s),false))
}
function check(ok,msg){if(!ok)throw Error(msg)}
function buy(s,i,n){
 const price=cost(s,i),total=price*n
 check(s.cash>=total,'Uang toko belum cukup')
 check(s.stock[i]+n<=100,'Gudang penuh untuk produk ini')
 const count=s.stock[i]+s.items.flatMap(a=>a.slots||[]).reduce((v,b)=>v+(b.i===i?b.n:0),0)
 s.average[i]=Math.round((s.average[i]*count+total)/(count+n))
 s.stock[i]+=n;s.cash-=total;s.delivery=8
}
function fill(s,a,j){
 const b=a.slots[j]
 if(b.i===null)return
 const n=Math.min(s.stock[b.i],limit(a,j)-b.n)
 s.stock[b.i]-=n;b.n+=n
}
const waiting=s=>s.people.find(a=>a.ready)
function pay(s){
 const c=waiting(s)
 if(!c)return
 s.cash+=c.pay;s.sales++;s.report.sold++;s.report.income+=c.pay;s.report.capital+=c.base
 c.ready=false;c.exit=true;c.path=[];s.lastSale=c.pay
}
export const expandCost=s=>200000*(s.size-5)**2
export function act(s,{type,i,p,n,kind,turn,slot=0}){
 const a=s.items[i]
 check(i===undefined||Number.isInteger(i),'Pilihan tidak sesuai')
 check(Number.isInteger(slot)&&slot>=0&&slot<3,'Bagian rak tidak tersedia')
 const b=a?.slots?.[slot]
 switch(type){
 case 'buy': check(goods[i]&&[5,10].includes(n),'Jumlah salah');check(unlocked(s,goods[i][3]),'Produk masih terkunci');buy(s,i,n);break
 case 'price':check(goods[i]&&Number.isInteger(n)&&n>=goods[i][1]&&n<=2*goods[i][2],'Harga di luar batas');s.prices[i]=n;break
 case 'hire':check(staff[i]&&level(s)>=staff[i][1],'Level belum cukup');s.staff[i]=!s.staff[i];if(s.staff[i])s.wages=(s.wages||0)|(1<<i);break
 case 'expand':check(s.size<10&&s.cash>=expandCost(s),'Uang belum cukup atau toko sudah maksimal');s.cash-=expandCost(s);s.size++;break
 case 'theme':s.theme=(s.theme+1)%3;break
 case 'place':{
  check((i===-1&&Number.isInteger(kind)&&fixtures[kind])||a,'Pilih perabot')
  check(valid(s,i,p),'Petak terisi atau jalan tertutup')
  if(a){a.p=p;a.turn=!!turn}
  else{
   check(unlocked(s,kind),'Level toko belum cukup');check(s.cash>=fixtures[kind][1],'Uang toko belum cukup')
   s.cash-=fixtures[kind][1];s.items.push({...rack(kind,p),turn:!!turn})
  }
  s.player.path=[];delete s.task
  for(const c of s.people){c.path=[];c.ready=false}
  break
 }
 case 'upgrade':{
  check(b&&a.grade<3,'Rak sudah maksimal')
  const price=upgradeCost(a)
  check(s.cash>=price,'Uang toko belum cukup')
  s.cash-=price;a.grade++;break
 }
 case 'assign':
  check(b&&(n===null||(Number.isInteger(n)&&goods[n]?.[3]===a.kind)),'Produk tidak cocok dengan rak')
  if(b.i!==n){
   if(b.n)s.stock[b.i]+=b.n
   b.n=0;b.i=n
  }
  break
 case 'walk':case 'fill':case 'pay':{
  if(type!=='walk')check(!s.task||s.task.type==='walk','Tunggu tugas selesai')
  if(type==='fill')check(b&&b.i!==null&&s.stock[b.i]&&b.n<limit(a,slot),'Cek stok gudang dan kapasitas rak')
  if(type==='pay')check(waiting(s),'Belum ada pembeli di kasir')
  const path=type==='walk'?route(s,s.player.p,p,false):route(s,s.player.p,type==='pay'?s.items[0].p:a.p)
  check(path,'Jalur tertutup');s.player.path=path;s.task={type,i,slot};break
 }
 case 'rescue':check(s.cash<12000&&!s.items.some(a=>total(a)||goods.some((g,k)=>g[3]===a.kind&&s.stock[k]))&&!s.people.some(a=>a.pay&&!a.exit),'Masih ada persediaan');s.stock[products(s.items.find(a=>a.slots).kind)[0]]=5;break
 default:throw Error('Aksi tidak dikenal')
 }
}
export function tick(s){
 for(let i=0;i<3;i++)if(s.staff[i])s.wages=(s.wages||0)|(1<<i)
 s.t++
 if(s.delivery)s.delivery--
 if(s.player.path.length)s.player.p=s.player.path.shift()
 if(s.task&&!s.player.path.length){
  if(s.task.type==='pay')pay(s)
  if(s.task.type==='fill')fill(s,s.items[s.task.i],s.task.slot)
  delete s.task
 }
 if(s.staff[0]&&s.t%4===0)pay(s)
 if(s.t%10===0)for(const a of s.items){
  a.slots?.forEach((b,j)=>{
   if(b.i===null)return
   if(s.staff[2]&&b.n<=2&&!s.stock[b.i]&&s.cash>=cost(s,b.i)*5)buy(s,b.i,5)
   if(s.staff[1])fill(s,a,j)
  })
 }
 for(const c of s.people){
  if(c.ready)continue
  if(c.path.length){c.p=c.path.shift();continue}
  if(c.exit){
   c.path=route(s,c.p,door(s),false)
   if(!c.path.length)c.done=true
  }else if(c.pay){
   const pos=s.people.filter(x=>x.pay&&!x.exit).sort((a,b)=>a.arrival-b.arrival).indexOf(c)
   const dest=s.items[0].p
   const spots=[dest+1,dest+16,dest-1,dest-16].filter(p=>inside(s,p)&&!s.items.some(x=>x.p===p)&&route(s,c.p,p,false))
   c.path=route(s,c.p,spots[pos%spots.length],false)
   c.ready=!c.path.length&&pos===0
  }else{
   const a=s.items[c.target]
   c.path=route(s,c.p,a.p)
   if(c.path.length)continue
   const available=a.slots.filter(b=>b.n>0)
   const item=available[Math.floor(Math.random()*available.length)]
   const price=s.prices[item?.i]
   if(!item||Math.random()<(price/goods[item.i][2]-1)*1.6){s.report.lost++;c.exit=true}
   else{item.n--;c.arrival=s.day*360+s.t;c.pay=price;c.base=s.average[item.i]}
  }
 }
 s.people=s.people.filter(c=>!c.done)
 if(s.t%Math.max(6,12-s.items.filter(a=>a.kind===3).length)===0&&s.people.length<6){
  const racks=s.items.map((a,j)=>total(a)?j:0).filter(Boolean)
  if(racks.length)s.people.push({p:door(s),target:racks[Math.floor(Math.random()*racks.length)],id:++s.id,path:[]})
 }
 if(s.t>=360){
  s.report.expense=Math.min(s.cash,rent(s));s.cash-=s.report.expense
  s.wages=0;s.yesterday=s.report;s.report=report();s.day++;s.t=0
 }
}
