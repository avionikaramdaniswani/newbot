import {bagCost,bagSize,equipment,gearIcon,slots,rarity,stats,price,cost,chance,stones,lockedAt} from './game.js?v=bag45'
import {maxPlus,mainStats,sets,slugOf,bonuses,labels,subValue} from './gear.js?v=stats44'
import {cardName} from './skills.js?v=stats44'
import {catalog} from './gearCatalog.js?v=gear43'

const fmt=n=>n.toLocaleString('id-ID')
const button=(key,label,disabled=false,cls='')=>'<button class="'+cls+'" data-inv="'+key+'" '+(disabled?'disabled':'')+'>'+label+'</button>'
const select=(key,label,options,value)=>'<label>'+label+'<select data-opt="'+key+'">'+options.map(([id,title])=>'<option value="'+id+'" '+(String(value)===String(id)?'selected':'')+'>'+title+'</option>').join('')+'</select></label>'
const ranks=rarity.map((title,i)=>[i,title])
const clean=()=>({slot:-1,rank:'',set:'',status:'',sort:'rank'})
const lockIcon=locked=>'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0'+(locked?'v3':'')+'M12 14v3"/></svg>'
const rows=stats=>Object.entries(stats).map(([key,v])=>'<div class="statLine">'+labels[key]+'<b>+'+fmt(v)+(key.startsWith('flat')?'':'%')+'</b></div>').join('')
const owners=s=>new Map(Object.entries(s.heroes).flatMap(([key,h])=>h.gear.filter(Boolean).map(id=>[id,key])))
export function listGear(items,worn,f){
  return items.filter(i=>(f.slot<0||i.type===f.slot)&&(f.rank===''||i.rank===+f.rank)&&(!f.set||slugOf(i)===f.set)&&
    (!f.status||(f.status==='locked'?i.locked:f.status==='worn'?worn.has(i.id):!worn.has(i.id))))
    .sort((a,b)=>b[f.sort]-a[f.sort]||b.rank-a.rank||b.floor-a.floor||b.plus-a.plus||b.id-a.id)
}
export function inventoryUI({root,state,send,portrait,rankColor,gearPaths,supplies,backHero,pool}){
  let f,tab,stock,origin,target,itemId,mode,bulk,checked,position,detailPosition,feedback,waiting
  const scroller=()=>root.querySelector('.invScroll')
  const back=button('back','‹ Kembali')
  const controls=html=>'<div class="invActions">'+html+'</div>'
  const grid=(items,worn)=>items.map(i=>{
    const who=worn.get(i.id),disabled=bulk&&(who||i.locked)
    return '<button class="gearTile '+(i.rank===5?'prismatic':'')+'" data-inv="item:'+i.id+'" style="--ink:'+rankColor(i.rank)+'" aria-label="'+equipment(i).name+' '+rarity[i.rank]+' +'+i.plus+'" aria-pressed="'+checked.has(i.id)+'" '+(disabled?'disabled':'')+'>'+
      gearIcon(i)+'<b>+'+i.plus+'</b><small>Lv. '+fmt(i.floor)+'</small>'+
      (who?'<img class="miniFace" src="'+portrait(cardName(who))+'" alt="'+who+'">':'')+(i.locked?lockIcon(true):'')+'</button>'
  }).join('')
  function list(s,worn){
    const fee=bagCost(s)
    const top='<div class="invTop">'+(origin?button('hero','‹ '+origin):'<h1>Inventaris</h1>')+
      (tab?'':button('expand',s.bag.length+' / '+bagSize(s)+(fee?' ＋':''),!fee))+'</div>'
    const tabs='<div class="bagTabs">'+['Gear','Konsumsi','Material'].map((n,i)=>'<button data-inv="tab:'+i+'" aria-pressed="'+(i===tab)+'">'+n+'</button>').join('')+'</div>'
    if(tab&&mode!=='expand')return top+tabs+'<div class="invScroll supplies">'+supplies(tab,stock)+'</div>'
    const tools='<div class="invSlots">'+[-1,0,1,2,3,4,5].map(i=>'<button aria-pressed="'+(i===f.slot)+'" aria-label="'+(slots[i]||'Semua')+'" data-inv="slot:'+i+'">'+(i<0?'Semua':'<svg viewBox="0 0 24 24"><path d="'+gearPaths[i]+'"/></svg>')+'</button>').join('')+'</div>'
    let box=''
    if(mode==='expand')box='<p>Tambah 20 slot · '+fmt(s.gems)+' Gems tersedia</p>'+controls(button('cancel','Batal')+button('buy',fmt(fee)+' Gems',s.gems<fee,'accent'))
    if(mode==='auto')box=select('auto','Jual otomatis saat drop',[[-1,'Hanya saat penuh'],...ranks.map(([id,n])=>[id,'≤ '+n])],s.sellRank??-1)+'<small>Saat penuh, semua gear baru otomatis dijual.</small>'+controls(button('cancel','Batal')+button('save','Simpan',false,'accent'))
    if(mode==='filter')box='<div class="invFields">'+select('sort','Urutkan',[['rank','Tier tertinggi'],['power','Daya tertinggi'],['floor','Level tertinggi'],['plus','Tempa tertinggi'],['id','Terbaru']],f.sort)+select('rank','Tier',[['','Semua'],...ranks],f.rank)+select('set','Set',[['','Semua'],...sets.map(k=>[k,catalog[k].set])],f.set)+select('status','Status',[['','Semua'],['worn','Dipakai'],['free','Tidak dipakai'],['locked','Terkunci']],f.status)+'</div>'+controls(button('reset','Atur ulang')+button('apply','Terapkan',false,'accent'))
    const items=listGear(s.bag,worn,f)
    const selection=bulk?controls(button('multi','Batal')+button('sell','Jual',!checked.size)+button('recycle','Daur ulang',!checked.size,'accent')):
      controls(button('auto','Jual otomatis')+button('multi','Pilih banyak',false,'accent'))
    return top+tabs+tools+'<div class="invTools"><span>'+(bulk?checked.size+' dipilih':items.length+' item')+'</span>'+button('filter',mode==='filter'?'Tutup ↑':'Filter'+(f.rank||f.set||f.status||f.sort!=='rank'?' •':'')+' ⌄')+'</div>'+
      (box?'<div class="invBox invMenu">'+box+'</div>':'')+'<div class="invScroll"><div class="gearGrid">'+grid(items,worn)+'</div>'+
      (items.length?'':'<p class="invEmpty">Tidak ada gear yang cocok.</p>')+'</div>'+selection
  }
  function detail(s,i,who){
    const info=equipment(i),fee=cost(i),need=stones(i),limit=maxPlus(i),gate=lockedAt(s,'upgrade')
    const blocked=!!gate||s.gold<fee||s.stones<need
    const chosen=who||target
    const holder=s.heroes[chosen]
    const equipped=holder?.gear.map(id=>s.bag.find(x=>x.id===id)).filter(Boolean)||[]
    const count=equipped.filter(x=>slugOf(x)===slugOf(i)).length
    const sub=i.subs.map((x,j)=>'<div class="subRow">'+rows({[x.key]:subValue(x)})+(mode==='roll'?button('rollStat:'+j,'Acak',blocked):'')+'</div>').join('')
    const title='<div class="invTop">'+back+'<strong>Detail gear</strong>'+button('lock',lockIcon(i.locked)+(i.locked?' Buka':' Kunci'))+'</div>'
    let action='',panel=''
    const budget='<small>'+fmt(fee)+' emas + '+need+' batu · Saldo '+fmt(s.gold)+' / '+s.stones+' batu</small>'
    if(mode==='forge'){
      const next={...i,plus:i.plus+1,power:i.base+Math.ceil(i.base*.085*(i.plus+1))}
      panel='<h3>Tempa +'+i.plus+' → +'+next.plus+' · '+chance(i)+'%</h3>'+rows(mainStats(next))+(next.plus%5===0&&i.subs.length?'<small>Satu substat acak ikut meningkat.</small>':'')+budget+'<small>Gagal '+(i.fails||0)+'/5 · Setelah 5 gagal, tempa dijamin berhasil.</small>'
      action=button('forgeNow','Tempa',blocked,'accent')
    }else if(mode==='roll'){
      panel='<h3>Acak satu substat</h3>'+budget+sub
    }else if(mode==='more'){
      action=button('sell','Jual',i.locked||!!who)+button('recycle','Daur ulang',i.locked||!!who)
    }else if(mode==='pick'){
      panel='<h3>Pilih karakter</h3><div class="wearGrid">'+Object.keys(s.heroes).map(key=>button('wear:'+key,'<img loading="lazy" src="'+portrait(cardName(key))+'" alt="">'+key+'<small>Lv. '+s.heroes[key].level+'</small>')).join('')+'</div>'
    }
    if(!who&&holder){
      const gear=[...holder.gear];gear[i.type]=i.id
      const delta=stats({...s,heroes:{...s.heroes,[chosen]:{...holder,gear}}},chosen).cp-stats(s,chosen).cp
      panel+='<p>'+chosen+' · '+(delta>=0?'+':'')+fmt(delta)+' CP jika dipasang</p>'+(!origin&&!mode?button('pick','Ganti karakter'):'')
    }
    const actions=mode?button('cancel','Kembali')+action:
      button('forge',gate?'Lv. '+gate:i.plus===limit?'MAX':'Tempa',!!gate||i.plus===limit)+button('roll','Acak stat',!!gate||!i.subs.length)+
      button('equip',who?'Lepas':'Pakai',false,'accent')+button('more','Lainnya',!!who||!!i.locked)
    return title+'<div class="invScroll gearPage" style="--ink:'+rankColor(i.rank)+'"><div class="relic">'+gearIcon(i)+'<h2>'+info.name+'</h2><b>'+rarity[i.rank]+' · '+slots[i.type]+'</b><p>Lv. '+(i.estimated?'≈ ':'')+fmt(i.floor)+'　 +'+i.plus+'/'+limit+'</p>'+
      (who?'<span><img src="'+portrait(cardName(who))+'" alt="">Dipakai '+who+'</span>':'')+'</div>'+
      (panel?'<div class="invBox">'+panel+'</div>':'')+'<section><h3>Stat utama</h3>'+rows(mainStats(i))+'</section>'+
      (sub&&mode!=='roll'?'<section><h3>Substat</h3>'+sub+'</section>':'')+
      '<section><h3>'+info.set+' · '+(holder?count+'/6':'Bonus set')+'</h3>'+bonuses[slugOf(i)].map((line,j)=>'<div class="setStep '+(count>=2*j+2?'active':'')+'"><strong>'+(2*j+2)+'</strong><div>'+rows(line)+'</div></div>').join('')+'</section></div>'+controls(actions)
  }
  function render(){
    const s=state(),i=s.bag.find(x=>x.id===itemId),w=owners(s)
    if(!i&&itemId){itemId=0;mode=''}
    root.innerHTML='<div class="inventory">'+(i?detail(s,i,w.get(i.id)):list(s,w))+
      (feedback?'<div class="invNote" role="status">'+feedback+'</div>':'')+'</div>'
    scroller().scrollTop=i?detailPosition:position
  }
  function open(hero=null,slot=-1,id=0){
    f={...clean(),slot}
    target=origin=hero
    itemId=id
    bulk=waiting=false
    checked=new Set()
    position=detailPosition=tab=stock=0
    feedback=mode=''
    render()
  }
  function remember(){
    if(itemId)detailPosition=scroller().scrollTop
    else position=scroller().scrollTop
  }
  function refresh(action,event){
    if(action==='turn'&&(!event?.item||mode||itemId||tab))return
    remember()
    if(waiting===action){
      waiting=false
      feedback=!event?'Belum berhasil. Coba lagi.':action==='upgrade'?(event.forged?'Tempa berhasil':'Tempa gagal · Level tetap'):
        action==='useScroll'?'Scroll aktif':'Tersimpan'
      if(event){
        mode=''
        if(action==='bulkGear'){checked.clear();bulk=false}
      }
    }
    render()
  }
  function submit(action,id){
    if(send(action,id))waiting=action
    else {feedback='Tunggu sebentar, lalu coba lagi.';render()}
  }
  function click(e){
    const d=e.target.closest('button')?.dataset
    if(!d||waiting)return
    remember()
    feedback=''
    const [key,v]=(d.inv||'').split(':')
    const s=state(),i=s.bag.find(x=>x.id===itemId),who=owners(s).get(itemId)
    if(d.pool!==undefined)return pool(stock===7)
    if(d.use!==undefined)return submit('useScroll',+d.use)
    if(d.stock!==undefined)stock=+d.stock
    if(key==='hero')return backHero(origin)
    if(key==='back'&&!mode)itemId=0
    if(['back','cancel'].includes(key))mode=''
    if(['expand','filter','auto','forge','pick','more','roll'].includes(key)){
      mode=mode===key?'':key
      detailPosition=0
    }
    if(key==='tab'||key==='slot'||key==='reset'||key==='apply'){
      if(key==='tab'){tab=+v;stock=0;bulk=false}
      if(key==='slot')f.slot=+v
      if(key==='reset')f=clean()
      if(key==='apply')for(const el of root.querySelectorAll('[data-opt]'))f[el.dataset.opt]=el.value
      position=0;checked.clear();mode=''
    }
    if(key==='save')return submit('filter',+root.querySelector('[data-opt=auto]').value)
    if(key==='buy')return submit('expandGear',bagCost(s))
    if(key==='multi'){bulk=!bulk;checked.clear();mode=''}
    if(key==='item'){
      mode=''
      if(bulk)checked.has(+v)?checked.delete(+v):checked.add(+v)
      else {itemId=+v;detailPosition=0}
    }
    if(key==='lock')return submit('lockGear',{item:i.id,locked:!i.locked})
    if(key==='forgeNow')return submit('upgrade',i.id)
    if(key==='rollStat'&&confirm('Ganti '+labels[i.subs[+v].key]+' secara acak?'))return submit('reroll',{item:i.id,index:+v})
    if(key==='wear'){target=v;mode='';detailPosition=0}
    if(key==='equip'){
      if(who||target)return submit(who?'unequip':'equip',{item:i.id,name:who||target})
      mode='pick';detailPosition=0
    }
    if(key==='sell'||key==='recycle'){
      const ids=i?[itemId]:[...checked],sell=key==='sell'
      const reward=s.bag.reduce((total,x)=>total+((i?x.id===itemId:checked.has(x.id))?(sell?price(x):1+x.rank):0),0)
      if(confirm((sell?'Jual ':'Daur ulang ')+ids.length+' gear untuk '+fmt(reward)+(sell?' emas?':' batu?')))return submit('bulkGear',{ids,mode:key,reward})
    }
    render()
  }
  return {open,click,refresh}
}
