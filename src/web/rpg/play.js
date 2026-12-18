import {fresh,step,stats,enemies,slots,rarity,price,cost} from './game.js'
const $=id=>document.getElementById(id)
const modal=document.querySelector('dialog')
const token=location.hash.slice(1)||sessionStorage.rpgKey
if(token){sessionStorage.rpgKey=token;history.replaceState(null,'','/rpg')}
let s,busy=false,paused=false,selected,timer,scene,hero,monster,shadow,toast
const colors=['#dedacc','#66caff','#cd92ff','#ffbf45']
const frames=[[30,60,373,350],[463,80,329,325],[901,13,320,399],[1318,95,456,315],
  [43,558,332,308],[422,523,437,290],[879,505,356,354],[1268,443,490,429]]
function notice(msg){
  clearTimeout(toast)
  $('notice').textContent=msg
  $('notice').hidden=false
  toast=setTimeout(()=>$('notice').hidden=true,3000)
}
function create(){
  scene=this
  frames.forEach(([x,y,w,h],i)=>this.textures.get('actors').add('p'+i,0,x,y,w,h))
  for(const x of [26,364]){
    const light=this.add.circle(x,70,25,0xff9824,.16).setBlendMode('ADD')
    this.tweens.add({targets:light,scale:1.4,alpha:.05,duration:320,yoyo:true,repeat:-1})
  }
  for(let i=0;i<32;i++){
    const dot=this.add.circle(Math.random()*390,120+Math.random()*240,1,i%2?0xffda71:0x81ffdf)
    this.tweens.add({targets:dot,y:'-=95',alpha:0,duration:1400+Math.random()*2800,repeat:-1})
  }
  this.add.ellipse(90,278,85,17,0x000000,.55)
  shadow=this.add.ellipse(291,278,79,16,0x000000,.55)
  hero=this.add.sprite(90,278,'actors','p0').setOrigin(.5,1).setScale(.32)
  monster=this.add.sprite(291,278,'actors','p4').setOrigin(.5,1)
  this.tweens.add({targets:hero,y:275,duration:650,yoyo:true,repeat:-1})
  act('load')
}
function popup(x,y,text,color){
  const label=scene.add.text(x,y,text,{font:'bold 23px Arial',color,stroke:'#0a0f18',strokeThickness:4}).setOrigin(.5)
  scene.tweens.add({targets:label,y:y-40,alpha:0,delay:250,duration:660,onComplete:()=>label.destroy()})
}
function animate(before,skill){
  const after=s
  const wait=(ms,fn)=>scene.time.delayedCall(ms,fn)
  hero.setFrame('p1')
  scene.tweens.add({targets:hero,x:161,duration:180})
  wait(180,()=>hero.setFrame('p2'))
  wait(320,()=>{
    hero.setFrame('p3').setX(200)
    if(skill)scene.cameras.main.flash(145,90,211,255)
    monster.setTintFill(0xffffff)
    scene.tweens.add({targets:monster,x:305,duration:80,yoyo:true})
    popup(283,148,'−'+(before.foe-after.foe),skill?'#71faff':'#ffe799')
  })
  wait(435,()=>{
    monster.clearTint()
    if(!after.foe && s===after)showMonster()
    scene.tweens.add({targets:hero,x:90,duration:170,onComplete:()=>hero.setFrame('p0')})
  })
  if(after.foe)wait(620,()=>{
    scene.tweens.add({targets:monster,x:180,duration:130,yoyo:true})
    wait(130,()=>{
      hero.setTint(0xff6251)
      popup(90,166,'−'+(before.hp-after.hp),'#ff8680')
      wait(120,()=>hero.clearTint())
    })
  })
}
function showMonster(){
  const i=s.floor
  const alive=!['loot','chest'].includes(s.phase)
  shadow.visible=monster.visible=alive
  monster.setFrame('p'+[4,5,6,6,7][i]).setScale([.25,.28,.3,.34,.34][i])
  if(i===3)monster.setTint(0xafa2ff)
  else monster.clearTint()
  $('enemy').hidden=!alive
  $('chest').hidden=s.phase!=='chest'
}
function render(delay=false){
  const p=stats(s),fight=s.phase==='fight'
  $('level').textContent='Kael · Lv. '+s.level
  $('xp').style.width=s.xp+'%'
  $('gold').textContent=s.gold
  $('run').textContent='PUTARAN '+s.run+'   •   TAHAP '+(s.floor+1)+'/5'
  $('path').innerHTML=enemies.map((_,i)=>'<i class="'+(i===s.floor?'now':i<s.floor?'done':'')+'"></i>').join('')
  $('health').textContent='HP '+s.hp+' / '+p.max
  $('hp').style.width=100*s.hp/p.max+'%'
  $('stats').textContent='ATK '+p.attack+'   /   DEF '+p.defense
  $('name').textContent=enemies[s.floor]
  const hp=s.phase==='ready'?p.enemy:s.foe
  $('life').textContent=hp+' / '+p.enemy
  $('foe').style.width=100*hp/p.enemy+'%'
  $('go').disabled=false
  $('go').textContent={ready:'Mulai pertarungan',fight:paused?'Lanjutkan':'Jeda  ·  Serangan otomatis',dead:'Kalah  ·  Coba lagi',chest:'Buka peti  ·  +'+25*(1+s.floor)+' emas',loot:s.floor===4?'Mulai putaran berikutnya':'Tahap berikutnya'}[s.phase]
  $('cd').textContent=s.cd?'Tunggu '+s.cd+' giliran':'Tebasan ×3'
  $('skill').disabled=!fight||paused||!!s.cd
  $('count').textContent='Ramuan ×'+s.potions
  $('heal').disabled=!fight||paused||!s.potions||s.hp===p.max
  if(!delay)showMonster()
}
function inventory(id){
  const a=s.bag.find(i=>i.id===id)||s.bag.at(-1)
  selected=a.id
  const equipped=s.gear.includes(a.id)
  const diff=a.power-(s.bag.find(i=>i.id===s.gear[a.type])?.power||0)
  const icon=i=>'<span class="icon i'+i.type+'"></span>'
  $('heading').textContent=(s.phase==='loot'?'Hasil peti':'Tas '+s.bag.length+'/32')+' · '+s.gold+' emas'
  $('content').style.setProperty('--tier',colors[a.rank])
  $('content').innerHTML='<div class="grid">'+s.bag.slice().reverse().map(i=>
    '<button data-id="'+i.id+'" class="'+(i===a?'chosen':'')+'" style="--tier:'+colors[i.rank]+'">'+icon(i)+(s.gear.includes(i.id)?'Dipakai':'+'+i.plus)+'</button>').join('')+
    '</div>'+icon(a)+'<h2 style="color:var(--tier)">'+slots[a.type]+' '+rarity[a.rank]+' +'+a.plus+'</h2><p>'+(a.type%2?'DEF':'ATK')+' +'+a.power+
    (equipped?' · Dipakai':' · Selisih '+(diff>0?'+':'')+diff)+'</p><div class="row">'+
    (equipped?'':'<button data-act="equip">Pakai</button><button data-act="sell">Jual +'+price(a)+'</button>')+
    '<button data-act="upgrade" '+(a.plus>=10||s.gold<cost(a)?'disabled':'')+'>'+(a.plus>=10?'Maksimal':'Tempa +2 · '+cost(a)+' emas')+'</button></div>'
  if(!modal.open)modal.showModal()
}
function schedule(){
  clearTimeout(timer)
  if(s.phase==='fight'&&!paused&&!modal.open&&!document.hidden)timer=setTimeout(()=>act('hit'),1380)
}
let pending
async function act(action,id){
  if(busy){
    if(['heal','skill','open','start'].includes(action))pending=action
    return
  }
  if(action==='open'&&s.bag.length>=32){notice('Tas penuh. Jual satu barang dulu.');return}
  busy=true
  clearTimeout(timer)
  const before=s
  try{
    if(token){
      const res=await fetch('/rpg/action',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action,id,version:s?.version}),signal:AbortSignal.timeout(10000)})
      if(!res.ok)throw Error(res.status===401?'Buka lagi lewat .rpg':'Koneksi terputus')
      s=await res.json()
    }else{
      const next=JSON.parse(localStorage.rpgGuest||'null')||fresh()
      if(action!=='load')step(next,action,id)
      localStorage.rpgGuest=JSON.stringify(next)
      s=next
    }
    const strike=['skill','hit'].includes(action)&&s.version===before.version+1&&s.foe<before.foe
    render(strike)
    if(strike){
      animate(before,action==='skill')
      await new Promise(resolve=>scene.time.delayedCall(910,resolve))
      showMonster()
    }
    if(action==='heal')popup(88,170,'+'+(s.hp-before.hp),'#8eff90')
    if(action==='open'||modal.open)inventory(action==='open'?s.serial:selected)
    schedule()
  }catch(e){
    pending=null
    paused=true
    if(s)render()
    else {$('go').disabled=false;$('go').textContent='Muat ulang'}
    notice(e.message)
  }finally{
    busy=false
    const queued=pending
    pending=null
    if(queued&&!paused&&!modal.open)act(queued)
  }
}
$('go').onclick=()=>{
  if(!s)return location.reload()
  if(s.phase==='fight'){paused=!paused;render();schedule();return}
  paused=false
  act({ready:'start',dead:'start',chest:'open',loot:'next'}[s.phase])
}
$('chest').onclick=()=>$('go').click()
$('bag').onclick=()=>{if(s){clearTimeout(timer);inventory(selected)}}
$('close').onclick=()=>modal.close()
modal.onclose=schedule
$('content').onclick=e=>{
  const d=e.target.closest('button')?.dataset
  if(d?.id)inventory(+d.id)
  if(d?.act)act(d.act,selected)
}
$('heal').onclick=()=>act('heal')
$('skill').onclick=()=>act('skill')
$('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()}catch{notice('Layar penuh tidak didukung WebView ini')}
}
document.onvisibilitychange=()=>{if(s)schedule()}
new Phaser.Game({type:Phaser.CANVAS,width:390,height:390,parent:'scene',transparent:true,pixelArt:true,
 scene:{preload(){this.load.image('actors','/rpg/actors.png')},create,
 update(t){if(monster)monster.y=s?.floor===1?242+8*Math.sin(t/230):278+2*Math.sin(t/230)}}})
