import {scene,productIcon} from './art.js'
import {binSize,binTypes,binLoads,warehouseSize,space,stored,incoming,arrivalAt,unloadAt,departAt,departments,department,feeFor,roman,licensed,tierOf,categories,products,rack,limit,total,capacity,upgradeCost,migrate,unlocked,act,tick,fresh,goods,cost,staff,fixtures,valid,inside,level,stage,rent,expandCost} from './engine.js'
const $=q=>document.querySelector(q),world=$('#world'),canvas=document.createElement('canvas'),dialog=$('dialog')
const rp=n=>'Rp'+n.toLocaleString('id-ID')
const btn=(title,id,primary=false)=>'<button data-id="'+id+'" class="'+(primary?'primary':'')+'">'+title+'</button>'
const row=(name,right='',sub='')=>'<div class="row"><span>'+name+'<small>'+sub+'</small></span>'+right+'</div>'
const key='mart-v1'
let token=location.hash.slice(1)||sessionStorage.mart
if(token){sessionStorage.mart=token;history.replaceState(null,'','/mart')}
let s,rev,draw,coords,ghost,pixi,texture,timer,view='',index,previous='',busy=false
function toast(msg){
 clearTimeout(timer)
 $('output').hidden=true
 const el=dialog.open?$('dialog p'):$('output')
 el.hidden=false;el.textContent=msg
 timer=setTimeout(()=>{el.textContent='';$('output').hidden=true},2400)
}
function resize(){
 const {clientWidth:w,clientHeight:h}=world.parentElement
 const width=Math.max(310,s.size*28+142,Math.round(w*300/h))
 const pad=112
 world.style.inset=-(pad*w/width)+'px'
 canvas.width=width+2*pad
 canvas.height=Math.round(width*h/w)+2*pad
 camera()
 draw=scene(canvas)
 if(pixi){pixi.renderer.resize(canvas.width,canvas.height);texture.source.resize(canvas.width,canvas.height)}
}
async function initPixi(){
 try{
  const {Application,Texture,Sprite}=await import('./pixi.js')
  const app=new Application()
  await app.init({width:canvas.width,height:canvas.height,autoStart:false,preference:'webgl'})
  texture=Texture.from(canvas);texture.source.scaleMode='nearest'
  app.stage.addChild(new Sprite(texture))
  app.canvas.addEventListener('webglcontextlost',()=>{pixi=null;world.replaceChildren(canvas)})
  pixi=app;world.replaceChildren(app.canvas)
 }catch{world.replaceChildren(canvas)}
}
let last=0
function frame(t){
 requestAnimationFrame(frame)
 if(t-last<40)return
 last=t;coords=draw(s,t,ghost)
 if(pixi){texture.source.update();pixi.render()}
}
function hud(){
 const lv=level(s),minutes=420+Math.floor(s.t*2.5)
 $('#stage').className=stage(s).length>10?'long':''
 $('#stage').textContent=stage(s)+' · Lv. '+lv
 $('#cash').className=String(s.cash).length>7?'compact':''
 $('#xp').max=(2*lv-1)*4;$('#xp').value=lv===100?$('#xp').max:s.sales-4*(lv-1)**2
 $('#cash').textContent=rp(s.cash)
 $('#clock').className=(minutes>=1080?'night':'')+(s.day>=10?' long':'')
 $('#clock').textContent='Hari '+s.day+' · '+String(Math.floor(minutes/60)).padStart(2,'0')+'.'+String(minutes%60).padStart(2,'0')
 $('#mode').textContent=token?'':'Latihan'
 const c=s.people.find(a=>a.ready),empty=s.items.findIndex(a=>a.slots?.some(b=>b.i!==null&&!b.n))
 syncPhone(empty>=0)
 let content=''
 if(ghost){
  ghost.ok=valid(s,ghost.i,ghost.p)
  content=btn('Batal','cancel')+btn('Putar','rotate')+btn(ghost.ok?'Pasang':'Pilih petak','place',true)
 }else if(s.task)content=s.task.type==='fill'?(s.task.carry?'Membawa kardus…':'Menuju gudang…'):'Berjalan…'
 else if(c&&!s.staff[0])content=icon('register')+'<span>Kasir<b>'+rp(c.pay)+'</b></span>'+btn('Terima','pay',true)
 if(previous!==content){$('#action').innerHTML=content;previous=content}
}
function sheet(title,html){
 $('output').hidden=true
 $('dialog p').textContent=''
 $('.title strong').innerHTML=(['build','supply','team','report','licenses'].includes(view)?icon(view):'')+title
 $('section').innerHTML=html
 if(!dialog.open)dialog.showModal()
}
const apps=[['Pemasok','supply'],['Konstruksi','build'],['Karyawan','team'],['Keuangan','report'],['Gudang','storage'],['Lisensi','licenses'],['Logistik','logistics'],['Pengaturan','settings']]
const stack=[]
let lastLog=''
function syncPhone(empty){
 $('#eta').hidden=!s.shipments.length
 $('#eta').textContent=deliveryStatus()
 if(dialog.open&&view==='logistics'&&!busy){
  const scroll=$('#app').scrollTop
  const html=logistics()
  if(html!==lastLog){$('section').innerHTML=html;lastLog=html;$('#app').scrollTop=scroll}
 }
 const alert=empty&&localStorage.martAlerts!=='off'
 $('#mobile').classList.toggle('alert',alert)
 $('#mobile').hidden=!!ghost
 $('[data-id=storage]').classList.toggle('alert',alert)
 $('time').textContent=$('#clock').textContent.split(' · ')[1]
 $('#today').textContent='Hari '+s.day+' · '+rp(s.cash)
}
function back(){
 const page=stack.pop()
 if(page){slot=page[2];category=page[3];open(page[0],page[1]);$('#app').scrollTop=0}
 else dialog.close()
}
function navigate(name,i,part=0){
 if(dialog.open&&name!=='home')stack.push([view,index,slot,category])
 else stack.length=0
 slot=part
 open(name,i)
 $('#app').scrollTop=0
}
let category=0,slot=0
const typeNames=Object.fromEntries(departments.map(([k,name])=>[k,name]))
const parts=kind=>[2,9,10,12].includes(kind)?['Kiri','Tengah','Kanan']:['Atas','Tengah','Bawah']
function directory(){
 const count=categories.filter(k=>unlocked(s,k)).length
 return '<div class="summary"><b>'+count+' / 15 departemen</b><small>'+rp(s.cash)+'</small></div>'+
 departments.map(([k,name,lv,price])=>{
  const owned=s.permits[k]
  const status=owned?owned+'/6':level(s)<lv?'Lv. '+lv:rp(price)
  return '<button class="department" data-id="department:'+k+'">'+productIcon(products(k)[0])+'<span>'+name+'</span><small>'+status+'</small>›</button>'
 }).join('')
}
function permitPage(k){
 const [,name,lv]=department(k),owned=s.permits[k]||0
 const next=owned+1,blocked=!owned&&level(s)<lv
 const button=owned===6?'Semua lisensi aktif':blocked?'Lv. '+lv+' · '+rp(feeFor(k,1))+' untuk membuka':
  btn((owned?'Beli '+roman[owned]:'Buka departemen')+' · '+rp(feeFor(k,next)),'permit:'+k+':'+next,true)
 return '<div class="summary"><b>'+owned+'/6 aktif</b><small>'+rp(s.cash)+'</small></div>'+
 '<div class="purchase">'+button+'</div><small>'+fixtures[k][0]+' · Lisensi I termasuk saat dibuka</small>'+
 roman.map((num,t)=>{
  const list=products(k).filter(j=>tierOf(j)===t+1)
  const status=t<owned?'Aktif':t===0?'Termasuk':rp(feeFor(k,t+1))
  return '<article class="permit '+(t===owned?'next':'')+'"><b>'+name+' '+num+'</b><small>'+status+'</small><div>'+
   list.map(j=>'<span>'+productIcon(j)+goods[j][0]+'</span>').join('')+'</div></article>'
 }).join('')
}
function deliveryStatus(){
 const batch=s.shipments[0]
 if(!batch)return 'Tidak ada pengiriman'
 const age=batch.age
 if(age>=unloadAt)return 'Truk berangkat'
 return (age<arrivalAt?'Dalam perjalanan':'Bongkar barang')+' · '+Math.ceil((unloadAt-age)/2)+' dtk'
}
function stockInfo(){
 const max=warehouseSize(s)
 return '<div class="summary"><b>Gudang</b>'+stored(s)+' / '+max+'</div><progress class="capacity" max="'+max+'" value="'+(max-space(s))+'"></progress><small>'+incoming(s)+' dalam perjalanan · '+Math.max(0,space(s))+' ruang kosong</small>'
}
function logistics(){
 return stockInfo()+btn('Kelola rak kardus','bins')+
 '<h3>'+deliveryStatus()+'</h3>'+s.shipments.map((batch,k)=>
 (k?'<b>Antrean · '+Math.ceil((departAt-s.shipments[0].age+unloadAt)/2)+' dtk</b>':'')+
 Object.entries(batch.lines).map(([id,line])=>row(goods[id][0]+' × '+line.n,rp(line.cost))).join('')).join('')+btn('Lihat persediaan','storage')
}
function binMenu(i){
 const b=s.bins[i]
 const load=binLoads(s)[i]
 const heading=b?row(binTypes[b.kind][0],load+' / '+binSize(b),'Level '+b.grade):'Pilih rak kardus'
 const options=binTypes.map(([name,sizes,prices],kind)=>{
  const same=b?.kind===kind,grade=same?b.grade+1:1
  if(grade>3||sizes[grade-1]<=binSize(b))return ''
  return row((same?'Upgrade Lv. '+grade:name),btn(rp(prices[grade-1]),'bin:'+i+':'+kind,same),sizes[grade-1]+' unit')
 }).join('')
 return stockInfo()+heading+(options||'<small>Kapasitas maksimal</small>')+(options&&b?'<small>Penggantian rak mempertahankan stok. Rak lama tidak dijual kembali.</small>':'')
}
function binList(){
 const loads=binLoads(s)
 return stockInfo()+s.bins.map((b,i)=>row('Rak '+(i+1),btn(b?'Atur':'Pasang','binMenu:'+i),b?binTypes[b.kind][0]+' · Lv. '+b.grade+' · '+loads[i]+'/'+binSize(b):'Kosong')).join('')
}
let zoom=1,dx=0,dy=0,moved=false
const fingers=new Map()
function camera(){
 const maxX=(world.clientWidth*zoom-world.parentElement.clientWidth)/2
 const maxY=(world.clientHeight*zoom-world.parentElement.clientHeight)/2
 dx=Math.max(-maxX,Math.min(dx,maxX))
 dy=Math.max(-maxY,Math.min(dy,maxY))
 world.style.transform='translate('+dx+'px,'+dy+'px) scale('+zoom+')'
 $('#reset').hidden=zoom===1&&!dx&&!dy
}
function distance(){
 const [a,b]=fingers.values()
 return Math.hypot(a.x-b.x,a.y-b.y)
}
world.onpointerdown=e=>{
 if(!fingers.size)moved=false
 world.setPointerCapture(e.pointerId)
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
}
world.onpointermove=e=>{
 const prev=fingers.get(e.pointerId)
 if(!prev)return
 const x=e.clientX,y=e.clientY,old=fingers.size===2?distance():0
 if(!old&&Math.hypot(x-prev.x,y-prev.y)<4&&!moved)return
 moved=true;fingers.set(e.pointerId,{x,y})
 if(old)zoom=Math.max(1,Math.min(3,zoom*distance()/old))
 else{dx+=x-prev.x;dy+=y-prev.y}
 camera()
}
world.onpointercancel=world.onpointerup=e=>fingers.delete(e.pointerId)
$('#reset').onclick=()=>{zoom=1;dx=dy=0;camera()}
$('#zoom').onclick=()=>{zoom=Math.min(3,zoom+.5);camera()}
function catalog(storage){
 const visible=categories.filter(k=>!storage||unlocked(s,k))
 if(!visible.includes(category))category=0
 const filter='<select aria-label="Kategori" id="category">'+visible.map(k=>'<option value="'+k+'" '+(category===k?'selected':'')+'>'+typeNames[k]+(unlocked(s,k)?'':' · Lisensi')+'</option>').join('')+'</select>'
 const [label]=fixtures[category]
 const available=unlocked(s,category)
 const cards=products(category).filter(j=>!storage||licensed(s,j)).map(j=>{
  const [name,,normal]=goods[j],price=cost(s,j)
  const racks=s.items.flatMap((a,i)=>a.slots?.flatMap((b,k)=>b.i===j?[btn('Rak '+i+' · '+parts(a.kind)[k]+' ('+b.n+')','rack:'+i+':'+k)]:[])||[]).join('')
  const margin=s.prices[j]-price
  const details=storage?'<small>'+s.stock[j]+' di gudang</small>':'<small>Modal '+rp(price)+' · Normal '+rp(normal)+'</small><small>Jual '+rp(s.prices[j])+' · '+(margin<0?'Rugi ':'Laba ')+rp(Math.abs(margin))+'</small>'
  const controls=storage?(racks||'<small>Belum dipajang</small>'):licensed(s,j)?'<small>Gudang '+s.stock[j]+'</small>'+btn('×5','buy:'+j+':5')+btn('×10','buy:'+j+':10',true):btn('<i class="padlock"></i>'+typeNames[category]+' '+roman[tierOf(j)-1],'department:'+category)
  return '<article><div class="product">'+productIcon(j)+'<div>'+name+details+'</div></div><div class="orders">'+controls+'</div></article>'
 }).join('')
 return stockInfo()+btn(deliveryStatus(),'logistics')+filter+'<small class="hint">'+label+(available?'':' · Belum dibuka')+'</small>'+cards+
 (storage?btn('Buka pemasok','supply',true):s.cash<16000?btn('Minta bantuan stok','rescue'):'')
}
function rackMenu(a,i){
 const move=btn('Pindah / putar','move:'+i)
 if(!a.slots)return move
 const tabs=a.slots.map((b,k)=>btn(parts(a.kind)[k]+'<small>'+(b.i===null?'Kosong':b.n+'/'+limit(a,k))+'</small>','slot:'+k,k===slot)).join('')
 const b=a.slots[slot],j=b.i
 const options=[null,...products(a.kind).filter(id=>licensed(s,id)),...(a.legacySeafood?[44,45,46]:[])].map(k=>'<option value="'+(k??'')+'" '+(j===k?'selected':'')+'>'+(k===null?'Kosongkan':goods[k][0]+' · '+s.stock[k]+' stok')+'</option>').join('')
 const choose='<select id="choice" aria-label="Produk">'+options+'</select>'+btn('Terapkan','assign:'+i)
 const detail=j===null?'':row(goods[j][0],productIcon(j),'Gudang '+s.stock[j])+
 (b.n>=limit(a,slot)?'<small>Bagian ini penuh</small>':s.stock[j]?btn('Isi rak','fill:'+i,true):btn('Beli 5 · '+rp(cost(s,j)*5),'stock:'+j,true))+
 row('Harga jual','<input type="number" aria-label="Harga jual" value="'+s.prices[j]+'">'+btn('Simpan','price:'+j),'Normal '+rp(goods[j][2]))
 return '<div class="tabs">'+tabs+'</div>'+detail+'<div class="assign">'+choose+'</div><small>Barang yang diganti kembali ke gudang.</small>'+
 row('Lv. '+a.grade+' · '+total(a)+'/'+capacity(a),a.grade<3?btn('Naikkan · '+rp(upgradeCost(a)),'upgrade:'+i):'Maks.',a.grade<3?'Kapasitas baru '+capacity({...a,grade:a.grade+1}):'')+move
}
function construction(){
 return [...categories,3].map(k=>{
  const [label,price,cap,lv,power]=fixtures[k]
  return row(label,unlocked(s,k)?btn(rp(price),'new:'+k):btn('Lisensi','department:'+k),(cap?'Kapasitas '+cap:'Menarik lebih banyak pembeli')+(power?' · '+rp(power)+'/hari':'')+(unlocked(s,k)?'':' · '+rp(price)))
 }).join('')+(s.size<10?row('Perluas toko',btn(rp(expandCost(s)),'expand')):'')+btn('Ganti warna toko','theme')+btn('Pindah meja kasir','move:0')+
 s.items.slice(1).map((a,j)=>row(fixtures[a.kind][0]+' '+(j+1),btn('Atur','rack:'+(j+1)),a.slots?'Lv. '+a.grade+' · '+total(a)+'/'+capacity(a):'')).join('')
}
document.addEventListener('change',e=>{
 if(e.target.id==='category'){category=Number(e.target.value);open(view,index)}
})


function open(name,i){
 $('nav').hidden=name!=='home'
 $('#app').hidden=name==='home'
 view=name;index=i
 const a=s.items[i]
 switch(name){
 case 'logistics':sheet('Logistik',logistics());break
 case 'licenses':sheet('Lisensi',directory());break
 case 'department':sheet(typeNames[i],permitPage(i));break
 case 'home':sheet('','');break
 case 'bins':sheet('Rak kardus',binList());break
 case 'binMenu':sheet('Rak kardus '+(i+1),binMenu(i));break
 case 'storage':sheet('Gudang',btn('Kelola rak kardus','bins')+catalog(true));break
 case 'settings':sheet('Pengaturan',row('Notifikasi rak kosong',btn(localStorage.martAlerts==='off'?'Nonaktif':'Aktif','alerts'))+row('Animasi HP',btn(localStorage.martMotion==='off'?'Nonaktif':'Aktif','motion'))+btn('Cara bermain','help'));break
 case 'help':sheet('Cara bermain','Ketuk gudang di kiri toko untuk melihat stok. Pesanan tiba dalam 5 detik, lalu dibongkar selama 5 detik. Buka Logistik untuk memantau kurir dan meningkatkan kapasitas. Geser peta dengan satu jari, cubit untuk zoom. Ketuk 1× untuk kembali ke toko.<br><br>Ketuk lantai untuk berjalan. Ketuk rak untuk memilih barang dan mengisi stok dari pemasok. Harga tinggi bisa membuat pembeli pergi.<br><br>Ketuk Terima saat pembeli tiba di kasir. Setiap 3 menit bermain, biaya toko dan gaji dipotong. Rekrut kasir setelah 4 transaksi.<br><br>'+(token?'Progres tersimpan di akun WhatsApp.':'Latihan tersimpan di browser. Kirim .mart untuk bermain dengan akun WhatsApp.'));break
 case 'build':sheet('Bangun · '+s.size+' × '+s.size,construction());break
 case 'supply':sheet('Pemasok · '+rp(s.cash),catalog(false));break
 case 'rack':sheet(fixtures[a.kind][0],rackMenu(a,i));break
 case 'team':sheet('Staf toko',staff.map(([label,lv,wage,desc],j)=>row(label,lv>level(s)?'Lv. '+lv:btn(s.staff[j]?'Lepas':'Rekrut','hire:'+j,!s.staff[j]),desc+' · '+rp(wage)+'/hari')).join(''));break
 case 'report':sheet('Laporan toko',row('Total transaksi',s.sales)+[s.report,s.yesterday].map((d,j)=>d?'<h3>'+(j?'Kemarin':'Hari ini')+'</h3>'+row('Terjual',d.sold+' produk',d.lost+' batal membeli')+row('Omzet',rp(d.income))+row('Modal terjual',rp(d.capital))+row(j?'Biaya':'Perkiraan biaya',rp(j?d.expense:rent(s)))+row(j?'Laba':'Proyeksi laba','<b>'+rp(d.income-d.capital-(j?d.expense:rent(s)))+'</b>'):'').join(''));break
 }
}
async function update(action){
 if(busy){
  if(!action)return false
  await busy
  if(busy)return false
 }
 let finish
 busy=new Promise(resolve=>{finish=resolve})
 try{
  const count=s?.sales,size=s?.size,pending=s?incoming(s):0
  if(token){
   const res=await fetch('/mart/state',{method:'POST',headers:{authorization:token,'content-type':'application/json'},body:JSON.stringify({action,rev}),signal:AbortSignal.timeout(9000)})
   const data=await res.json()
   if(res.status===401)sessionStorage.removeItem('mart')
   if(data.state){s=data.state;rev=data.rev}
   if(data.error||!res.ok)throw Error(data.error||'Koneksi terputus')
  }else{
   if(!s)s=migrate(JSON.parse(localStorage.getItem(key))||fresh())
   else if(action)act(s,action)
   else tick(s)
   localStorage.setItem(key,JSON.stringify(s))
  }
  if(size&&size!==s.size)resize()
  if(pending>incoming(s)){
   if(dialog.open&&['storage','supply'].includes(view))open(view,index)
   toast('Barang tiba · '+(pending-incoming(s))+' unit')
  }
  else if(s.sales>count)toast('+'+rp(s.lastSale))
  return true
 }catch(e){
  if(!s)$('#loading').textContent=e.message
  else toast(e.message)
  return false
 }finally{finish();busy=false;if(s)hud()}
}
function place(i,kind){
 ghost={...(s.items[i]||rack(kind,0)),i,p:0}
 ghost.p=Array.from({length:160},(_,j)=>j).find(p=>valid(s,i,p))??0
 dialog.close();hud();toast('Ketuk lantai untuk memilih posisi')
}
document.addEventListener('click',async e=>{
 const id=e.target.closest('button')?.dataset.id
 if(!id||!s)return
 const [type,k,qty]=id.split(':'),i=Number(k)
 if(apps.some(([,id])=>id===type)||['rack','help','department','bins','binMenu'].includes(type))return navigate(type,i,Number(qty||0))
 if(type==='slot'){slot=i;open(view,index);return}
 if(type==='alerts'||type==='motion'){
  const pref=type==='alerts'?'martAlerts':'martMotion'
  localStorage[pref]=localStorage[pref]==='off'?'on':'off'
  dialog.classList.toggle('still',localStorage.martMotion==='off')
  hud();open('settings');return
 }
 if((type==='move'||type==='new')&&(s.worker||s.task?.type==='fill'))return toast('Tunggu pengisian rak selesai')
 if(type==='move'||type==='new')return place(type==='move'?i:-1,i)
 if(type==='cancel'){$('output').hidden=true;ghost=null;return hud()}
 if(type==='rotate'){ghost.turn=!ghost.turn;return}
 if(type==='place'&&!ghost.ok)return toast('Pilih petak kosong yang bisa dijangkau')
 const action={type,slot}
 if(Number.isInteger(i))action.i=i
 if(type==='place')Object.assign(action,{p:ghost.p,kind:ghost.kind,i:ghost.i,turn:ghost.turn})
 if(type==='bin'){action.kind=Number(qty);const old=s.bins[i];action.n=old?.kind===action.kind?old.grade+1:1}
 if(type==='buy'||type==='permit')action.n=Number(qty)
 if(type==='stock')Object.assign(action,{type:'buy',n:5})
 if(type==='price')action.n=Number($('input').value)
 if(type==='assign')action.n=$('#choice').value===''?null:Number($('#choice').value)
 if(!await update(action))return
 if(['place','fill','theme','expand'].includes(type)){if(type==='place')$('output').hidden=true;ghost=null;dialog.close();hud()}
 else if(dialog.open){open(view,index);toast(type==='permit'?'Lisensi aktif':type==='buy'||type==='stock'?'Dipesan · '+deliveryStatus():'Tersimpan')}
})
world.onclick=e=>{
 if(!coords||dialog.open||moved)return
 const box=world.getBoundingClientRect(),x=(e.clientX-box.left)*canvas.width/box.width,y=(e.clientY-box.top)*canvas.height/box.height
 if(!ghost&&Math.abs(x-coords.wx)<=56&&y>=coords.wy-80&&y<=coords.wy+30){
  let target=-1
  coords.bins.forEach(([u,v],i)=>{
   const height=s.bins[i]?9+7*s.bins[i].grade:6
   if(Math.abs(x-u)<=12&&y>=v-height&&y<=v+5)target=i
  })
  if(target>=0)return navigate('binMenu',target)
  if(y<=coords.wy+24-Math.abs(x-coords.wx)/2)return navigate('storage')
 }
 const u=(x-coords.ox)/28,v=(y-coords.oy)/14
 const p=Math.round(v+u)+16*Math.round(v-u)
 if(ghost){if(inside(s,p))ghost.p=p;return hud()}
 const hit=s.items.map((a,i)=>({a,i,xy:coords.pos(a.p)})).filter(({xy:[a,b]})=>Math.abs(x-a)<=13&&y>=b-26&&y<=b+5).sort((l,r)=>r.xy[1]-l.xy[1])[0]
 if(hit)return hit.i===0?update({type:'pay'}):navigate('rack',hit.i)
 if(inside(s,p))update({type:'walk',p})
}
$('#close').onclick=()=>dialog.close()
$('#help').onclick=()=>navigate('help')
$('#mobile').onclick=()=>navigate('home')
$('#back').onclick=back
$('#home').onclick=()=>navigate('home')
dialog.oncancel=e=>{e.preventDefault();back()}
dialog.onclick=e=>{
 const b=dialog.getBoundingClientRect()
 if(e.target===dialog&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))dialog.close()
}
// Hand-drawn 16 px sprites. Render as crisp SVG pixels at every device density.
const palette={k:'#593720',w:'#fff9db',h:'#fff8ac',y:'#ffcf32',o:'#f58a27',r:'#b75425',b:'#347bc5',l:'#86dcff',a:'#adbcd5',d:'#58617e',m:'#61efb0',g:'#18977b',s:'#ffc38a',p:'#ec8460'}
const sprites={
 logistics:['....kkkkk','...kyyyyyk','..koowwwook','..koyyyyyok','..koorrrook','..kkkkkkkkk','...........kk','..kkkkkkkkklwk','..kgmmggggkllwk','..kgmmggggkyyyyk','..kgggggggkyywhk','..kkkkkkkkkkkkkk','...kawk...kawk','....kk.....kk'],
 licenses:['..kkkkkkkkkkk','..kwwwwwwwwwk','..kwyyyyyyywk','..kwwwwwwwwwk','..kwddddddwwk','..kwwwwwwwwwk','..kwddddwwwwk','..kwwwwwrrrwk','..kwwwwryyyrk','..kwwwwryhyrk','..kwwwwryyyrk','..kkkkkkrrrkk','.......rpkpr','.......rr.rr'],
 phone:[
 '...kkkkkkkkkk','..kwwwwwwwwwwk','..kwaakkkkaawk','..kwkkkkkkkkwk',
 '..kwkllllllkwk','..kwklllwwlkwk','..kwkllllllkwk','..kwkgglllgkwk',
 '..kwkmmgggmkwk','..kwkmmmmmmkwk','..kwkyyyyyokwk','..kwkkkkkkkkwk',
 '..kwwwwkkwwwwk','..kwwwwwwwwwwk','..kssssssssssk','...kkkkkkkkkk'],
 storage:['','.......kk','.....kkyykk','...kkyooyyykk','.kkyoohhyooyykk','.koyyyoooyyyyrk','.koookyyooyyrrrk','.koooookkrrrrrrk','.koohhookrrwwrrk','.koohhookrrwwrrk','.koooookkrrrrrrk','..kkoookkrrrrkk','....kkokkrrkk','......kkkkk'],
 settings:['......kkkk','..kk..kaak..kk','.kaakkkaakkkaak','.kaawwwwwwwwaak','..kawaaaaaaawk','..kawaak kaawak'.replace(' ',''),'kkawaakwwkaawakk','kawaakwwwwkaawak','kadaakwwwwkaadak','kkadaakwwkaadakk','..kadaakkaadak','..kadaaaaaadak','.kaaddddddddaak','.kaakkkddkkkaak','..kk..kddk..kk','......kkkk'],
 team:[
 '......kkkkk','....kkmmmmmkk','...kmwwwwmmmgk','...kwwwwwwmmgk','..kkgggggggggkk',
 '..kkkkmmmmmmmmmk','..kksskkkkkkkkk','..kksssssssssk','..kskskssssk sk'.replace(' ',''),
 '...kpsksssskpk','....ksssssssk','.....kkpppkk','...kkwgwwwgwkk','..kskwgggggwksk','..kskgmmmwg gksk'.replace(' ',''),'...kkgggggggkk'],
 coins:[
 '............h','...........hyh','......rrrrr.h','.....rhwwhyr','.....ryyyyyr','.....rooooor',
 '.....ryyyhyr','...rrrrrooor','..rhhwyyr yyr'.replace(' ',''),'.rhyyyyyoroor','.ryyhhyyoryyr','.ryyhhyyoroor',
 '.royyyyooryyr','..roooorrrr','...rrrr'],
 build:[
 '.........kkkk','........kaawwk','...kkk.kawwakk','..kllbkawwak.dk','..klbbbkaddkkkdk',
 '.kllwwbokkk..kk','.klbbbroobbk','.klwbrowwwbk','klbbroobbbbk','klwroobwbwbk','klroobwwwwbk',
 'kroobbbwbbbk','koobbbbwwwbk','kkkllllllllk','...kkkkkkkk'],
 supply:[
 '','', '..kkkkkkkk','..kooyyyok','..kowyywokkkk','..koowwookyyyk','..kooooookylwwk',
 'wwkooooookylllk','..krrrrrrkyyyyyk','.wkkkkkkkkyyywhk','..kaakkkaaakkkak','..kdkadkddk adkdk'.replace(' ',''),'...kkwwkkkkwwkk','....kkk....kkk'],
 report:[
 '......kkkk','.....kawwak','...kkkaddakkkk','..koyk aaaaky yok'.replaceAll(' ',''),'..koywwwwwwwyok','..koywddwwwgyok',
 '..koywwwwwggyok','..koywwwggwgyok','..koywwgwwwwyok','..koywgwwwwbyok','..koywwwwmwbyok','..koywwowmwbyok',
 '..koywwowmwbyok','..koyyyyyyyyyok','..krrrrrrrrrrrk','...kkkkkkkkkkk'],
 register:[
 '......kkkkk...y','......kwwwk.y.y','......kddwk..y','.....kkwwwkk..yy','....kaaaaaaak',
 '....kdkmmmmkk','...kaakggggkk','...kwwwwwwaak','..kayywywywak','..kawyywywyak','.kawwwwwwwaaak',
 '.kdddddddddddk','.kdkkkkkkkkadk','.kdaaaaaaaaddk','..kkkkkkkkkkk']
}
function icon(name){
 const pixels=sprites[name].map((line,y)=>[...line].map((p,x)=>palette[p]?'<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+palette[p]+'"/>':'').join('')).join('')
 return '<svg aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges">'+pixels+'</svg>'
}
$('#avatar').innerHTML=icon('team')
$('#coins').innerHTML=icon('coins')
$('#mobile').innerHTML=icon('phone')
dialog.classList.toggle('still',localStorage.martMotion==='off')
$('#apps').innerHTML=apps.map(([label,id])=>btn(icon(id)+'<span>'+label+'</span>',id)).join('')
if(await update()){
 $('#loading').hidden=true;world.append(canvas);resize();frame(50);initPixi()
 window.addEventListener('resize',resize)
 setInterval(()=>{if(!document.hidden)update()},token?1000:500)
}

function wallpaper(){
 const art=document.createElement('canvas')
 art.width=96;art.height=144
 const ctx=art.getContext('2d')
 const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 const line=(y,color)=>rect(0,y,96,144-y,color)
 line(0,'#94dafa');line(45,'#abe7fc');line(72,'#cff4f9');line(89,'#ffefbe')
 for(const [x,y] of [[-6,16],[62,7],[34,50],[1,77],[75,65]]){
  rect(x,y,33,3,'#fffbe5');rect(x+5,y-3,18,4,'#fffbe5');rect(x+10,y-6,9,3,'#fffbe5')
 }
 for(let y=-9;y<=9;y++){
  const w=Math.round(Math.sqrt(86-y*y))
  rect(68-w,87+y,w*2,1,'#ffd068')
 }
 for(let x=0;x<96;x+=2){
  const y=92+Math.round(Math.sin(x*.09)*6+Math.cos(x*.22)*2)
  rect(x,y,2,22,'#82bfc0')
  rect(x,99+Math.round(Math.sin(x*.08-2)*5),2,18,'#4f9982')
 }
 line(106,'#80d4da')
 for(let i=0;i<35;i++)rect(i*29%96,107+i*7%15,3+i%6,1,'#d0f3df')
 for(let x=0;x<96;x+=2){
  const y=118+Math.round(Math.sin(x*.07-2)*5)
  rect(x,y,2,34,'#74b45c');rect(x,y,2,3,'#b8dd69')
 }
 for(const [x,y] of [[7,118],[33,121],[88,119],[79,126],[2,128]]){
  rect(x,y-13,2,13,'#814d35')
  for(let j=0;j<15;j++){const w=1+Math.floor(j/3);rect(x-w,y-19+j,2*w,1,'#357b62');rect(x-w,y-19+j,w,1,'#6eab60')}
 }
 rect(13,105,15,12,'#ffecbb');rect(16,110,4,7,'#956043');rect(22,110,4,4,'#6499b5')
 for(let i=0;i<8;i++)rect(17-i,99+i,7+i*2,1,i===7?'#9c4538':'#eb7150')
 for(let i=0;i<42;i++)rect((i*31)%96,126+i*13%18,2,1,['#ffda65','#fff3d8','#f39288'][i%3])
 $('nav').style.backgroundImage='url('+art.toDataURL()+')'
}
wallpaper()
