const $=q=>document.querySelector(q)
const main=$('main')
const icons={
  home:'M3 10 12 3l9 7v11h-7v-7h-4v7H3Z',
  explore:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M16 8l-3 5-5 3 3-5z',
  schedule:'M4 6h16v15H4z M8 3v5 M16 3v5 M4 11h16 M8 15h2 M14 15h2',
  library:'M6 3h12v18l-6-4-6 4z',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M16 16l6 6',
  play:'M6 3v18l15-9z',back:'M20 12H4m7-7-7 7 7 7'
}
const icon=k=>`<svg viewBox="0 0 24 24" fill="${k==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`
const menu={home:'Beranda',explore:'Jelajahi',schedule:'Jadwal',library:'Koleksi'}
const categories={terbaru:'Terbaru','order/popular':'Populer',movie:'Film',donghua:'Donghua','live-action':'Live action',tokusatsu:'Tokusatsu',upcoming:'Segera tayang'}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const link=(route,params={})=>'#'+route+'?'+new URLSearchParams(params)
const arr=x=>Array.isArray(x)?x:[]
const slug=x=>typeof x==='string'&&/^[\w-]{1,240}$/.test(x)?x:''
function secure(x){
  try{
    const url=new URL(x)
    if(url.protocol==='https:' && url.hostname!==location.hostname && !url.username&&!url.password) return url.href
  }catch{}
  return ''
}
function img(x,lazy=true){
  const source=secure(x)
  if(!source)return ''
  const url=new URL(source)
  if(url.hostname==='v10.animekompi.sbs' && url.pathname.startsWith('/api/img/')) url.hostname='animekompi.sbs'
  return `<img ${lazy?'loading="lazy"':''} src="${esc(url.href)}" alt="">`
}
main.addEventListener('error',event=>{
  const el=event.target
  if(el.tagName!=='IMG')return
  el.parentElement.classList.add('no-cover')
  el.remove()
},true)
const showId=a=>slug(a.anime_slug||a.slug)
const title=a=>a.anime_title||a.title||'Tanpa judul'
const cover=a=>a.poster||a.image||a.cover
const info=a=>[a.anime_type||a.type,a.year,a.rating>0?'★ '+a.rating:'',a.anime_status||a.status].filter(Boolean).map(esc).join('  ·  ')
const clean=items=>arr(items).filter(a=>a&&showId(a)&&!a.uncensored&&!arr(a.genres).some(g=>/^(hentai|adult|erotica)$/i.test(g.name||g)))
const routeOf=a=>a.resume?link('watch',{id:a.resume}):link('detail',{id:showId(a)})
function cards(items,grid=false){
  const list=clean(items)
  if(!list.length)return '<p class="empty">Belum ada judul di sini.</p>'
  return `<div class="${grid?'grid':'rail'}">${list.map(a=>`<a class="card" href="${routeOf(a)}"><div class="poster">${img(cover(a))}
    ${a.episode?`<b>Ep. ${esc(a.episode)}</b>`:a.rating>0?`<b>★ ${esc(a.rating)}</b>`:''}</div>
    <strong>${esc(title(a))}</strong><small>${esc([a.anime_type||a.type,a.year,a.clock].filter(Boolean).join(' · '))}</small></a>`).join('')}</div>`
}
function shelf(name,items,to){
  return clean(items).length?`<section><div class="heading"><h2>${name}</h2><a href="${to}">Semua ›</a></div>${cards(items)}</section>`:''
}
const storageKey='sea-anime-v1'
let library={saved:[],recent:[]}
try{
  const old=JSON.parse(localStorage.getItem(storageKey))
  if(old) library={saved:arr(old.saved),recent:arr(old.recent)}
}catch{}
let timer
function toast(text){
  const el=$('aside')
  el.textContent=text
  el.hidden=false
  clearTimeout(timer)
  timer=setTimeout(()=>el.hidden=true,2300)
}
function save(){
  try{localStorage.setItem(storageKey,JSON.stringify(library))}
  catch{toast('Penyimpanan perangkat tidak tersedia.')}
}
function remember(key,a){
  library[key]=[a,...library[key].filter(x=>showId(x)!==showId(a))].slice(0,150)
  save()
}
let controller
async function api(path,{q='',page=1}={}){
  const signal=controller.signal
  const params=new URLSearchParams({path,page,q})
  const res=await fetch('/anime/api?'+params,{signal})
  if(!res.ok)throw Error('Sumber sedang tidak tersedia.')
  const result=await res.json()
  if(result.stale)toast('Menampilkan katalog tersimpan.')
  return result
}
function hero(items){
  return `<div class="hero">${items.map((a,i)=>`<a href="${routeOf(a)}" class="slide">
    ${img(a.banner||cover(a),i>0)}<div><span class="eyebrow">PILIHAN HARI INI　 /　0${i+1}</span>
    <h1>${esc(title(a))}</h1><p>${info(a)}</p><span class="primary">${icon('play')} Lihat episode</span></div></a>`).join('')}</div>
    <div class="dots">${items.map((_,i)=>`<button data-slide="${i}" aria-label="Pilihan ${i+1}"></button>`).join('')}</div>`
}
async function home(){
  const signal=controller.signal
  const {data}=await api('home').catch(error=>{if(signal.aborted)throw error;return api('terbaru')})
  const latest=arr(data.latestEpisodes||data.latest_episodes||data)
  const featured=clean(data.featured).length?clean(data.featured):clean(latest)
  if(!featured.length)throw Error()
  const popular=arr(data.popularWeekly||data.popular||data.popularAnime)
  return hero(featured.slice(0,6))+
    shelf('Lanjut nonton',library.recent,link('library',{tab:'recent'}))+
    shelf('Baru rilis',latest,'#explore')+
    shelf('Populer minggu ini',popular.length?popular:data.trendingToday,link('explore',{cat:'order/popular'}))+
    shelf('Film pilihan',data.movies,link('explore',{cat:'movie'}))+
    `<div class="channels">${['movie','donghua','upcoming'].map(k=>`<a href="${link('explore',{cat:k})}">${categories[k]} ↗</a>`).join('')}</div>`
}
const chips=(options,current,href)=>`<div class="chips">${Object.entries(options).map(([key,label])=>`<a href="${href(key)}" ${key===current?'aria-current="true"':''}>${esc(label)}</a>`).join('')}</div>`
async function explore(p){
  const q=(p.get('q')||'').trim().slice(0,100)
  const cat=Object.hasOwn(categories,p.get('cat'))?p.get('cat'):'terbaru'
  const page=Math.min(9999,Math.max(1,parseInt(p.get('page'))||1))
  const genre=slug(p.get('genre'))
  const [{data,pagination},genres]=await Promise.all([
    api(q?'search':genre?'genre/'+genre:cat,{q,page}),
    q?null:api('genres').catch(()=>null)
  ])
  const options=arr(genres?.data).map(g=>({...g,slug:g.slug||g.value})).filter(g=>slug(g.slug)&&!/^(adult|hentai|erotica)$/i.test(g.slug))
  const filter=options.length?`<select aria-label="Genre"><option value="">Semua genre</option>${options.map(g=>`<option value="${g.slug}" ${genre===g.slug?'selected':''}>${esc(g.name)}</option>`).join('')}</select>`:''

  const more=pagination?.has_next??pagination?.hasNext??(page<Number(pagination?.last_page||pagination?.total_pages||pagination?.totalPages||0)||arr(data).length>=18)
  return (q?`<h1>Hasil “${esc(q)}”</h1>`:`<div class="heading"><h1>Jelajahi</h1>${filter}</div>`+chips(categories,genre?'':cat,k=>link('explore',{cat:k})))+
    (arr(data).length?cards(data,true):'<p class="empty">Tidak ada hasil. Coba judul lain.</p>')+
    `<div class="pages">${page>1?`<a href="${link('explore',{cat,q,genre,page:page-1})}">← Kembali</a>`:''}
    <small>Halaman ${page}</small>${more?`<a href="${link('explore',{cat,q,genre,page:page+1})}">Berikutnya →</a>`:''}</div>`
}
async function schedule(p){
  const days=arr((await api('schedule')).data)
  const today=new Intl.DateTimeFormat('id-ID',{weekday:'long',timeZone:'Asia/Jakarta'}).format(new Date())
  const day=days.find(d=>d.day===(p.get('day')||today))||days[0]
  if(!day)throw Error()
  return '<div class="heading"><h1>Jadwal tayang</h1><small>WIB</small></div>'+
    chips(Object.fromEntries(days.map(d=>[d.day,d.day])),day.day,d=>link('schedule',{day:d}))+
    cards(arr(day.list).map(a=>({...a,clock:a.time&&Number.isFinite(Date.parse(a.time))?new Date(a.time).toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit'}):''})),true)
}

let current,servers=[]
const back=`<button class="back" data-back>${icon('back')} Kembali</button>`
function episodes(list,active){
  const valid=arr(list).filter(e=>slug(e.slug))
  if(!valid.length)return '<p>Episode belum tersedia.</p>'
  return `<div class="heading"><h2>Episode <small>${valid.length}</small></h2><button data-sort>Balik urutan</button></div>
    <div class="episodes">${valid.map(e=>`<a ${active===e.slug?'aria-current="true"':''} href="${link('watch',{id:e.slug})}">${esc(e.num??e.number??e.episode??e.title?.match(/Episode\s+([\d.]+)/i)?.[1]??e.title)}</a>`).join('')}</div>`
}
async function detail(id){
  const signal=controller.signal
  const {data:a}=await api('detail/'+id)
  if(signal.aborted)return ''
  if(!clean([a]).length)throw Error()
  current={title:a.title,slug:id,poster:cover(a),type:a.type,year:a.year}
  const recent=library.recent.find(x=>x.slug===id)
  const saved=library.saved.some(x=>x.slug===id)
  const start=recent?.resume||arr(a.episodes)[0]?.slug
  return `${back}<div class="detail"><div class="poster">${img(cover(a),false)}</div>
    <div><small class="eyebrow">${esc(a.studio)}</small><h1>${esc(a.title)}</h1><p>${info(a)}</p><small>${esc(a.duration)}</small></div></div>
    <div class="actions">${slug(start)?`<a class="primary" href="${link('watch',{id:start})}">${icon('play')} ${recent?'Lanjut Ep. '+esc(recent.episode):'Mulai nonton'}</a>`:''}
    <button data-save aria-pressed="${saved}">${icon('library')} ${saved?'Disimpan':'Simpan'}</button></div>
    <p class="tags">${arr(a.genres).map(g=>esc(g.name||g)).join('　·　')}</p>
    ${a.synopsis?`<p class="synopsis">${esc(a.synopsis)}</p><button data-more>Baca selengkapnya</button>`:''}
    ${episodes(a.episodes,recent?.resume)}`
}
function sources(a){
  const urls=new Map()
  for(const s of [...arr(a.mirrors),...arr(a.sources),{url:a.default_iframe}]){
    const url=secure(s.url)
    if(url && new URL(url).hostname!=='pixeldrain.com' && !urls.has(url))urls.set(url,{url,label:[s.name||s.label||s.server||'Utama',s.quality].filter(Boolean).join(' ')})
  }
  return [...urls.values()]
}
async function watch(id){
  const signal=controller.signal
  const {data:a}=await api('episode/'+id)
  const series=slug(a.anime_slug||a.detail_slug||a.anime?.slug)
  if(!series||a.anime?.uncensored||!clean([{...a.anime,slug:series}]).length)throw Error()
  servers=sources(a)
  const prev=slug(a.prev_episode||a.prev?.slug),next=slug(a.next_episode||a.next?.slug)
  if(signal.aborted)return ''
  if(servers.length)remember('recent',{title:a.anime_title||a.anime?.title||a.title,slug:series,poster:cover(a.anime||a),resume:id,episode:a.episode})
  return `<a class="back" href="${link('detail',{id:series})}">${icon('back')} Detail anime</a>
    <div id="screen"></div><h1>${esc(a.title)}</h1>
    ${servers.length?`<div class="chips">${servers.map((s,i)=>`<button data-server="${i}">${esc(s.label)}</button>`).join('')}</div>
      <p class="hint">Ganti server atau <a id="external" target="_blank" rel="noopener noreferrer">buka pemutar ↗</a></p>`:'<p>Belum ada server yang tersedia.</p>'}
    <div class="pages">${prev?`<a href="${link('watch',{id:prev})}">← Sebelumnya</a>`:''}
    ${next?`<a class="primary" href="${link('watch',{id:next})}">Selanjutnya →</a>`:''}</div>
    ${episodes(a.episode_list,id)}`
}
function play(i){
  const s=servers[i]
  $('#external').href=s.url
  document.querySelectorAll('[data-server]').forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
  $('#screen').innerHTML=/\.mp4(?:\?|$)/i.test(s.url)?`<video src="${esc(s.url)}" controls playsinline></video>`:
    `<iframe title="Pemutar video" src="${esc(s.url)}" allow="fullscreen; picture-in-picture; autoplay" allowfullscreen referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-presentation"></iframe>`
}
function collection(p){
  const key=p.get('tab')==='recent'?'recent':'saved'
  return '<h1>Koleksi</h1>'+chips({saved:'Disimpan',recent:'Riwayat'},key,tab=>link('library',{tab}))+
    (library[key].length?cards(library[key],true):`<p class="empty">${key==='saved'?'Tekan Simpan di halaman anime untuk menambah koleksi.':'Episode yang kamu buka akan muncul di sini.'}</p>`)+
    '<p class="hint">Tersimpan di perangkat ini.</p>'+
    (key==='recent'&&library.recent.length?'<button data-clear>Hapus riwayat</button>':'')
}
$('form button').innerHTML=icon('search')
$('form').onsubmit=e=>{
  e.preventDefault()
  const q=$('input').value.trim()
  if(q){$('input').blur();location.hash=link('explore',{q})}
}
let navCount=0
async function render(){
  controller?.abort()
  const active=controller=new AbortController()
  const [route,query]=location.hash.slice(1).split('?')
  const p=new URLSearchParams(query)
  const id=slug(p.get('id'))
  const tab=Object.hasOwn(menu,route)?route:'home'
  $('input').value=p.get('q')||''
  $('nav').innerHTML=Object.entries(menu).map(([key,name])=>`<a ${key===tab?'aria-current="page"':''} href="#${key}">${icon(key)}${name}</a>`).join('')
  document.title=(menu[tab]||'Anime')+' · SeaAnime'
  main.innerHTML='<div class="loading" role="status">Memuat…</div>'
  window.scrollTo(0,0)
  try{
    const body=await (route==='watch'&&id?watch(id):route==='detail'&&id?detail(id):
      tab==='explore'?explore(p):tab==='schedule'?schedule(p):tab==='library'?collection(p):home())
    if(active.signal.aborted)return
    main.innerHTML=body
    if($('.hero')) {
      const rail=$('.hero')
      rail.addEventListener('keydown',e=>{
        if(['ArrowRight','ArrowLeft'].includes(e.key)){
          e.preventDefault()
          rail.scrollBy({left:rail.clientWidth*(e.key==='ArrowRight'?1:-1),behavior:'smooth'})
        }
      })
    }
    if($('#screen')&&servers.length)play(0)
    const hero=$('.hero')
    if(hero){
      const sync=()=>document.querySelectorAll('[data-slide]').forEach((el,i)=>el.toggleAttribute('aria-current',i===Math.round(hero.scrollLeft/hero.clientWidth)))
      hero.onscroll=sync
      sync()
    }
    $('.chips [aria-current]')?.scrollIntoView({block:'nearest',inline:'center'})
    if($('[data-more]')&&$('.synopsis').scrollHeight<=$('.synopsis').clientHeight)$('[data-more]').remove()
  }catch{
    if(!active.signal.aborted)main.innerHTML=`<div class="empty"><h2>Gagal memuat halaman</h2><p>Cek koneksi atau coba lagi nanti.</p><button class="primary" data-retry>Coba lagi</button><p><a href="#home">Ke beranda</a></p></div>`
  }
}
main.onchange=e=>{
  if(e.target.matches('select'))location.hash=link('explore',{genre:e.target.value})
}
main.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset
  if('retry'in d)render()
  if('clear'in d){
    if(b.textContent==='Hapus riwayat'){b.textContent='Ketuk lagi untuk menghapus';return}
    library.recent=[]
    save()
    render()
  }
  if('back'in d)navCount?history.back():location.hash='home'
  if('server'in d)play(+d.server)
  if('slide'in d)$('.hero').scrollTo({left:+d.slide*$('.hero').clientWidth,behavior:'smooth'})
  if('more'in d)b.textContent=$('.synopsis').classList.toggle('full')?'Ringkas':'Baca selengkapnya'
  if('sort'in d)$('.episodes').append(...[...$('.episodes').children].reverse())
  if('save'in d){
    const exists=library.saved.some(a=>a.slug===current.slug)
    if(exists){library.saved=library.saved.filter(a=>a.slug!==current.slug);save()}
    else remember('saved',current)
    b.setAttribute('aria-pressed',String(!exists))
    b.innerHTML=icon('library')+(exists?' Simpan':' Disimpan')
  }
}
window.addEventListener('hashchange',()=>{navCount++;render()})
render()
