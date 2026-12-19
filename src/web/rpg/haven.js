import {lockedAt,havenRewards,passGoal,scrollPrices,boosts,cost,stones,chance,slots,owner,rarity} from './game.js?v=star1'

const places=[
  ['pass','Event Pass',50,5,43,26],
  ['pool','Summon',20,24,36,23],
  ['board','Peringkat',81,24,36,23],
  ['forge','Forge',23,52,43,24],
  ['merchant','Merchant',78,52,41,24]
]
const map='/rpg/hd/Detail/haven.webp'
const available=(pass,i)=>pass?.wins>=passGoal(i)&&!pass.claimed.includes(i)
// Two small travellers on the paths above and below the fountain.
function traveller(coat){
  return '<svg aria-hidden="true" class="traveller" viewBox="0 0 16 20" shape-rendering="crispEdges">'+
    '<ellipse cx="8" cy="18" rx="6" ry="1.5" fill="#25143888"/>'+
    '<path class="boots" fill="#291d39" d="M5 14h3v5H4v-2h1zM9 14h3v3H9z"/>'+
    '<path fill="#201836" d="M5 1h6v2h2v3h2v4h-3v2h1v4H3v-5h2V9H2V5h1V3h2z"/>'+
    '<path fill="'+coat+'" d="M5 3h6v2h2v2H6v3H3V5h2zM5 10h5v5H3v-2h2z"/>'+
    '<path fill="#ffcf8e" d="M8 7h6v3H8zM5 10h7v2H5zM5 4h4v1H5z"/>'+
    '<path fill="#342039" d="M11 7h1v2h-1zM7 12h2v3H7z"/></svg>'
}
export const gateFor={pool:'summon',pass:'claimPass',forge:'upgrade',merchant:'buyScroll'}
export function town(){
  const buttons=places.map(([id,label,x,y,w,h])=>
    '<button data-place="'+id+'" style="left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%"><span>'+label+'</span></button>').join('')
  const lights=[[21,30],[50,22],[50,49],[20,67],[84,67],[36,79],[63,79]].map(([x,y],i)=>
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
  return '<h3>'+p.wins+' kemenangan</h3><progress max="'+total+'" value="'+p.wins+'"></progress><p>Menang di Menara, termasuk saat mengulang Floor. Reset Senin pukul 00.00 WIB.</p>'+
    havenRewards.map(([,amount,label],i)=>{
      const got=p.claimed.includes(i),ready=available(p,i)
      return '<div class="hallRow '+(ready?'ready':'')+'"><em>'+passGoal(i)+'</em><b>'+amount+' '+label+(i===havenRewards.length-1?'<small>+1 Limited Scroll</small>':'')+'</b><button data-claim="'+i+'" '+(ready?'':'disabled')+'>'+(got?'Diambil':ready?'Klaim':passGoal(i)-p.wins+' lagi')+'</button></div>'
    }).join('')
}
function merchant(s,name){
  return '<h3>'+s.gems+' Gems</h3><p>Durasi 30 menit battle aktif. EXP Scroll menambah EXP hero dan XP akun.</p>'+scrollPrices.map((price,i)=>
    '<div class="hallRow"><em>+'+boosts[i%3]+'%</em><b>'+name(i)+'<small>Dimiliki '+s.boostItems[i]+'</small></b><button data-buy="'+i+'" '+(s.gems<price?'disabled':'')+'>'+price+' Gems</button></div>').join('')
}
function forge(s,color){
  return '<h3>'+s.gold.toLocaleString('id-ID')+' emas · '+s.stones+' batu</h3><p>Setelah 5 kegagalan, tempa berikutnya pasti berhasil.</p>'+
    (s.bag.map(item=>{
      const max=item.plus>=30
      return '<div class="hallRow"><b style="color:'+color(item.rank)+'">'+slots[item.type]+' +'+item.plus+'<small>'+rarity[item.rank]+' · '+(owner(s,item.id)||'Tas')+' · Power '+item.power+'</small>'+
      (max?'':'<small>'+cost(item).toLocaleString('id-ID')+' emas · '+stones(item)+' batu</small>')+'</b><button data-smith="'+item.id+'" '+(max||s.stones<stones(item)||s.gold<cost(item)?'disabled':'')+'>'+(max?'MAX':'Tempa '+chance(item)+'%')+'</button></div>'
    }).join('')||'<p>Tas kosong. Cari equipment di Menara.</p>')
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
