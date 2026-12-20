import {space,bannerAt,regular,summonPrice} from './game.js?v=cards41'
import {heroes,tiers} from './heroes.js?v=art42'
import {showFigure} from './figures.js?v=art42'

const $=id=>document.getElementById(id)
const getHero=name=>heroes.find(h=>h.name===name)
const fmt=n=>n.toLocaleString('id-ID')
const stars=Array.from({length:20},(_,i)=>'<i style="left:'+(i*47%99)+'%;animation-delay:-'+i*.37+'s"></i>').join('')
const modal=document.createElement('dialog')
modal.id='summonRoom'
document.body.append(modal)
let restore,limited,banner,account,submit,waiting,results,timeout,clock,offset=0
export const summoning=()=>modal.open
export function syncClock(date){
  if(Number.isFinite(Date.parse(date)))offset=Date.parse(date)-Date.now()
}
function feature(){
  const h=getHero(banner.name)
  $('starStage').style.setProperty('--glow',banner.color)
  $('starTitle').textContent=banner.title
  $('starHero').innerHTML='<b>UR</b> '+h.name+'<small>'+h.role+' · '+h.element+'</small>'
  const host=$('starFigure')
  showFigure(host,heroes.indexOf(h),h.name)
  host.style.backgroundImage='none'
}
function selectTab(value){
  limited=value
  banner=limited?bannerAt(Date.now()+offset):{name:'Neris',title:'Eternal Tide',color:'#7edcff'}
  modal.innerHTML='<section id="starStage"><div class="starBar"><button data-back aria-label="Kembali">‹ Summon</button><span id="starWallet"></span><button data-help aria-label="Peluang summon">?</button></div>'+
    '<div class="starTabs"><button data-banner="1" aria-pressed="'+limited+'">Limited</button><button data-banner="0" aria-pressed="'+!limited+'">Standard</button></div>'+
    '<h1 id="starTitle"></h1><div id="starClock"></div><div class="starField">'+stars+'<div class="figure" id="starFigure"></div></div>'+
    '<div class="starFoot"><div id="starHero"></div><div id="starOdds"></div><progress id="starMeter"></progress><div class="starActions"><button data-summon="1"></button><button data-summon="10"></button></div><div id="starMsg" role="status"></div></div></section>'
  feature()
  updatePool(account)
  countdown()
}
function countdown(){
  if(!limited){$('starClock').textContent='Permanen';return}
  const seconds=Math.ceil((banner.end-Date.now()-offset)/1000)
  if(seconds<=0){
    if(!waiting&&!results)selectTab(true)
    return
  }
  $('starClock').textContent='Rate Up · '+Math.floor(seconds/86400)+' hari '+[Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(x=>String(x).padStart(2,'0')).join(':')
}
export function openSummon(s,send,tab=true,onClose){
  restore=onClose
  account=s
  submit=send
  if(modal.open)return
  waiting=false
  results=null
  modal.setAttribute('aria-label','Summon')
  modal.showModal()
  selectTab(tab)
  clock=setInterval(countdown,1000)
}
export function updatePool(s){
  if(!modal.open)return
  account=s
  const pity=limited?s.limitedPity||0:s.pity
  const max=limited?70:50
  $('starWallet').textContent=fmt(limited?s.limitedScrolls||0:s.scrolls)+' Scroll · '+fmt(s.gems)+' Gems'
  $('starOdds').textContent=(limited&&s.guaranteed?banner.name:'UR')+' dijamin dalam '+(max-pity)+' tarikan'
  $('starMeter').max=max
  $('starMeter').value=pity
  modal.querySelectorAll('[data-summon]').forEach(btn=>{
    const count=+btn.dataset.summon
    const {gems,scrolls}=summonPrice(s,count,limited)
    const label=space(s)<count?'Slot kurang · '+space(s)+' tersisa':[scrolls&&scrolls+' Scroll',gems&&fmt(gems)+' Gems'].filter(Boolean).join(' + ')
    if(btn.dataset.cost!==label){
      btn.dataset.cost=label
      btn.innerHTML='Summon ×'+count+'<small>'+label+'</small>'
    }
    btn.dataset.price=gems
    btn.disabled=waiting||space(s)<count||s.gems<gems
  })
}
function overlay(html){
  $('starOverlay')?.remove()
  modal.insertAdjacentHTML('beforeend','<div id="starOverlay">'+html+'</div>')
  $('starStage').inert=true
}
function help(){
  const names=tier=>regular.filter(h=>h.tier===tier).map(h=>h.name).join(', ')
  overlay('<div class="starInfo"><h2>'+(limited?'Limited':'Standard')+'</h2>'+
    '<p>R · '+(limited?53:55)+'% — '+names('R')+'</p><p>SR · 25% — '+names('SR')+'</p><p>SSR · '+(limited?18:16)+'% — '+names('SSR')+'</p><p>UR · 4% — '+names('UR')+(limited?', '+banner.name:'')+'</p>'+
    (limited?'<p>Setiap UR punya peluang 50% menjadi '+banner.name+'. Jika meleset, UR berikutnya pasti hero unggulan. Pity dan jaminan ikut ke rotasi berikutnya setiap 14 hari.</p><p>Limited Scroll dari hadiah terakhir Event Pass dipakai lebih dulu.</p>':'<p>Peluang sama dalam setiap tier. Summon Scroll biasa dipakai lebih dulu.</p>')+
    '<p>Pity '+$('starMeter').value+' / '+$('starMeter').max+' · Reset setelah UR. Duplikat untuk Ascension.</p><button data-done>Tutup</button></div>')
}
function summary(){
  clearTimeout(timeout)
  overlay('<h2>Hasil Summon</h2><div class="starResults">'+results.map(({name,duplicate})=>{
    const {tier}=getHero(name)
    return '<div style="--rank:'+tiers[tier]+'"><img src="/rpg/hd/Detail/'+name+'/portrait-384.webp?v=art42" alt=""><b>'+name+'</b><small>'+tier+' · '+(duplicate?'Duplikat':'Baru')+'</small></div>'
  }).join('')+'</div><button data-done>Selesai</button>')
}
export function finishSummon(s,pulls,error){
  if(!modal.open)return
  waiting=false
  updatePool(s)
  if(!pulls){$('starMsg').textContent=error||'Periksa saldo dan banner aktif.';return}
  results=pulls
  const score=p=>limited&&p.name===banner.name?4:['R','SR','SSR','UR'].indexOf(getHero(p.name).tier)
  const best=pulls.reduce((a,b)=>score(b)>score(a)?b:a)
  const h=getHero(best.name)
  const color=score(best)===4?'#ffc8ff':tiers[h.tier]
  overlay('<div class="ritual" style="--glow:'+color+'"><div class="sigil"></div><div class="starGem"></div>'+stars+'</div><button data-skip>Lewati</button>')
  timeout=setTimeout(()=>{
    overlay('<small>'+(best.duplicate?'DUPLIKAT':'HERO BARU')+'</small><div id="prize" class="figure"></div><h2 style="color:'+color+'">'+h.tier+' · '+h.name+'</h2><button '+(pulls.length>1?'data-skip>Lihat semua':'data-done>Selesai')+'</button>')
    showFigure($('prize'),heroes.indexOf(h),h.name)
    $('prize').style.backgroundImage='none'
  },matchMedia('(prefers-reduced-motion: reduce)').matches?0:1300)
}
function done(){
  clearTimeout(timeout)
  $('starOverlay')?.remove()
  $('starStage').inert=false
  if(results)feature()
  results=null
  countdown()
}
modal.oncancel=e=>{
  if(waiting||$('starOverlay')){
    e.preventDefault()
    if(!waiting)done()
  }
}
modal.onclose=()=>{clearInterval(clock);clearTimeout(timeout);modal.replaceChildren();restore?.()}
modal.onclick=e=>{
  const btn=e.target.closest('button')
  if(!btn||waiting)return
  const d=btn.dataset
  if('back' in d)modal.close()
  if('help' in d)help()
  if('done' in d)done()
  if('skip' in d)summary()
  if('banner' in d)selectTab(d.banner==='1')
  if(d.summon){
    waiting=submit('summon',{count:+d.summon,gems:+d.price,banner:banner.id})
    $('starMsg').textContent=waiting?'Memanggil…':'Coba lagi sebentar.'
    updatePool(account)
  }
}
