import {maxPlus,mainStats,labels} from './gear.js?v=stats44'
import {equipment,gearIcon,lockedAt,havenRewards,passGoal,scrollPrices,boosts,cost,stones,chance,slots,owner,rarity} from './game.js?v=bag45'

const fmt=n=>n.toLocaleString('id-ID')
const places=[
  ['pass','Event Pass',50,5,43,26],
  ['pool','Summon',20,24,36,23],
  ['board','Peringkat',81,24,36,23],
  ['forge','Forge',23,52,43,24],
  ['merchant','Merchant',78,52,41,24]
]
const map='/rpg/hd/Detail/haven-forest.webp'
const available=(pass,i)=>pass?.wins>=passGoal(i)&&!pass.claimed.includes(i)
// Two small travellers on the paths above and below the fountain.
function traveller(coat){
  return '<svg aria-hidden="true" class="traveller" viewBox="0 0 16 20">'+
    '<ellipse cx="8" cy="18" rx="6" ry="1.5" fill="#25143888"/>'+
    '<path class="boots" stroke="#382133" stroke-width="3" stroke-linecap="round" d="M6 15 5 18M10 15l1 1"/>'+
    '<path fill="'+coat+'" stroke="#442638" d="M5 10Q2 4 7 2Q13 0 15 8L12 10Q10 13 13 16Q6 18 2 15Q5 13 5 10Z"/>'+
    '<ellipse cx="10.5" cy="8" rx="4.5" ry="3.5" fill="#ffd29e" stroke="#5b342d"/>'+
    '<path fill="#503040" d="M5 8Q7 1 14 5L15 7L12 6L12 7L9 6L7 9Z"/>'+
    '<circle cx="12" cy="8.5" r=".8" fill="#352038"/><path stroke="#ffe18d" stroke-width="1.5" d="M5 11Q9 13 12 11"/></svg>'
}
export const gateFor={pool:'summon',pass:'claimPass',forge:'upgrade',merchant:'buyScroll'}
export function town(){
  const buttons=places.map(([id,label,x,y,w,h])=>
    '<button data-place="'+id+'" style="left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%"><span>'+label+'</span></button>').join('')
  const lights=[[22.6,30.4],[50,24],[50,46],[20.5,66.5],[84,61],[36.5,77],[63,77],[15,10],[89,10],[42,33],[58,33]].map(([x,y],i)=>
    '<i style="left:'+x+'%;top:'+y+'%;animation-delay:-'+i*.41+'s"></i>').join('')
  return '<div class="havenMap"><img src="'+map+'" alt="Kota Haven" fetchpriority="high">'+lights+traveller('#e74e46')+traveller('#399aa8')+buttons+'<h1>Haven</h1></div>'
}
export function building(place){
  const [,label,x,y,,h]=places.find(v=>v[0]===place)
  return '<div class="hall"><div class="hallArt" style="background-image:linear-gradient(transparent,#0e1625),url('+map+');background-position:center,'+x+'% '+(y+h*.48)+'%"><button data-place="home">‹ Haven</button><h1>'+label+'</h1></div><div id="hallBody" aria-live="polite"></div><div id="hallNote" role="status"></div></div>'
}
function passPage(s){
  const p=s.pass
  if(!p)return '<p>Menunggu giliran pertama…</p>'
  const total=passGoal(havenRewards.length-1)
  return '<h3>'+fmt(p.wins)+' kemenangan</h3><progress max="'+total+'" value="'+p.wins+'"></progress><p>Menang di Menara, termasuk saat mengulang Floor. Reset Senin pukul 00.00 WIB.</p>'+
    havenRewards.map(([,amount,label],i)=>{
      const got=p.claimed.includes(i),ready=available(p,i)
      return '<div class="hallRow '+(ready?'ready':'')+'"><em>'+passGoal(i)+'</em><b>'+fmt(amount)+' '+label+(i===havenRewards.length-1?'<small>+1 Limited Scroll</small>':'')+'</b><button data-claim="'+i+'" '+(ready?'':'disabled')+'>'+(got?'Diambil':ready?'Klaim':passGoal(i)-p.wins+' lagi')+'</button></div>'
    }).join('')
}
function merchant(s,name){
  return '<h3>'+fmt(s.gems)+' Gems</h3><p>Scroll aktif selama 30 menit pertempuran. EXP Scroll menambah EXP hero dan XP akun.</p>'+scrollPrices.map((price,i)=>
    '<div class="hallRow"><em>+'+boosts[i%3]+'%</em><b>'+name(i)+'<small>Dimiliki '+s.boostItems[i]+'</small></b><button data-buy="'+i+'" '+(s.gems<price?'disabled':'')+'>'+price+' Gems</button></div>').join('')
}
function forge(s,color){
  return '<h3>'+s.gold.toLocaleString('id-ID')+' emas · '+fmt(s.stones)+' batu</h3><p>Setelah 5 kegagalan, tempa berikutnya pasti berhasil.</p>'+
    (s.bag.map(item=>{
      const max=item.plus>=maxPlus(item)
      return '<div class="hallRow">'+gearIcon(item)+'<b style="color:'+color(item.rank)+'">'+equipment(item).name+' +'+item.plus+'<small>'+rarity[item.rank]+' · '+(owner(s,item.id)||'Inventaris')+' · Lv. '+fmt(item.floor)+'</small><small>'+Object.entries(mainStats(item)).map(([k,v])=>labels[k]+' +'+v+(k.startsWith('flat')?'':'%')).join(' · ')+'</small>'+
      (max?'':'<small>'+cost(item).toLocaleString('id-ID')+' emas · '+stones(item)+' batu</small>')+'</b><button data-smith="'+item.id+'" '+(max||s.stones<stones(item)||s.gold<cost(item)?'disabled':'')+'>'+(max?'MAX':'Tempa '+chance(item)+'%')+'</button></div>'
    }).join('')||'<p>Belum ada gear. Kalahkan musuh di Menara untuk mendapatkannya.</p>')
}
export function refreshHaven(page,s,name,color){
  const marker=page.querySelector('[data-place="pass"]')
  if(marker){
    marker.classList.toggle('claimable',!lockedAt(s,'claimPass')&&havenRewards.some((_,i)=>available(s.pass,i)))
    for(const [place,action] of Object.entries(gateFor)){
      const button=page.querySelector('[data-place="'+place+'"]')
      const required=lockedAt(s,action)
      if(required)button.dataset.lock='Lv. '+required
      else delete button.dataset.lock
    }
  }
  const body=page.querySelector('#hallBody')
  if(!body)return
  const key=page.dataset.haven
  if(key==='pass')body.innerHTML=passPage(s)
  if(key==='merchant')body.innerHTML=merchant(s,name)
  if(key==='forge')body.innerHTML=forge(s,color)
}
