import {scene} from './art.js'
import {act,tick,fresh,goods,cost,staff,fixtures,valid,inside,level,stage,rent,expandCost} from './engine.js'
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
 canvas.width=Math.max(200,s.size*30+20,Math.round(world.clientWidth*300/world.clientHeight))
 canvas.height=Math.round(canvas.width*world.clientHeight/world.clientWidth)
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
 const c=s.people.find(a=>a.ready),empty=s.items.findIndex(a=>a.kind<3&&!a.n)
 let content=''
 if(ghost){
  ghost.ok=valid(s,ghost.i,ghost.p)
  content=btn('Batal','cancel')+btn('Putar','rotate')+btn(ghost.ok?'Pasang':'Pilih petak','place',true)
 }else if(s.task)content=s.task.type==='fill'?'Mengisi rak…':'Berjalan…'
 else if(c&&!s.staff[0])content=icon('register')+'<span>Kasir<b>'+rp(c.pay)+'</b></span>'+btn('Terima','pay',true)
 else if(empty!==-1)content=goods[s.items[empty].i][0]+' habis'+btn('Cek rak','rack:'+empty,true)
 else if(!s.sales)content='Ketuk rak untuk mengatur barang'
 if(previous!==content){$('#action').innerHTML=content;previous=content}
}
function sheet(title,html){
 $('output').hidden=true
 $('dialog p').textContent=''
 $('.title strong').innerHTML=(['build','supply','team','report'].includes(view)?icon(view):'')+title
 $('section').innerHTML=html
 if(!dialog.open){dialog.showModal();dialog.scrollTop=0}
}
function open(name,i){
 view=name;index=i
 const a=s.items[i]
 switch(name){
 case 'help':sheet('Cara bermain','Ketuk lantai untuk berjalan. Ketuk rak untuk memilih barang dan mengisi stok dari pemasok. Harga tinggi bisa membuat pembeli pergi.<br><br>Ketuk Terima saat pembeli tiba di kasir. Setiap 3 menit bermain, biaya toko dan gaji dipotong. Rekrut kasir setelah 4 transaksi.<br><br>'+(token?'Progres tersimpan di akun WhatsApp.':'Latihan tersimpan di browser. Kirim .mart untuk bermain dengan akun WhatsApp.'));break
 case 'build':sheet('Bangun · '+s.size+' × '+s.size,fixtures.map(([label,price,cap],j)=>row(label,btn(rp(price),'new:'+j),cap?'Kapasitas '+cap:'Menarik lebih banyak pembeli')).join('')+
 (s.size<10?row('Perluas toko',btn(rp(expandCost(s)),'expand')):'')+btn('Ganti warna toko','theme')+btn('Pindah meja kasir','move:0')+s.items.slice(1).map((a,j)=>row(fixtures[a.kind][0]+' '+(j+1),btn('Atur','rack:'+(j+1)),a.kind<3?goods[a.i][0]+' · '+a.n:'')).join(''));break
 case 'supply':sheet('Pemasok · '+rp(s.cash),goods.map(([label],j)=>row(label,btn('×5','buy:'+j+':5')+btn('×10','buy:'+j+':10',true),rp(cost(s,j))+' / unit · Gudang '+s.stock[j])).join('')+(s.cash<12000?btn('Minta bantuan stok','rescue'):''));break
 case 'rack':{
  let html=btn('Pindah / putar','move:'+i)
  if(a.kind<3){
   const j=a.i
   html=row(goods[j][0],'<b>'+a.n+' / '+fixtures[a.kind][2]+'</b>','Gudang '+s.stock[j])+
    (s.stock[j]?btn('Isi rak','fill:'+i,true):btn('Beli 5 · '+rp(cost(s,j)*5),'stock:'+j,true))+
    row('Harga jual','<input type="number" value="'+s.prices[j]+'">'+btn('Simpan','price:'+j),'Normal '+rp(goods[j][2]))+
    '<select>'+goods.map(([label],k)=>'<option value="'+k+'" '+(j===k?'selected':'')+'>'+label+'</option>').join('')+'</select>'+btn('Ganti produk','assign:'+i)+html
  }
  sheet(fixtures[a.kind][0],html);break
 }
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
  const count=s?.sales,size=s?.size
  if(token){
   const res=await fetch('/mart/state',{method:'POST',headers:{authorization:token,'content-type':'application/json'},body:JSON.stringify({action,rev}),signal:AbortSignal.timeout(9000)})
   const data=await res.json()
   if(res.status===401)sessionStorage.removeItem('mart')
   if(data.state){s=data.state;rev=data.rev}
   if(data.error||!res.ok)throw Error(data.error||'Koneksi terputus')
  }else{
   if(!s)s=JSON.parse(localStorage.getItem(key))||fresh()
   else if(action)act(s,action)
   else tick(s)
   localStorage.setItem(key,JSON.stringify(s))
  }
  if(size&&size!==s.size)resize()
  if(s.sales>count)toast('+'+rp(s.lastSale))
  return true
 }catch(e){
  if(!s)$('#loading').textContent=e.message
  else toast(e.message)
  return false
 }finally{finish();busy=false;if(s)hud()}
}
function place(i,kind){
 ghost={...(s.items[i]||{kind,n:0}),i,p:0}
 ghost.p=Array.from({length:160},(_,j)=>j).find(p=>valid(s,i,p))??0
 dialog.close();hud();toast('Ketuk lantai untuk memilih posisi')
}
document.addEventListener('click',async e=>{
 const id=e.target.closest('button')?.dataset.id
 if(!id||!s)return
 const [type,k,qty]=id.split(':'),i=Number(k)
 if(['team','report','build','supply','rack'].includes(type))return open(type,i)
 if(type==='move'||type==='new')return place(type==='move'?i:-1,i)
 if(type==='cancel'){$('output').hidden=true;ghost=null;return hud()}
 if(type==='rotate'){ghost.turn=!ghost.turn;return}
 if(type==='place'&&!ghost.ok)return toast('Pilih petak kosong yang bisa dijangkau')
 const action={type}
 if(Number.isInteger(i))action.i=i
 if(type==='place')Object.assign(action,{p:ghost.p,kind:ghost.kind,i:ghost.i,turn:ghost.turn})
 if(type==='buy')action.n=Number(qty)
 if(type==='stock')Object.assign(action,{type:'buy',n:5})
 if(type==='price')action.n=Number($('input').value)
 if(type==='assign')action.n=Number($('select').value)
 if(!await update(action))return
 if(['place','fill','theme','expand'].includes(type)){if(type==='place')$('output').hidden=true;ghost=null;dialog.close();hud()}
 else if(dialog.open){open(view,index);toast(type==='buy'||type==='stock'?'Stok masuk gudang':'Tersimpan')}
})
world.onclick=e=>{
 if(!coords||dialog.open)return
 const box=world.getBoundingClientRect(),x=(e.clientX-box.left)*canvas.width/box.width,y=(e.clientY-box.top)*canvas.height/box.height
 const u=(x-coords.ox)/28,v=(y-coords.oy)/14
 const p=Math.round(v+u)+16*Math.round(v-u)
 if(ghost){if(inside(s,p))ghost.p=p;return hud()}
 const hit=s.items.map((a,i)=>({a,i,xy:coords.pos(a.p)})).filter(({xy:[a,b]})=>Math.abs(x-a)<=13&&y>=b-26&&y<=b+5).sort((l,r)=>r.xy[1]-l.xy[1])[0]
 if(hit)return hit.i===0?update({type:'pay'}):open('rack',hit.i)
 if(inside(s,p))update({type:'walk',p})
}
$('#close').onclick=()=>dialog.close()
$('#help').onclick=()=>open('help')
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
// Hand-drawn 16 px sprites. Render as crisp SVG pixels at every device density.
const palette={k:'#593720',w:'#fff9db',h:'#fff8ac',y:'#ffcf32',o:'#f58a27',r:'#b75425',b:'#347bc5',l:'#86dcff',a:'#adbcd5',d:'#58617e',m:'#61efb0',g:'#18977b',s:'#ffc38a',p:'#ec8460'}
const sprites={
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
$('nav').innerHTML=[
 ['Bangun','build'],['Pemasok','supply'],['Staf','team'],['Laporan','report']
].map(([label,id])=>btn(icon(id)+'<span>'+label+'</span>',id)).join('')
if(await update()){
 $('#loading').hidden=true;world.append(canvas);resize();frame(50);initPixi()
 window.addEventListener('resize',resize)
 setInterval(()=>{if(!document.hidden)update()},token?1000:500)
}
