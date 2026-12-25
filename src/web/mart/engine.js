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
 ['Freezer frozen food',275000,24,20,1200],['Rak rumah tangga',100000,20,25],
 ['Etalase seafood',390000,18,30,1400],['Rak mainan',550000,24,45],
 ['Etalase elektronik',1250000,18,55,900],['Meja kosmetik',1650000,24,65],
 ['Etalase mewah',3500000,12,80,1200]
]
// Fixture IDs and product IDs persist across saves. Keep the first 60 product IDs.
export const departments=[
 // kind, name, account level, fee, base cost for new goods
 [0,'Grocery',1,0,3200],[1,'Beverages',2,75000,5100],[5,'Bakery',5,250000,8500],
 [6,'Vegetables',8,450000,6500],[7,'Fruits',12,750000,9200],[8,'Dairy',16,1200000,12500],
 [2,'Ice Cream',20,2000000,11500],[9,'Meat',25,3500000,34000],[12,'Seafood',30,5000000,39000],
 [10,'Frozen Food',35,7500000,24500],[11,'Household',40,12000000,22000],
 [13,'Toys',45,18000000,35000],[14,'Electronics',55,30000000,115000],
 [15,'Cosmetics',65,50000000,95000],[16,'Luxury',80,100000000,350000]
]
export const categories=departments.map(d=>d[0])
export const department=kind=>departments.find(d=>d[0]===kind)
export const roman=['I','II','III','IV','V','VI']
// Each consecutive group of three is a permit. Numbers refer to existing goods.
const lines={
 0:[1,8,9,4,10,11,'Gula pasir','Garam','Tepung','Beras','Minyak goreng','Kecap','Sereal','Selai kacang','Madu','Granola','Beras merah','Minyak zaitun'],
 1:[0,13,12,5,6,14,'Teh lemon','Air kelapa','Kopi susu','Sari apel','Cokelat dingin','Teh persik','Matcha latte','Kopi hitam','Smoothie','Kombucha','Jus delima','Cold brew'],
 5:[3,18,'Roti keju',15,16,'Muffin','Brownies',19,'Cupcake','Cheesecake','Tiramisu','Tart buah','Macaron','Éclair','Waffle','Premium cake','Wedding cake','Royal pastry'],
 6:[20,21,22,23,24,25,'Sawi','Bayam','Kangkung','Paprika','Jamur tiram','Selada','Asparagus','Kale','Jamur kancing','Artichoke','Shiitake','Matsutake'],
 7:[26,27,28,29,30,31,'Mangga','Pepaya','Semangka','Melon','Nanas','Buah naga','Kiwi','Blueberry','Alpukat','Ceri','Durian','Melon madu'],
 8:[2,32,33,34,35,36,'Susu oat','Krim susu','Kefir','Keju krim','Mozzarella','Susu kambing','Greek yoghurt','Gouda','Ricotta','Brie','Parmesan','Burrata'],
 2:[7,37,38,39,40,41,'Es loli melon','Es kacang','Es vanila','Es pelangi','Es kopi','Es durian','Gelato matcha','Es tiramisu','Es stroberi','Es pistachio','Es truffle','Kue es krim'],
 9:[42,43,47,'Sayap ayam','Paha ayam','Dada ayam','Bebek','Iga sapi','Daging giling','Brisket','Has dalam','Daging asap','Sirloin','Ribeye','Iga domba','Tomahawk','Wagyu','Wagyu A5'],
 12:[44,45,46,'Cumi','Kerang','Tongkol','Tuna','Kakap','Bandeng','Gurita','Kepiting','Kerapu','Tiram','Scallop','Belut laut','Lobster','King crab','Abalon'],
 10:[48,49,50,51,52,53,'Siomai','Otak-otak','Cireng','Kebab','Pizza mini','Karaage','Gyoza','Lasagna','Takoyaki','Pizza keluarga','Steak beku','Paket BBQ'],
 11:[54,55,56,57,58,59,'Spons','Sabun cuci','Kain lap','Sikat','Pewangi','Sarung tangan','Sapu','Pel','Ember','Set alat makan','Wajan','Panci'],
 13:['Gasing','Kelereng','Yoyo','Bola','Boneka','Mobil mini','Puzzle','Balok kayu','Kartu hewan','Robot','Kereta mini','Pesawat mini','Rumah boneka','Mobil RC','Kit sains','Robot RC','Arena balap','Kota mini'],
 14:['Kabel USB','Earphone','Charger','Mouse','Flashdisk','Speaker mini','Power bank','Keyboard','Webcam','Headset','Mikrofon','Jam pintar','Tablet','Kamera','Ponsel','Konsol','Laptop','TV pintar'],
 15:['Lip balm','Bedak','Toner','Maskara','Lipstik','Blush','Serum','Pelembap','Tabir surya','Palet mata','Foundation','Concealer','Parfum','Krim malam','Masker premium','Set rias','Serum emas','Parfum eksklusif'],
 16:['Dompet kulit','Syal sutra','Sabuk','Bros','Kacamata','Pena emas','Jam klasik','Tas kulit','Anting','Kalung','Cincin','Gelang','Mutiara','Liontin safir','Jam emas','Tas desainer','Cincin berlian','Mahkota']
}
const palette=['df6440','f4b83f','549dd1','92bf58','a870ae','e8829c']
const lists=new Map(),tiers=[]
for(const [kind,,,,base] of departments){
 const ids=lines[kind].map((item,pos)=>{
  const tier=1+Math.floor(pos/3)
  const id=typeof item==='number'?item:goods.length
  if(id===goods.length){
   const price=Math.round(base*[1,1.4,2,3,4.5,7][tier-1]*(1+pos%3*.13)/100)*100
   goods.push([item,price,Math.round(price*(1.36+tier*.035)/100)*100,kind,palette[pos%6]])
  }
  goods[id][3]=kind
  tiers[id]=tier
  return id
 })
 lists.set(kind,ids)
}
// Baguette retains its legacy ID as a fourth item in Bakery II.
lists.get(5).splice(6,0,17)
tiers[17]=2
export const products=kind=>lists.get(kind)||[]
export const tierOf=id=>tiers[id]
export const licensed=(s,id)=>!!goods[id]&&s.permits[goods[id][3]]>=tiers[id]
export const unlocked=(s,kind)=>kind===3||s.permits[kind]>0
export const feeFor=(kind,tier)=>{
 const fee=department(kind)[3]
 if(tier===1)return fee
 const scale=kind===0?0.15:fee/250000
 return Math.round([0,0,75000,150000,300000,550000,1000000][tier]*scale/1000)*1000
}
function purchasePermit(s,kind,tier){
 const d=department(kind)
 check(d&&Number.isInteger(tier)&&tier>=1&&tier<=6,'Lisensi tidak tersedia')
 check(tier===(s.permits[kind]||0)+1,'Beli lisensi secara berurutan')
 check(tier>1||level(s)>=d[2],'Level toko belum cukup')
 const price=feeFor(kind,tier)
 check(s.cash>=price,'Uang toko belum cukup')
 s.cash-=price
 s.permits[kind]=tier
}
export const capacity=a=>fixtures[a.kind][2]*(a.grade+1)/2
export const limit=(a,j)=>Math.floor((capacity(a)+2-j)/3)
export const upgradeCost=a=>Math.round(fixtures[a.kind][1]*(a.grade===1 ? .75 : 1.25)/100)*100
export const total=a=>a.slots?.reduce((sum,b)=>sum+b.n,0)||0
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
 if(s.schema===4)return s
 if(s.schema===3)return warehouseSave(s)
 for(const [j,g] of goods.entries()){
  s.stock[j]??=0;s.prices[j]??=g[2];s.average[j]??=g[1]
 }
 if(s.schema!==2)s.items=s.items.map(a=>{
  if(a.kind>=3)return a
  const kind=goods[a.i][3]
  if(!a.n&&a.kind!==0)return {...rack(a.kind,a.p),turn:!!a.turn}
  return {...rack(kind,a.p,a.i,a.n),turn:!!a.turn}
 })
 // Preserve all previously accessible products including seafood from meat freezers.
 s.permits={0:2,1:2}
 for(const kind of [5,6,7,8,2,9,10,11]){
  if(level(s)>=fixtures[kind][3]||s.items.some(a=>a.kind===kind))s.permits[kind]=2
 }
 if(s.permits[5])s.permits[5]=3
 if(s.permits[9])s.permits[12]=1
 for(const a of s.items){
  if(a.kind===9&&a.slots.some(b=>goods[b.i]?.[3]===12))a.legacySeafood=true
 }
 for(let id=0;id<60;id++){
  if(s.stock[id]||s.items.some(a=>a.slots?.some(b=>b.i===id)))s.permits[goods[id][3]]=Math.max(s.permits[goods[id][3]]||0,tierOf(id))
 }
 s.schema=3
 delete s.task
 s.player.path=[]
 return warehouseSave(s)
}
export const staff=[['Kasir',2,9000,'Melayani antrean'],['Pramuniaga',3,7000,'Mengisi rak dari gudang'],['Pembelian',6,12000,'Membeli stok saat hampir habis']]
export const level=s=>Math.min(100,1+Math.floor(Math.sqrt(s.sales/4)))
export const stage=s=>['Warung','Toko kelontong','Minimarket','Supermarket','Hypermarket','Mega Mart','Shopping Empire'][[6,11,21,36,51,76,101].findIndex(n=>level(s)<n)]
export const cost=(s,i)=>Math.round(goods[i][1]*(1+((s.day-1)*(i+3)%11-5)*(s.day===1?0:.015))/100)*100
export const rent=s=>2500+s.items.reduce((v,a)=>v+(fixtures[a.kind]?.[4]||0),0)+staff.reduce((v,a,i)=>v+((s.staff[i]||(s.wages&(1<<i)))?a[2]:0),0)
const report=()=>({income:0,capital:0,lost:0,sold:0,expense:0})
export function fresh(){
 return {schema:4,bins:[{kind:0,grade:1},null,null,null],shipments:[],permits:{0:1},cash:500000,day:1,t:0,size:6,sales:0,report:report(),staff:[false,false,false],
  stock:goods.map(()=>0),prices:goods.map(g=>g[2]),average:goods.map(g=>g[1]),
  items:[{p:68,kind:4},rack(0,33,8,7),rack(0,19,1,10)],
  player:{p:67,path:[]},people:[{p:69,path:[],pay:5000,base:3200,id:1,arrival:0},{p:32,path:[],target:1,id:2},{p:81,path:[],target:2,id:3}],id:3,theme:0}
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
export function passage(s){
 for(const j of [s.size-2,s.size-1,s.size-3,s.size-4]){
  if(route(s,door(s),16*j,false))return 16*j
 }
 return door(s)
}
export function valid(s,index,p){
 if(s.task?.type==="fill"||s.worker?.task)return false
 if(!inside(s,p)||p===door(s)||p===passage(s)||[s.player,...s.people].some(a=>a.p===p)||s.items.some((a,j)=>j!==index&&a.p===p))return false
 const copy={...s,items:s.items.filter((_,j)=>j!==index).concat({p})}
 return route(copy,door(s),passage(s),false)!==undefined&&copy.items.every(a=>route(copy,door(s),a.p))&&[s.player,...s.people].every(a=>route(copy,a.p,door(s),false))
}
function check(ok,msg){if(!ok)throw Error(msg)}
// Capacity and incremental prices for each grade of storage rack.
export const binTypes=[
 ['Rak kayu',[100,250,400],[95000,150000,290000]],
 ['Rak baja',[300,500,750],[380000,350000,680000]],
 ['Rak palet',[600,1000,1500],[1300000,1700000,3400000]],
 ['Rak industri',[1200,1800,2500],[4800000,7100000,12500000]]
]
export const binSize=b=>b?binTypes[b.kind][1][b.grade-1]:0
export const warehouseSize=s=>s.bins.reduce((v,b)=>v+binSize(b),0)
export function binLoads(s){
 let left=stored(s)
 return s.bins.map(b=>{const n=Math.min(left,binSize(b));left-=n;return n})
}
export const arrivalAt=10,unloadAt=20,departAt=28
export const stored=s=>s.stock.reduce((v,n)=>v+n,0)
export const incoming=(s,id)=>s.shipments.reduce((v,b)=>v+(id===undefined?b.units:b.lines[id]?.n||0),0)
export const space=s=>warehouseSize(s)-stored(s)-incoming(s)
function warehouseSave(s){
 s.bins=[{kind:0,grade:1},null,null,null]
 // Grandfather existing stock into the smallest sufficient racks.
 for(let i=0;i<4&&warehouseSize(s)<stored(s);i++){
  const need=stored(s)-warehouseSize(s)+binSize(s.bins[i])
  const choices=binTypes.flatMap(([,sizes],kind)=>sizes.map((_,j)=>({kind,grade:j+1})))
  s.bins[i]=choices.sort((a,b)=>binSize(a)-binSize(b)).find(b=>binSize(b)>=need)||choices.at(-1)
 }
 s.shipments=[]
 s.schema=4
 delete s.delivery
 return s
}
function buy(s,i,n){
 const price=cost(s,i),total=price*n
 check(s.cash>=total,'Uang toko belum cukup')
 check(space(s)>=n,'Kapasitas gudang tidak cukup')
 let batch=s.shipments.at(-1)
 if(!batch||batch.age>=arrivalAt){
  batch={age:0,lines:{},units:0}
  s.shipments.push(batch)
 }
 const line=batch.lines[i]??={n:0,cost:0}
 line.n+=n;line.cost+=total
 batch.units+=n
 s.cash-=total
}
function deliver(s){
 const batch=s.shipments[0]
 if(!batch)return
 batch.age++
 if(batch.age>=unloadAt&&batch.units>0){
  for(const [id,line] of Object.entries(batch.lines)){
   const i=Number(id)
   const count=s.stock[i]+s.items.flatMap(a=>a.slots||[]).reduce((v,b)=>v+(b.i===i?b.n:0),0)
   s.average[i]=Math.round((s.average[i]*count+line.cost)/(count+line.n))
   s.stock[i]+=line.n
  }
  batch.units=0;batch.lines={}
 }
 if(batch.age>=departAt)s.shipments.shift()
}
// Negative waypoints link the store entrance to the warehouse doorway.
const bridge=[-1,-2,-3,-4]
function pickup(s,worker,i,slot){
 const entry=passage(s),path=route(s,worker.p,entry,false)
 worker.path=[...path,...bridge,-3,-2,-1,entry,...route(s,entry,s.items[i].p)]
 return {type:'fill',i,slot,product:s.items[i].slots[slot].i}
}
function advance(s,actor,task){
 if(actor.path.length)actor.p=actor.path.shift()
 if(!task)return
 if(actor.p===-4)task.carry=true
 if(actor.path.length)return task
 if(task.type==='pay')pay(s)
 if(task.type==='fill'&&s.items[task.i].slots[task.slot].i===task.product)fill(s,s.items[task.i],task.slot)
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
 case 'bin':{
  check(Number.isInteger(i)&&i>=0&&i<4&&Number.isInteger(kind)&&binTypes[kind],'Rak tidak tersedia')
  const old=s.bins[i],grade=old?.kind===kind?old.grade+1:1
  check(n===grade&&grade<=3,'Cek level rak')
  const next={kind,grade}
  check(binSize(next)>binSize(old),'Pilih kapasitas lebih besar')
  const price=binTypes[kind][2][grade-1]
  check(s.cash>=price,'Uang toko belum cukup')
  s.cash-=price;s.bins[i]=next;break
 }
 case 'permit':purchasePermit(s,i,n);break
 case 'buy': check(goods[i]&&[5,10].includes(n),'Jumlah salah');check(licensed(s,i),'Lisensi produk belum aktif');buy(s,i,n);break
 case 'price':check(licensed(s,i)&&Number.isInteger(n)&&n>=goods[i][1]&&n<=2*goods[i][2],'Harga di luar batas');s.prices[i]=n;break
 case 'hire':check(staff[i]&&level(s)>=staff[i][1],'Level belum cukup');s.staff[i]=!s.staff[i];if(s.staff[i])s.wages=(s.wages||0)|(1<<i);break
 case 'expand':check(!s.worker?.task&&s.task?.type!=='fill'&&!s.shipments.length,'Tunggu pengiriman selesai');check(s.size<10&&s.cash>=expandCost(s),'Uang belum cukup atau toko sudah maksimal');s.cash-=expandCost(s);s.size++;break
 case 'theme':s.theme=(s.theme+1)%3;break
 case 'place':{
  check((i===-1&&Number.isInteger(kind)&&fixtures[kind])||a,'Pilih perabot')
  check(!s.worker?.task&&s.task?.type!=='fill','Tunggu pengisian rak selesai')
  check(valid(s,i,p),'Petak terisi atau jalan tertutup')
  if(a){a.p=p;a.turn=!!turn}
  else{
   check(unlocked(s,kind),'Buka departemen di Lisensi');check(s.cash>=fixtures[kind][1],'Uang toko belum cukup')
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
  check(b&&(n===null||(Number.isInteger(n)&&licensed(s,n)&&(goods[n][3]===a.kind||(a.legacySeafood&&[44,45,46].includes(n))))),'Produk tidak cocok dengan rak')
  if(b.i!==n){
   check(!b.n||space(s)>=b.n,'Gudang penuh, kosongkan ruang dulu')
   if(b.n)s.stock[b.i]+=b.n
   b.n=0;b.i=n
  }
  break
 case 'walk':case 'fill':case 'pay':{
  check(!s.task||s.task.type==='walk','Tunggu tugas selesai')
  if(type==='fill')check(b&&b.i!==null&&s.stock[b.i]&&b.n<limit(a,slot),'Cek stok gudang dan kapasitas rak')
  if(type==='pay')check(waiting(s),'Belum ada pembeli di kasir')
  if(type==='fill'){
   check(!s.worker?.task||s.worker.task.i!==i||s.worker.task.slot!==slot,'Sedang diisi staf')
   s.task=pickup(s,s.player,i,slot);break
  }
  const path=type==='walk'?route(s,s.player.p,p,false):route(s,s.player.p,type==='pay'?s.items[0].p:a.p)
  check(path,'Jalur tertutup');s.player.path=path;s.task={type,i,slot};break
 }
 case 'rescue':check(!incoming(s)&&space(s)>=5&&s.cash<16000&&!s.items.some(a=>total(a)||goods.some((g,k)=>g[3]===a.kind&&s.stock[k]))&&!s.people.some(a=>a.pay&&!a.exit),'Masih ada persediaan');s.stock[products(s.items.find(a=>a.slots).kind)[0]]=5;break
 default:throw Error('Aksi tidak dikenal')
 }
}
export function tick(s){
 for(let i=0;i<3;i++)if(s.staff[i])s.wages=(s.wages||0)|(1<<i)
 s.t++
 deliver(s)
 s.task=advance(s,s.player,s.task)
 if(s.worker){
  s.worker.task=advance(s,s.worker,s.worker.task)
  if(!s.worker.task)delete s.worker
 }
 if(s.staff[0]&&s.t%4===0)pay(s)
 if(s.t%10===0)for(const a of s.items){
  a.slots?.forEach((b,j)=>{
   if(b.i===null)return
   if(s.staff[2]&&space(s)>=5&&!incoming(s,b.i)&&licensed(s,b.i)&&b.n<=2&&!s.stock[b.i]&&s.cash>=cost(s,b.i)*5)buy(s,b.i,5)
   if(s.staff[1]&&!s.worker&&s.stock[b.i]&&b.n<limit(a,j)&&s.task?.product!==b.i){
    s.worker={p:door(s),path:[]}
    s.worker.task=pickup(s,s.worker,s.items.indexOf(a),j)
   }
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
 const variety=new Set(s.items.flatMap(a=>a.slots?.filter(b=>b.n>0).map(b=>b.i)||[])).size
 const interval=Math.max(6,12-s.items.filter(a=>a.kind===3).length-Math.floor(variety/4))
 if(s.t%interval===0&&s.people.length<6){
  const racks=s.items.map((a,j)=>total(a)?j:0).filter(Boolean)
  if(racks.length)s.people.push({p:door(s),target:racks[Math.floor(Math.random()*racks.length)],id:++s.id,path:[]})
 }
 if(s.t>=360){
  s.report.expense=Math.min(s.cash,rent(s));s.cash-=s.report.expense
  s.wages=0;s.yesterday=s.report;s.report=report();s.day++;s.t=0
 }
}
