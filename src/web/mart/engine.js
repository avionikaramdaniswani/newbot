export const goods=[
 ['Air mineral',2000,3500],['Mi instan',2500,4000],['Susu',5000,8000],['Roti',6000,9500],
 ['Telur',24000,30000],['Kopi',4000,6500],['Jus',8000,12000],['Es krim',9000,14500]
]
export const fixtures=[['Rak kayu',65000,12],['Kulkas',125000,20],['Freezer',180000,28],['Tanaman',30000,0]]
export const staff=[['Kasir',2,9000,'Melayani antrean'],['Pramuniaga',3,7000,'Mengisi rak dari gudang'],['Pembelian',6,12000,'Membeli stok saat hampir habis']]
export const level=s=>Math.min(100,1+Math.floor(Math.sqrt(s.sales/4)))
export const stage=s=>['Warung','Toko kelontong','Minimarket','Supermarket','Hypermarket','Mega Mart','Shopping Empire'][[6,11,21,36,51,76,101].findIndex(n=>level(s)<n)]
export const cost=(s,i)=>Math.round(goods[i][1]*(1+((s.day-1)*(i+3)%11-5)*(s.day===1?0:.015))/100)*100
export const rent=s=>2500+s.items.filter(a=>[1,2].includes(a.kind)).length*800+staff.reduce((v,a,i)=>v+((s.staff[i]||(s.wages&(1<<i)))?a[2]:0),0)
const report=()=>({income:0,capital:0,lost:0,sold:0,expense:0})
export function fresh(){
 return {cash:500000,day:1,t:0,size:6,sales:0,report:report(),staff:[false,false,false],
  stock:goods.map(()=>0),prices:goods.map(g=>g[2]),average:goods.map(g=>g[1]),
  items:[{p:68,kind:4},{p:33,kind:0,i:0,n:9},{p:19,kind:0,i:1,n:10}],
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
 const count=s.stock[i]+s.items.reduce((v,a)=>v+(a.i===i?a.n:0),0)
 s.average[i]=Math.round((s.average[i]*count+total)/(count+n))
 s.stock[i]+=n;s.cash-=total;s.delivery=8
}
function fill(s,a){
 const n=Math.min(s.stock[a.i],fixtures[a.kind][2]-a.n)
 s.stock[a.i]-=n;a.n+=n
}
const waiting=s=>s.people.find(a=>a.ready)
function pay(s){
 const c=waiting(s)
 if(!c)return
 s.cash+=c.pay;s.sales++;s.report.sold++;s.report.income+=c.pay;s.report.capital+=c.base
 c.ready=false;c.exit=true;c.path=[];s.lastSale=c.pay
}
export const expandCost=s=>200000*(s.size-5)**2
export function act(s,{type,i,p,n,kind,turn}){
 const a=s.items[i]
 check(i===undefined||Number.isInteger(i),'Pilihan tidak sesuai')
 switch(type){
 case 'buy': check(goods[i]&&[5,10].includes(n),'Jumlah salah');buy(s,i,n);break
 case 'price':check(goods[i]&&Number.isInteger(n)&&n>=goods[i][1]&&n<=2*goods[i][2],'Harga di luar batas');s.prices[i]=n;break
 case 'hire':check(staff[i]&&level(s)>=staff[i][1],'Level belum cukup');s.staff[i]=!s.staff[i];if(s.staff[i])s.wages=(s.wages||0)|(1<<i);break
 case 'expand':check(s.size<10&&s.cash>=expandCost(s),'Uang belum cukup atau toko sudah maksimal');s.cash-=expandCost(s);s.size++;break
 case 'theme':s.theme=(s.theme+1)%3;break
 case 'place':{
  check((i===-1&&Number.isInteger(kind)&&fixtures[kind])||a,'Pilih perabot')
  check(valid(s,i,p),'Petak terisi atau jalan tertutup')
  if(a){a.p=p;a.turn=!!turn}
  else{
   check(s.cash>=fixtures[kind][1],'Uang toko belum cukup')
   s.cash-=fixtures[kind][1];s.items.push({kind,p,i:kind===2?7:0,n:0,turn:!!turn})
  }
  s.player.path=[];delete s.task
  for(const c of s.people){c.path=[];c.ready=false}
  break
 }
 case 'assign':
  check(a&&a.kind<3&&Number.isInteger(n)&&goods[n]&&(n!==7||a.kind===2),'Es krim perlu freezer')
  check(s.stock[a.i]+a.n<=100,'Gudang penuh');s.stock[a.i]+=a.n;a.n=0;a.i=n;break
 case 'walk':case 'fill':case 'pay':{
  if(type!=='walk')check(!s.task||s.task.type==='walk','Tunggu tugas selesai')
  if(type==='fill')check(a?.kind<3&&s.stock[a.i]&&a.n<fixtures[a.kind][2],'Cek stok gudang dan kapasitas rak')
  if(type==='pay')check(waiting(s),'Belum ada pembeli di kasir')
  const path=type==='walk'?route(s,s.player.p,p,false):route(s,s.player.p,type==='pay'?s.items[0].p:a.p)
  check(path,'Jalur tertutup');s.player.path=path;s.task={type,i};break
 }
 case 'rescue':check(s.cash<12000&&!s.stock.slice(0,7).some(Boolean)&&!s.items.some(a=>a.n)&&!s.people.some(a=>a.pay&&!a.exit),'Masih ada persediaan');s.stock[0]=5;break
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
  if(s.task.type==='fill')fill(s,s.items[s.task.i])
  delete s.task
 }
 if(s.staff[0]&&s.t%4===0)pay(s)
 if(s.t%10===0)for(const a of s.items.filter(a=>a.kind<3)){
  if(s.staff[2]&&a.n<=2&&!s.stock[a.i]&&s.cash>=cost(s,a.i)*5)buy(s,a.i,5)
  if(s.staff[1])fill(s,a)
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
   const price=s.prices[a.i]
   if(!a.n||Math.random()<(price/goods[a.i][2]-1)*1.6){s.report.lost++;c.exit=true}
   else{a.n--;c.arrival=s.day*360+s.t;c.pay=price;c.base=s.average[a.i]}
  }
 }
 s.people=s.people.filter(c=>!c.done)
 if(s.t%Math.max(6,12-s.items.filter(a=>a.kind===3).length)===0&&s.people.length<6){
  const racks=s.items.map((a,j)=>a.n?j:0).filter(Boolean)
  if(racks.length)s.people.push({p:door(s),target:racks[Math.floor(Math.random()*racks.length)],id:++s.id,path:[]})
 }
 if(s.t>=360){
  s.report.expense=Math.min(s.cash,rent(s));s.cash-=s.report.expense
  s.wages=0;s.yesterday=s.report;s.report=report();s.day++;s.t=0
 }
}
