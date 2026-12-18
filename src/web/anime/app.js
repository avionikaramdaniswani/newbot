const $=q=>document.querySelector(q)
const main=$('main')
if(globalThis.innerWidth<450)$('header input').placeholder='Cari'
const drama=document.documentElement?.dataset?.app==='drama'
const korean=document.documentElement?.dataset?.app==='drakor'
const cinema=korean||document.documentElement?.dataset?.app==='cinema'
const root=korean?'/drakor':cinema?'/cinema':drama?'/drama':'/anime'
const brand=korean?'MutionK':cinema?'Mutionema':drama?'MuDrama':'Mutionime'
const subject=korean?'drakor':cinema?'cinema':drama?'drama':'anime'
const icons={
  arrow:'M9 5l7 7-7 7',
  wrapped:'M4 19V9m5 10V4m5 15v-7m5 7V6',
  settings:'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  friends:'M2 20v-2a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v2M5 7a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0m11-3a3.5 3.5 0 0 1 0 7m1 3a5 5 0 0 1 5 5v1',
  clock:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18m0 5v5l3 2',
  lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
  trophy:'M7 3h10v6a5 5 0 0 1-10 0z M7 5H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5m-4 2v6m-5 1h10',
  heart:'M20.8 5.7a5.5 5.5 0 0 0-7.8 0L12 6.8l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.5a5.5 5.5 0 0 0 0-7.8Z',
  profile:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21a8 7 0 0 1 16 0',
  home:'M3 10 12 3l9 7v11h-7v-7h-4v7H3Z',
  explore:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M16 8l-3 5-5 3 3-5z',
  schedule:'M4 6h16v15H4z M8 3v5 M16 3v5 M4 11h16 M8 15h2 M14 15h2',
  library:'M6 3h12v18l-6-4-6 4z',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M16 16l6 6',
  play:'M6 3v18l15-9z',back:'M20 12H4m7-7-7 7 7 7'
}
const icon=k=>`<svg viewBox="0 0 24 24" fill="${k==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`
const menu={home:'Beranda',explore:'Jelajahi',library:'Koleksi',profile:'Profil'}
const categories=korean?{all:'Semua',ongoing:'Sedang tayang',terbaru:'Update terbaru'}:cinema?{all:'Trending',movie:'Film'}:drama?{all:'Semua'}:{terbaru:'Terbaru','order/popular':'Populer',movie:'Film',donghua:'Donghua','live-action':'Live action',tokusatsu:'Tokusatsu',upcoming:'Segera tayang'}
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
const activeTitle=a=>!drama||/^ml-\d+$/.test(showId(a))
const activeProgress=p=>!drama||/^ml-\d+-\d+$/.test(p?.id)
const clean=items=>arr(items).filter(a=>a&&showId(a)&&activeTitle(a)&&!a.uncensored&&!arr(a.genres).some(g=>/^(hentai|adult|erotica)$/i.test(g.name||g)))
const routeOf=a=>link('detail',{id:showId(a)})
function playbackBadge(id){
  const p=id&&library.progress?.find(x=>x.id===id)
  if(!p)return ''
  if(p.done&&!p.at)return '<span class="watched">✓ Selesai</span>'
  if(!p.at)return ''
  const bar=p.duration>0?`<progress aria-label="Progres episode" max="${Number(p.duration)}" value="${Number(p.at)}"></progress>`:''
  return `<span class="watched">▶ ${clock(p.at)}</span>${bar}`
}
function cards(items,grid=false){
  const list=clean(items)
  if(!list.length)return '<p class="empty">Belum ada judul di sini.</p>'
  return `<div class="${grid?'grid':'rail'}">${list.map(a=>`<a class="card" href="${routeOf(a)}"><div class="poster">${img(cover(a))}
    ${a.episode?`<b>Ep. ${esc(a.episode)}</b>`:a.rating>0?`<b>★ ${esc(a.rating)}</b>`:''}${playbackBadge(a.resume)}</div>
    <strong>${esc(title(a))}</strong><small>${esc([a.anime_type||a.type,a.year,a.clock].filter(Boolean).join(' · '))}</small></a>`).join('')}</div>`
}
function shelf(name,items,to){
  return clean(items).length?`<section><div class="heading"><h2>${name}</h2><a href="${to}">Semua ›</a></div>${cards(items)}</section>`:''
}
const storageKey='sea-'+subject+'-v1'
let library={saved:[],recent:[]}
try{
  const old=JSON.parse(localStorage.getItem(storageKey))
  if(old) library={...old,saved:arr(old.saved),recent:arr(old.recent)}
  if(drama&&old){
    for(const field of ['saved','recent','liked']){
      if(Array.isArray(library[field]))library[field]=library[field].filter(item=>!/^[0-9]{1,20}$/.test(item?.slug))
    }
    library.progress=arr(library.progress).filter(p=>!/^[0-9]{1,20}-[0-9]{1,20}$/.test(p?.id))
    if(JSON.stringify(old)!==JSON.stringify(library))localStorage.setItem(storageKey,JSON.stringify(library))
  }
  if(drama){
    for(let i=localStorage.length-1;i>=0;i--){
      const key=localStorage.key(i)
      if(!key?.startsWith('sea-drama-resume-'))continue
      try{
        const checkpoint=JSON.parse(localStorage.getItem(key))
        if(/^[0-9]{1,20}-[0-9]{1,20}$/.test(checkpoint?.record?.id))localStorage.removeItem(key)
      }catch{}
    }
  }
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
  if(auth){sync();return}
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
  const bounded=typeof AbortSignal!=='undefined'&&AbortSignal.any?
    AbortSignal.any([signal,AbortSignal.timeout(drama||cinema?23000:11000)]):signal
  const res=await fetch(root+'/api?'+params,{signal:bounded})
  if(drama&&res.status===429)throw Object.assign(Error('quota'),{retryIn:Number(res.headers.get('Retry-After'))||60})
  if(cinema&&!res.ok)throw Object.assign(Error((await res.json()).error),{filmbox:true})
  if(!res.ok)throw Error('Sumber sedang tidak tersedia.')
  const result=await res.json()
  if(result.stale)toast('Menampilkan katalog tersimpan.')
  return result
}
function hero(items){
  return `<div class="hero">${items.map((a,i)=>`<a href="${routeOf(a)}" class="slide">
    ${img(a.banner||cover(a),true).replace('<img ','<img class="wash" ')}${img(a.banner||cover(a),i>0)}<div><span class="eyebrow">PILIHAN HARI INI　 /　${String(i+1).padStart(2,'0')}</span>
    <h1>${esc(title(a))}</h1><p>${info(a)}</p><span class="primary">${icon('play')} Lihat detail</span></div></a>`).join('')}</div>
    <div class="dots">${items.map((_,i)=>`<button data-slide="${i}" aria-label="Pilihan ${i+1}"></button>`).join('')}</div>`
}
function animeLanding(){
  const recent=arr(library.recent).filter(a=>!arr(library.progress).some(p=>p.id===a.resume&&p.done&&!p.at))
  return shortcuts()+joinPanel()+shelf('Lanjut nonton',recent,link('library',{tab:'recent'}))+
    shelf('Disimpan',library.saved,link('library',{tab:'saved'}))
}
function storedHome(){
  try{
    const saved=JSON.parse(localStorage.getItem('sea-anime-home'))
    if(saved?.at>Date.now()-86400000*7)return saved.data
  }catch{}
}
function animeShell(){
  const banner=
    '<p class="hint" role="status">Memuat katalog anime…</p>'
  const saved=storedHome()
  if(saved)try{return banner+animeHome(saved)}catch{}
  return banner+animeLanding()
}
async function animeFeed(signal){
  // Prefer home. Start the alternative only when the main feed is slow or unavailable.
  let timer,start
  const delay=new Promise(resolve=>{start=resolve;timer=setTimeout(start,1000)})
  const read=async path=>{
    const result=await api(path)
    const d=result.data
    if(!clean(d.featured).length&&!clean(d.latestEpisodes||d.latest_episodes||d).length)throw Error()
    return result
  }
  const primary=read('home').catch(error=>{start();throw error})
  try{
    return await Promise.any([primary,delay.then(()=>{
      if(signal.aborted)throw Error()
      return read('terbaru')
    })])
  }finally{clearTimeout(timer)}
}
async function home(){
  const signal=controller.signal
  if(cinema){
    const {data}=await api('home')
    const picks=clean(data.featured)
    const rows=arr(data.sections).map(g=>{
      const target=korean&&['ongoing','terbaru'].includes(g.id)?{cat:g.id}:{section:g.id}
      return shelf(esc(g.name),g.items,link('explore',target))
    }).filter(Boolean)
    const browse=korean?chips(categories,'',cat=>link('explore',{cat})):''
    const reason={quota:'Kuota DrakorID habis.',failed:'Trending DrakorID gagal dimuat.',empty:'DrakorID belum mengirim judul.'}
    const note=korean&&data.drakorEmpty?'<p class="rankNote">'+(reason[data.drakorReason]||reason.failed)+' Coba muat ulang sebentar lagi.</p>':''
    const recent=arr(library.recent).filter(a=>!arr(library.progress).some(p=>p.id===a.resume&&p.done&&!p.at))
    return (picks.length?hero(picks):'')+browse+shortcuts()+note+
      shelf('Lanjut nonton',recent,link('library',{tab:'recent'}))+
      (rows.shift()||'')+joinPanel()+rows.join('')
  }
  if(drama){
    const {data}=await api('home').catch(error=>{if(signal.aborted||error.retryIn)throw error;return api('all')})
    const sections=arr(data.sections)
    const picks=clean(data.featured).length?clean(data.featured):clean(sections[0]||data)
    if(!picks.length)throw Error()
    return hero(picks.slice(0,5))+shortcuts()+joinPanel()+
      shelf('Lanjut nonton',library.recent.filter(a=>!library.progress.some(p=>p.id===a.resume&&p.done&&!p.at)),link('library',{tab:'recent'}))+
      (sections.length?sections:[data]).map((items,i)=>shelf(['Wajib ditonton','Drama pilihan','Rekomendasi'][i]||'Rekomendasi',items,'#explore')).join('')
  }
  const {data,stale}=await animeFeed(signal)
  if(signal.aborted)return ''
  const html=animeHome(data)
  if(!stale)try{
    const snapshot=JSON.stringify({at:Date.now(),data})
    if(snapshot.length<400000)localStorage.setItem('sea-anime-home',snapshot)
  }catch{}
  return html
}
function animeHome(data){
  const latest=arr(data.latestEpisodes||data.latest_episodes||data)
  const featured=clean(data.featured).length?clean(data.featured):clean(latest)
  if(!featured.length)throw Error()
  const popular=arr(data.popularWeekly||data.popular||data.popularAnime)
  return hero(featured.slice(0,6))+shortcuts()+joinPanel()+
    shelf('Lanjut nonton',library.recent.filter(a=>!library.progress.some(p=>p.id===a.resume&&p.done&&!p.at)),link('library',{tab:'recent'}))+
    shelf('Baru rilis',latest,'#explore')+
    shelf('Populer minggu ini',popular.length?popular:data.trendingToday,link('explore',{cat:'order/popular'}))+
    shelf('Film pilihan',data.movies,link('explore',{cat:'movie'}))+
    `<div class="channels">${['movie','donghua','upcoming'].map(k=>`<a href="${link('explore',{cat:k})}">${categories[k]} ↗</a>`).join('')}</div>`
}
const chips=(options,current,href)=>`<div class="chips">${Object.entries(options).map(([key,label])=>`<a href="${href(key)}" ${key===current?'aria-current="true"':''}>${esc(label)}</a>`).join('')}</div>`
async function explore(p){
  if(cinema&&p.has('section')){
    const {data}=await api('home')
    const group=data.sections.find(g=>g.id===p.get('section'))
    return back+(group?'<h1>'+esc(group.name)+'</h1>'+cards(group.items,true):'<p class="empty">Kategori sudah berubah.</p>')
  }
  const q=(p.get('q')||'').trim().slice(0,100)
  const cat=Object.hasOwn(categories,p.get('cat'))?p.get('cat'):drama||cinema?'all':'terbaru'
  const page=Math.min(9999,Math.max(1,parseInt(p.get('page'))||1))
  const genre=slug(p.get('genre'))
  const [{data,pagination},genres]=await Promise.all([
    api(q?(cinema&&cat==='movie'?'search-movie':'search'):genre?'genre/'+genre:cat,{q,page}),
    q||cinema?null:api('genres').catch(()=>null)
  ])
  const options=arr(genres?.data).map(g=>({...g,slug:g.slug||g.value})).filter(g=>slug(g.slug)&&!/^(adult|hentai|erotica)$/i.test(g.slug))
  const filter=options.length?`<select aria-label="Genre"><option value="">Semua genre</option>${options.map(g=>`<option value="${g.slug}" ${genre===g.slug?'selected':''}>${esc(g.name)}</option>`).join('')}</select>`:''

  const emptyKorea=korean&&!q&&cat!=='all'&&!arr(data).length
  const more=pagination?.has_next??pagination?.hasNext??(page<Number(pagination?.last_page||pagination?.total_pages||pagination?.totalPages||0)||arr(data).length>=18)
  return (q?`<h1>Hasil “${esc(q)}”</h1>`:`<div class="heading"><h1>Jelajahi</h1>${filter}</div>`+chips(categories,genre?'':cat,k=>link('explore',{cat:k})))+
    (cinema&&!korean&&q?chips({all:'Serial',movie:'Film'},cat,k=>link('explore',{q,cat:k})):'')+
    (korean&&q?'<a class="back" href="/cinema'+link('explore',{q})+'">Cari juga di Mutionema →</a>':'')+
    (emptyKorea?'<div class="empty"><p>DrakorID belum menampilkan judul di kategori ini.</p><a class="primary" href="#home">Lihat koleksi Korea</a></div>':arr(data).length?cards(data,true):'<p class="empty">Tidak ada hasil. Coba judul lain.</p>')+
    (emptyKorea&&page===1?'':`<div class="pages">${page>1?`<a href="${link('explore',{cat,q,genre,page:page-1})}">← Kembali</a>`:''}
    <small>Halaman ${page}</small>${more?`<a href="${link('explore',{cat,q,genre,page:page+1})}">Berikutnya →</a>`:''}</div>`)
}
function shortcuts(){
  return `<div class="shortcuts">${cinema?`<a href="#explore">${icon('explore')}Jelajahi</a>`:drama?`<a href="#categories">${icon('explore')}Kategori</a>`:`<a href="#schedule">${icon('schedule')}Jadwal</a>`}
    <a href="#leaderboard">${icon('trophy')}Leaderboard</a></div>`
}
function durationLabel(seconds){
  return [[86400,'hari'],[3600,'jam'],[60,'menit'],[1,'detik']].map(([unit,name])=>{
    const n=Math.floor(seconds/unit)
    seconds%=unit
    return n?`${n} ${name}`:''
  }).filter(Boolean).join(' ')||'0 detik'
}
async function leaderboard(){
  await timeSync
  const rows=await post('leaderboard',{})
  const mine=rows.findIndex(r=>r.mine)
  const deviceMode=!auth&&typeof guestViewer==='string'&&guestViewer
  const status=timeError?'Waktu belum tersinkron. Coba putar lagi setelah koneksi pulih.':
    mine>=0?'Peringkatmu #'+(mine+1)+' · '+durationLabel(rows[mine].seconds):
    deviceMode?'Peringkat tamu · Tautkan WhatsApp di Profil.':
    !auth?'Mode tamu · Buka .'+subject+' dari chat pribadi untuk masuk peringkat.':
    accountWatchMs<1000?'Akun terhubung · Belum ada 1 detik tercatat di server.':'Di luar 50 besar · '+watchLabel()
  return `${back}<section class="ranking"><div class="rankTitle">${icon('trophy')}
    <div><small>Mution ID · Global</small><h1>Leaderboard</h1></div></div>
    <p>Top 50 · Minimal 1 detik aktif di pemutar internal.</p>
    <div class="rankNote">${status}<button data-retry>Perbarui</button></div>
    <ol>${rows.map((r,i)=>`<li class="${r.mine?'mine':''}"><b>${i+1}</b>
    <div><strong>${profileLink(r.profile,r.name)}${r.mine?' · Kamu':''}</strong><small>Lv. ${levelOf(Math.floor(r.seconds/60))} · ${durationLabel(r.seconds)}</small></div>
    ${i<3?icon('trophy'):''}</li>`).join('')}</ol>
    ${rows.length?'':'<p class="empty">Belum ada waktu tonton tercatat.</p>'}
    <p class="hint">${deviceMode?'Tautkan WhatsApp di Profil untuk menggabungkan waktu tamu.':'Nama disamarkan untuk profil privat. Pemutar eksternal tidak dihitung.'}</p></section>`
}
async function schedule(p){
  if(drama){
    const {data}=await api('genres')
    return back+'<h1>Kategori drama</h1><div class="dramaGenres">'+data.map(g=>`<a href="${link('explore',{genre:g.slug})}">${esc(g.name)}</a>`).join('')+'</div>'
  }
  const days=arr((await api('schedule')).data)
  const today=new Intl.DateTimeFormat('id-ID',{weekday:'long',timeZone:'Asia/Jakarta'}).format(new Date())
  const day=days.find(d=>d.day===(p.get('day')||today))||days[0]
  if(!day)throw Error()
  return back+'<div class="heading"><h1>Jadwal tayang</h1><small>WIB</small></div>'+
    chips(Object.fromEntries(days.map(d=>[d.day,d.day])),day.day,d=>link('schedule',{day:d}))+
    cards(arr(day.list).map(a=>({...a,clock:a.time&&Number.isFinite(Date.parse(a.time))?new Date(a.time).toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit'}):''})),true)
}

let current,servers=[]
function animeActions(){
  return ['liked','saved'].map(key=>{
    const on=arr(library[key]).some(a=>a.slug===current.slug)
    const label=key==='liked'?(on?'Disukai':'Like'):(on?'Tersimpan':'Koleksi')
    return `<button class="reaction" data-list="${key}" aria-pressed="${on}">${icon(key==='liked'?'heart':'library')}${label}</button>`
  }).join('')
}
function toggleList(key){
  const items=arr(library[key])
  const exists=items.some(a=>a.slug===current.slug)
  library[key]=exists?items.filter(a=>a.slug!==current.slug):[current,...items].slice(0,150)
  save()
  return !exists
}
const back=`<button class="back" data-back>${icon('back')} Kembali</button>`
function episodes(list,active){
  const valid=arr(list).filter(e=>slug(e.slug))
  if(!valid.length)return '<p>Episode belum tersedia.</p>'
  const locked=valid.filter(e=>e.locked).length
  return `<div class="heading"><h2>Episode <small>${valid.length}</small></h2><button data-sort>Balik urutan</button></div>
    ${locked?`<p class="lockNote">${valid.length-locked} episode tersedia · ${locked} terkunci</p>`:''}
    <div class="episodes">${valid.map(e=>e.locked?`<span class="locked" aria-label="Episode ${esc(e.num)} terkunci">${esc(e.num)} ${icon('lock')}</span>`:
    `<a ${library.progress?.some(p=>p.id===e.slug&&p.done)?'class="finished" title="Selesai"':''} ${active===e.slug?'aria-current="true"':''} href="${link('watch',{id:e.slug})}">${esc(e.num??e.number??e.episode??e.title?.match(/Episode\s+([\d.]+)/i)?.[1]??e.title)}</a>`).join('')}</div>`
}
async function detail(id){
  const signal=controller.signal
  const {data:a}=await api('detail/'+id)
  if(signal.aborted)return ''
  if(korean&&a.unavailable)return back+'<div class="empty"><h2>'+esc(a.title)+'</h2><p>Episode belum tersedia di DrakorID.</p><a class="primary" href="/cinema'+link('explore',{q:a.title})+'">Cari di Mutionema</a></div>'
  if(!clean([a]).length)throw Error()
  current={title:a.title,slug:id,poster:cover(a),type:a.type,year:a.year}
  const recent=library.recent.find(x=>x.slug===id)
  const progress=recent&&library.progress?.find(p=>p.id===recent.resume)
  return `${back}<div class="detail"><div class="poster">${img(cover(a),false)}</div>
    <div><small class="eyebrow">${esc(a.studio)}</small><h1>${esc(a.title)}</h1><p>${info(a)}</p><small>${esc(a.duration)}</small></div></div>
    <div class="reactions">${animeActions()}</div>
    <p class="tags">${arr(a.genres).map(g=>esc(g.name||g)).join('　·　')}</p>
    ${a.synopsis?`<p class="synopsis">${esc(a.synopsis)}</p><button data-more>Baca selengkapnya</button>`:''}
    ${recent?`<p class="lastEpisode">Terakhir dibuka · Episode ${esc(recent.episode||'—')}${progress?.at?' · '+clock(progress.at):progress?.done?' · Selesai':''}</p>`:''}
    ${episodes(a.episodes,recent?.resume)}
    ${drama?shelf('Drama serupa',a.related,'#explore'):''}`
}
const direct=url=>/\.(mp4|webm|m4v)(?:[?#]|$)/i.test(url)
function sources(a){
  const urls=new Map()
  const choices=arr(a.downloads).filter(d=>d.format==='MP4').flatMap(d=>
    arr(d.links).map(l=>({...l,name:'Pixel '+d.resolution})))
  for(const item of [...arr(a.mirrors),...arr(a.sources),...choices,{url:a.default_iframe}]){
    const id=secure(item.url).match(/^https:\/\/pixeldrain\.com\/u\/([A-Za-z0-9_-]+)(?:[?#/]|$)/)?.[1]
    if(!id)continue
    const url='https://pixeldrain.com/api/file/'+id
    if(!urls.has(url))urls.set(url,{url,backup:'/anime/media/'+id,native:true,label:item.name||'Pixel HD'})
  }
  for(const s of [...arr(a.mirrors),...arr(a.sources),{url:a.default_iframe}]){
    const url=/^\/(?:drama|cinema)\/media\/[a-f0-9]{40}$/.test(s.url)?s.url:secure(s.url)
    if(!url||url.startsWith('https:')&&new URL(url).hostname==='pixeldrain.com')continue
    const native=s.type==='hls'||direct(url)||[s.type,s.kind].some(t=>/^(?:video\/)?(?:mp4|webm|m4v)$/i.test(t))
    if(native||!urls.has(url))urls.set(url,{url,native,...(s.backup&&secure(s.backup)?{backup:secure(s.backup)}:{}),...(s.type==='hls'?{hls:true}:{}),...(a.tracks?{tracks:a.tracks}:{}),label:[s.name||s.label||s.server||'Utama',s.quality].filter(Boolean).join(' ')})
  }
  return [...urls.values()].sort((a,b)=>Number(b.native)-Number(a.native))
}
function joinPanel(){
  return `<section class="invite"><h2><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="3" width="20" height="15" rx="4"/><path d="M8 21h8M10 7l5 3.5-5 3.5z"/></svg>Mution Party</h2>
    <form id="join"><input aria-label="Kode ruangan" placeholder="Kode 4 karakter" autocomplete="off" autocapitalize="characters" required maxlength="4"><button class="primary">Gabung →</button></form><a href="#rooms">Ruangan publik →</a></section>`
}
function joinRoom(e){
  e.preventDefault()
  const input=$('#join input')
  const room=input.value.toUpperCase().replace(/[\s-]/g,'')
  if(!/^[A-Z0-9]{4}$/.test(room))return toast('Periksa kode 4 karakter')
  location.hash=link('party',{room})
}
async function watch(id){
  const signal=controller.signal
  const {data:a}=await api('episode/'+id)
  if(signal.aborted)return ''
  const series=slug(a.anime_slug||a.detail_slug||a.anime?.slug)
  if(!series||a.anime?.uncensored||!clean([{...a.anime,slug:series}]).length)throw Error()
  servers=sources(a)
  const prev=slug(a.prev_episode||a.prev?.slug),next=slug(a.next_episode||a.next?.slug)
  if(signal.aborted)return ''
  if(drama)for(const server of servers)server.refreshable=true
  episode={id,next,prev,series,title:String(a.anime_title||a.anime?.title||a.title).slice(0,100),genres:arr(a.anime?.genres).map(g=>String(g.name||g).slice(0,30)).slice(0,6)}
  current={slug:series,title:episode.title,poster:cover(a.anime||a)||cover(a),type:a.anime?.type}
  if(servers.length)remember('recent',{title:a.anime_title||a.anime?.title||a.title,slug:series,poster:cover(a.anime||a),resume:id,episode:a.episode})
  if(party&&!servers.length)throw Error()
  if(party)return `<div class="roomHead"><a href="#home" aria-label="Beranda">${icon('back')}</a><strong>Mution Party</strong>
    <button data-share aria-label="Salin kode ruangan">${party.room} <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="13" height="13" rx="3"/><path d="M16 5V3H3v13h2"/></svg></button>
    <button data-leave>${party.host?'Akhiri':'Keluar'}</button></div>
    <div class="theater"><div class="cinema"><div id="screen"></div>
    <h1>${esc(a.title)}</h1><p id="roomStatus"></p><button hidden id="unlock">Ketuk untuk mengikuti host</button>
    <details><summary>Pemutar${party.host?' & episode':''}</summary>
    <div id="tools"></div><div class="chips">${servers.map((s,i)=>`<button data-server="${i}">${s.native?'Sinkron · ':''}${esc(s.label)}</button>`).join('')}</div>
    ${party.host?episodes(a.episode_list,id):''}</details></div>${partyBox()}</div>`
  return `<a class="back" href="${link('detail',{id:series})}">${icon('back')} Detail ${subject}</a>
    <div id="screen"></div><div id="tools"></div><h1>${esc(a.title)}</h1>
    <div class="reactions">${animeActions()}</div>
    ${(drama||cinema)&&servers.length<2?'':servers.length?`<details class="serverOptions"><summary>${drama||cinema?'Kualitas video':'Server pemutar'}</summary><div class="chips">${servers.map((s,i)=>`<button data-server="${i}">${!drama&&!cinema&&s.native?'Simpan posisi · ':''}${esc(s.label)}</button>`).join('')}</div></details>`:'<p>Belum ada server yang tersedia.</p>'}
    <div class="pages">${prev?`<a href="${link('watch',{id:prev})}">← Sebelumnya</a>`:''}
    ${next?`<a class="primary" href="${link('watch',{id:next})}">Selanjutnya →</a>`:''}</div>
    ${partyBox()}${episodes(a.episode_list,id)}<section id="discussion"></section>`
}
let accountWatchMs=0,shareActivity=false,timeSync=Promise.resolve(),timeError=false
function watchLabel(){
  return durationLabel(Math.floor((auth?accountWatchMs:library.guestWatchMs||0)/1000))
}
function reportViewing(ms,viewing){
  if(!auth){
    if(ms>0){
      library.guestWatchMs=(Number(library.guestWatchMs)||0)+ms
      save()
    }
    if(typeof guestViewer!=='string'||!guestViewer)return
  }
  const send=()=>post('time',{ms,viewing:auth&&shareActivity?viewing:null})
  timeSync=timeSync.then(send,send).then(({watchMs})=>{
    if(!Number.isFinite(watchMs))return
    timeError=false
    if(!auth){guestMs=watchMs;return}
    accountWatchMs=Math.max(accountWatchMs,watchMs)
    const counter=$('#watchTime')
    if(counter)counter.textContent=watchLabel()
    if($('#levelBox'))$('#levelBox').outerHTML=levelBox(Math.floor(accountWatchMs/60000))
  }).catch(()=>{timeError=true;if(ms)toast('Waktu tonton belum tersinkron.')})
}
function trackViewing(video,report){
  const events=new AbortController()
  let stamp=0,position=0,pending=0,running=false,started=false,first=true
  function send(){
    const ms=Math.min(15000,Math.floor(pending))
    if(ms>0){pending-=ms;report(ms,running);if(ms>=1000)first=false}
  }
  function sample(){
    const now=performance.now(),elapsed=now-stamp
    const delta=(video.currentTime-position)*1000/video.playbackRate
    if(running&&!video.seeking&&delta>0&&delta<=elapsed+300&&elapsed<5000){
      pending+=Math.min(delta,elapsed)
    }
    stamp=now
    position=video.currentTime
    if(pending>=(first?1500:8000))send()
  }
  function start(){
    if(video.paused||video.seeking||document.hidden||video.readyState<2)return
    if(!started){started=true;report(0,true)}
    sample()
    running=true
  }
  function stop(){sample();running=false;send()}
  const options={signal:events.signal}
  for(const name of ['playing','seeked','ratechange'])video.addEventListener(name,start,options)
  for(const name of ['waiting','pause','ended','seeking','error'])video.addEventListener(name,stop,options)
  video.addEventListener('timeupdate',sample,options)
  document.addEventListener('visibilitychange',()=>document.hidden?stop():start(),options)
  window.addEventListener('pagehide',stop,options)
  return ()=>{stop();events.abort()}
}
function dramaControls(video){
  let start
  video.addEventListener('touchstart',e=>{
    const t=e.touches[0],box=video.getBoundingClientRect()
    start=e.touches.length===1&&t.clientY<box.bottom-60?{x:t.clientX,y:t.clientY,at:Date.now()}:null
  },{passive:true})
  video.addEventListener('touchend',e=>{
    if(!start||!episode||e.touches.length||Date.now()-start.at>650||party&&!party.host)return
    const t=e.changedTouches[0],dy=t.clientY-start.y
    if(Math.abs(dy)<75||Math.abs(t.clientX-start.x)>Math.abs(dy)*.6)return
    const target=dy<0?episode.next:episode.prev
    if(target)goEpisode(target)
    else toast(dy<0?'Tidak ada episode berikutnya yang terbuka':'Tidak ada episode sebelumnya')
  },{passive:true})
}
async function refreshDrama(video,server){
  const signal=controller.signal
  if(!server.retried){
    server.retried=true
    try{
      const res=await fetch(root+'/api?path=episode/'+episode.id+'&refresh=1',{signal})
      const next=sources((await res.json()).data).find(item=>item.label===server.label)
      if(signal.aborted||video!==$('#screen video'))return
      if(next?.native){
        Object.assign(server,next)
        return play(servers.indexOf(server))
      }
    }catch{}
  }
  if(signal.aborted||video!==$('#screen video'))return
  $(party?'#roomStatus':'#tools').innerHTML='Video belum bisa diputar. <button data-retry>Coba lagi</button>'
}
async function setupCinema(video,source){
  const controller=new AbortController()
  const {signal}=controller
  let hls,subtitle
  video.releaseCinema=()=>{
    controller.abort()
    hls?.destroy()
    if(subtitle)URL.revokeObjectURL(subtitle)
  }
  const track=source.tracks?.find(t=>t.id&&secure(t.url))
  if(track)fetch(track.url,{signal,credentials:'omit'}).then(async response=>{
    if(!response.ok)throw Error()
    let text=(await response.text()).trim()
    if(signal.aborted)return
    if(!text.startsWith('WEBVTT'))text='WEBVTT\n\n'+text.replace(/(\d\d:\d\d:\d\d),(\d{3})/g,'$1.$2')
    const el=document.createElement('track')
    el.kind='subtitles'
    el.label='Indonesia'
    el.srclang='id'
    el.default=true
    el.src=subtitle=URL.createObjectURL(new Blob([text],{type:'text/vtt'}))
    video.append(el)
    el.track.mode='showing'
  }).catch(()=>{if(!signal.aborted)toast('Subtitle Indonesia belum bisa dimuat.')})
  if(!source.hls)return
  if(video.canPlayType('application/vnd.apple.mpegurl')){video.src=source.url;return}
  try{
    const {default:Hls}=await import('/cinema/hls.mjs')
    if(signal.aborted)return
    if(!Hls.isSupported())throw Error()
    hls=new Hls({enableWorker:false})
    hls.on(Hls.Events.ERROR,(_,err)=>{if(err.fatal&&!signal.aborted)video.onerror?.()})
    hls.loadSource(source.url)
    hls.attachMedia(video)
  }catch{if(!signal.aborted)video.onerror?.()}
}
function play(i,backup=false){
  flush()
  const s=servers[i]
  document.querySelectorAll('[data-server]').forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
  $('#screen').innerHTML=s.native?`<video ${s.hls?'':'src="'+esc(backup?s.backup:s.url)+'"'} controls playsinline preload="metadata"></video>`:
    `<iframe title="Pemutar video" src="${esc(s.url)}" allow="fullscreen; picture-in-picture; autoplay" allowfullscreen referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-presentation"></iframe>`
  smartPlayer()
  const v=$('#screen video')
  if(v){
    if(s.url.startsWith('/cinema/media/')){
      const status=document.createElement('span')
      status.className='cinemaLoading'
      status.setAttribute('role','status')
      status.textContent=backup?'Mencoba jalur cadangan…':'Memuat video '+s.label+'…'
      v.after(status)
      for(const event of ['loadeddata','error'])v.addEventListener(event,()=>status.remove(),{once:true})
    }
    if(s.hls||s.tracks?.length)setupCinema(v,s)
    if(s.refreshable)dramaControls(v)
    v.stopViewing=trackViewing(v,(ms,active)=>reportViewing(ms,active?{series:episode.series,title:episode.title}:null))
    if(backup&&$('#tools small'))$('#tools small').textContent='Jalur cadangan · Posisi tersimpan otomatis'
    if(s.backup&&(!backup||s.tracks))setTimeout(()=>{
      if(v!==$('#screen video')||v.readyState||v.networkState!==2)return
      if(!backup)play(i,true)
      else v.dispatchEvent(new Event('error'))
    },s.tracks?30000:10000)
    v.onerror=()=>{
      if(v!==$('#screen video'))return
      if(s.refreshable){
        if(s.url.startsWith('/drama/media/')&&[3,4].includes(v.error?.code)&&v.readyState){
          if(i!==servers.length-1)return play(servers.length-1)
          $(party?'#roomStatus':'#tools').textContent='Perangkat ini gagal mendekode video. Coba kualitas lain.'
          return
        }
        if(s.retried&&i===0&&servers.length>1&&!servers.at(-1).retried)return play(servers.length-1)
        return refreshDrama(v,s)
      }
      if(!backup&&s.backup&&v.error?.code!==3&&(!s.tracks||s.url.startsWith('/cinema/')||!servers[i+1]))return play(i,true)
      const next=servers.findIndex((item,k)=>k>i&&item.native)
      if(next>=0)return play(next)
      if(!party){
        const fallback=servers.findIndex(item=>!item.native)
        if(fallback>=0){
          toast('Beralih ke server eksternal. Posisi tidak bisa disimpan.')
          return play(fallback)
        }
      }
      $(party?'#roomStatus':'#tools').textContent=cinema?'Video gagal dimuat. Coba kualitas lain atau muat ulang.':'Video langsung gagal dimuat. Server eksternal tidak mendukung sinkronisasi.'
      if(party)$('.cinema details').open=true
    }
    v.onloadeddata=()=>{if(party&&!party.host)followHost(v,party)}
    if(party?.host){
      v.onwaiting=()=>{v.dataset.waiting='1';sendPlayback()}
      v.onplaying=()=>{delete v.dataset.waiting;sendPlayback()}
    }
  }
  if(party){
    $('#unlock').hidden=true
    sendPlayback()
  }
}
function collection(p){
  const key=['recent','liked'].includes(p.get('tab'))?p.get('tab'):'saved'
  const visible=clean(library[key])
  const empty={saved:'Tekan Koleksi di halaman '+subject+' untuk menyimpan judul.',liked:'Belum ada '+subject+' yang kamu sukai.',recent:'Episode yang kamu buka akan muncul di sini.'}
  return '<h1>Koleksi</h1>'+chips({saved:'Disimpan',liked:'Disukai',recent:'Riwayat'},key,tab=>link('library',{tab}))+
    (visible.length?cards(visible,true):`<p class="empty">${empty[key]}</p>`)+
    (auth?'':'<p class="hint">Tersimpan di perangkat ini.</p>')+
    (key==='recent'&&visible.length?'<button data-clear>Hapus riwayat</button>':'')
}
$('form button').innerHTML=icon('search')

let auth='',publicId='',version=0,syncing=false,dirty=false,broken=false,episode,party=null
const clock=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`
const device=Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('')
let deviceKey=device
let guestViewer=''
{
  guestViewer=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('')
  try{
    const saved=localStorage.getItem('sea-drama-viewer')
    if(/^[a-f0-9]{64}$/.test(saved))guestViewer=saved
    else localStorage.setItem('sea-drama-viewer',guestViewer)
  }catch{}
}
try{
  deviceKey=sessionStorage.getItem(subject+'-device')||device
  sessionStorage.setItem(subject+'-device',deviceKey)
}catch{}
async function post(path,body,base=root){
  const headers={'Content-Type':'application/json'}
  if(auth&&path!=='party')headers['X-Watch-Session']=auth
  else if(!auth&&guestViewer&&['time','leaderboard'].includes(path))headers['X-Watch-Viewer']=guestViewer
  const r=await fetch(base+'/'+path,{method:'POST',headers,body:JSON.stringify(body),keepalive:path==='time'||(path==='profile'&&document.hidden&&new Blob([JSON.stringify(body)]).size<60000),signal:AbortSignal.timeout(10000)})
  if(r.status===401&&auth&&path!=='party'){
    toast('Sesi berubah. Muat ulang untuk masuk kembali.')
  }
  if(!r.ok)throw Error(String(r.status))
  return r.json()
}
let phoneTail='',guestMs=0
const preferences={discover:true,activity:true}
window.addEventListener('storage',event=>{
  if(event.key==='sea-watch-change')location.reload()
})
async function account(action,fields={}){
  const response=await fetch('/watch/account',{method:'POST',headers:{'Content-Type':'application/json','X-Sea-App':'watch'},
    body:JSON.stringify({action,device:guestViewer,sessionId:auth,...fields}),signal:AbortSignal.timeout(20000)})
  const result=await response.json()
  if(!response.ok)throw Error(result.error||'Akun belum terhubung.')
  if(action==='logout'||action==='verify'||action==='login'&&result.id!==auth){
    try{localStorage.setItem('sea-watch-change',String(Date.now()))}catch{}
  }
  return result
}
let resumeKey='',accountLook
function restoreCheckpoint(){
  if(!resumeKey)return
  try{
    const {record,recent}=JSON.parse(localStorage.getItem(resumeKey)||'{}')
    if(!record||!activeProgress(record)||!slug(record.id)||!Number.isFinite(record.at))return
    const previous=library.progress.find(p=>p.id===record.id)
    if(!(record.updated>(previous?.updated||0)))return
    library.progress=[record,...library.progress.filter(p=>p.id!==record.id)].slice(0,600)
    if(recent?.resume===record.id)library.recent=[recent,...library.recent.filter(a=>a.slug!==recent.slug)].slice(0,150)
    save()
  }catch{}
}
async function loadProfile(){
  const login=location.hash.match(/^#login=([a-f0-9]{64})$/)?.[1]
  if(login)history.replaceState(null,'',location.pathname)
  try{
    const state=await account('status')
    guestMs=state.guestMs||0
    auth=state.id||''
    let legacy=''
    try{
      legacy=sessionStorage.getItem(subject+'-profile')
      sessionStorage.removeItem(subject+'-profile')
    }catch{}
    const token=login||(!auth&&legacy)
    if(token)auth=(await account('login',{login:token,scope:subject})).id
  }catch{toast('Periksa koneksi atau tautkan WhatsApp lewat Profil.')}
  if(auth){
    try{
      const result=await post('profile',{})
      version=result.version
      accountWatchMs=Number(result.watchMs)||0
      accountLook=result.look
      if(result.resumeKey)resumeKey='sea-'+subject+'-resume-'+result.resumeKey
      publicId=result.publicId||''
      preferences.discover=result.discover??!publicId
      preferences.activity=result.activity??!publicId
      shareActivity=!!publicId&&preferences.activity
      library=result.data||{saved:[],recent:[]}
      phoneTail=result.phoneTail||''
    }catch{
      auth=''
      toast('Profil belum terhubung. Tautkan WhatsApp lewat Profil.')
    }
  }
  if(!auth&&guestMs>0)library.guestWatchMs=guestMs
  library.progress=arr(library.progress)
  library.queries=arr(library.queries)
  restoreCheckpoint()
}
async function sync(){
  dirty=true
  if(syncing||broken)return
  syncing=true
  try{
    while(dirty){
      dirty=false
      const sent=library.progress?.[0]
      version=(await post('profile',{version,data:library})).version
      if(resumeKey&&sent?.updated){
        try{
          if(JSON.parse(localStorage.getItem(resumeKey)||'{}').record?.updated===sent.updated)localStorage.removeItem(resumeKey)
        }catch{}
      }
    }
  }catch(e){
    broken=true
    toast(e.message==='409'?'Profil terbuka di tempat lain. Muat ulang.':'Gagal sinkron. Buka ulang .'+subject+'.')
  }finally{syncing=false}
}
function publicPanel(){
  return `<section class="sharing"><h2>Profil publik</h2>
    <p>Pemilik tautan bisa melihat profil, koleksi, dan jumlah episode selesai. Nama tampil di peringkat. Riwayat dan suka tetap privat.</p>
    <div class="actions">${publicId?`<a href="${link('viewer',{id:publicId})}">Pratinjau</a>
    <button class="primary" data-public-share>Bagikan</button><button data-publish="off">Nonaktifkan</button>`:
    '<button class="primary" data-publish="on">Aktifkan tautan</button>'}</div></section>`
}
async function viewer(id){
  const res=await fetch(root+'/public/'+id,{signal:controller.signal})
  if(res.status===404)return back+'<p class="empty">Tautan profil tidak aktif.</p>'
  if(!res.ok)throw Error()
  const {name,saved,done,look,xp}=await res.json()
  const status=auth?await post('community',{action:'status',id}).catch(()=>null):null
  return `${back}${portrait(look||{name})}
    ${!auth?'<a href="#profile">Tautkan WhatsApp untuk mengikuti →</a>':status&&!status.mine?`<div class="heading"><span>${status.followers} pengikut</span>${followButton(id,status.following)}</div>`:''}
    ${levelBox(xp||0)}
    <div class="stats"><div><b>${done}</b>Episode selesai</div><div><b>${saved.length}</b>Disimpan</div></div>
    <h2>Koleksi</h2>${saved.map(a=>`<a class="favoriteRow" href="${routeOf(a)}">${esc(a.title||a.slug)} ${icon('play')}</a>`).join('')||'<p class="hint">Belum ada koleksi.</p>'}`
}
async function shareText(text){
  try{
    if(navigator.share)await navigator.share({text})
    else{await navigator.clipboard.writeText(text);toast('Disalin')}
  }catch(e){if(e.name!=='AbortError')prompt('Salin untuk dibagikan',text)}
}
function monthly(month){
  const rows=library.progress.filter(activeProgress).filter(p=>p.done&&p.month===month)
  function favorite(values){
    const counts=new Map()
    for(const value of values.filter(Boolean))counts.set(value,(counts.get(value)||0)+1)
    return [...counts].sort((a,b)=>b[1]-a[1])[0]?.[0]
  }
  const date=new Date(month+'-01T12:00:00Z').toLocaleDateString('id-ID',{month:'long',year:'numeric'})
  const show=favorite(rows.map(p=>p.show)),genre=favorite(rows.flatMap(p=>arr(p.genres)))
  const text=[`Mution Wrapped · ${brand} · ${date}`,`${rows.length} episode selesai`,show&&'Paling sering ditonton · '+show,genre&&'Genre favorit · '+genre].filter(Boolean).join('\n')
  return {date,count:rows.length,show,genre,text}
}
function wrappedCard(selected){
  const now=new Date(Date.now()+7*3600000).toISOString().slice(0,7)
  const months=[...new Set([now,...library.progress.filter(activeProgress).map(p=>p.month).filter(m=>/^\d{4}-(0[1-9]|1[012])$/.test(m))])].sort().reverse()
  const month=months.includes(selected)?selected:now
  const {count,show,genre,date}=monthly(month)
  return `<section class="wrapped"><div class="heading"><strong>Mution Wrapped</strong>
    ${months.length===1?esc(date):`<select id="month" aria-label="Bulan">${months.map(m=>`<option value="${m}" ${m===month?'selected':''}>${monthly(m).date}</option>`).join('')}</select>`}</div>
    <b>${count}</b> episode selesai
    ${count?`<h2>${esc(show||'')}</h2><p>${genre?'Genre favorit · '+esc(genre):'Paling sering ditonton'}</p>
    <button data-wrapped="${month}">Bagikan Wrapped ↗</button>`:'<p>Selesaikan satu episode untuk memulai rekap bulan ini.</p>'}</section>`
}
const frames={luna:'Luna',koi:'Koi',bloom:'Bloom',plain:'Polos',lime:'Jingga',sky:'Aurora',rose:'Sakura',gold:'Senja'}
function decoration(key){
  return ['luna','koi','bloom'].includes(key)?`<img class="ornament" alt="" aria-hidden="true" src="/anime/frames/${key}.svg">`:''
}
function appearance(){
  return {name:library.name||'',bio:'',avatar:'',banner:'',frame:'lime',...(auth?accountLook:library.look)}
}
function portrait(look,edit=false){
  const photo=(src,alt)=>typeof src==='string'&&src.startsWith('data:image/jpeg;base64,')?
    `<img src="${esc(src)}" alt="${alt}">`:''
  return `<div class="portrait"><div class="coverArt">${photo(look.banner,'Banner')}</div>
    <div class="portraitRow"><div class="avatarRing ${Object.hasOwn(frames,look.frame)?look.frame:'lime'}">
      <span>${photo(look.avatar,'Foto profil')||esc(Array.from(look.name||'P')[0])}</span>${decoration(look.frame)}</div>
      ${edit?'<button data-edit>Edit profil</button>':''}</div>
    <h1>${esc(look.name||'Penonton')}</h1><p>${esc(look.bio)}</p></div>`
}
async function preparePhoto(file,kind){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10000000)throw Error()
  const image=await createImageBitmap(file)
  try{
    const canvas=document.createElement('canvas'),avatar=kind==='avatar'
    canvas.width=avatar?320:1080
    canvas.height=avatar?320:360
    const scale=Math.max(canvas.width/image.width,canvas.height/image.height)
    const w=image.width*scale,h=image.height*scale
    canvas.getContext('2d').drawImage(image,(canvas.width-w)/2,(canvas.height-h)/2,w,h)
    for(const quality of [.88,.75,.58,.4]){
      const url=canvas.toDataURL('image/jpeg',quality)
      if(url.length<=(avatar?90000:300000))return url
    }
    throw Error()
  }finally{image.close()}
}
function editProfile(){
  const draft=appearance()
  const dialog=document.createElement('dialog')
  dialog.className='editor'
  dialog.innerHTML=`<form><div class="heading"><h2>Edit profil</h2><button type="button" data-close>Batal</button></div>
    ${auth?'<small>Perubahan profil berlaku di semua aplikasi Mution yang terhubung ke Mution ID.</small>':''}<div id="preview"></div><div class="uploads">${['avatar','banner'].map(k=>`<div><label>${k==='avatar'?'Pilih foto':'Pilih banner'}
    <input type="file" data-image="${k}" accept="image/jpeg,image/png,image/webp"></label>
    <button type="button" data-remove="${k}">Hapus</button></div>`).join('')}</div>
    <small>JPG, PNG, WebP · Maks. 10 MB · Banner 3:1</small>
    <label>Nama panggilan<input name="nickname" maxlength="20" required value="${esc(draft.name)}" placeholder="Nama kamu"></label>
    <label>Bio<textarea maxlength="160" rows="3" placeholder="Ceritakan sedikit tentang kamu">${esc(draft.bio)}</textarea></label>
    <fieldset><legend>Bingkai foto</legend>${Object.entries(frames).map(([key,label])=>`<label><input type="radio" name="frame" value="${key}" ${draft.frame===key?'checked':''}><i class="${key}">${decoration(key)}</i>${label}</label>`).join('')}</fieldset>
    <p role="alert"></p><button class="primary" type="submit">Simpan profil</button></form>`
  document.body.append(dialog)
  const form=dialog.querySelector('form'),submit=form.querySelector('[type=submit]'),error=form.querySelector('[role=alert]')
  const preview=()=>{
    draft.name=form.elements.nickname.value.trim()
    draft.bio=form.querySelector('textarea').value.trim()
    draft.frame=form.elements.frame.value
    form.querySelector('#preview').innerHTML=portrait(draft)
    for(const b of form.querySelectorAll('[data-remove]'))b.hidden=!draft[b.dataset.remove]
  }
  dialog.onclose=()=>dialog.remove()
  controller.signal.addEventListener('abort',()=>dialog.close(),{once:true})
  form.querySelector('[data-close]').onclick=()=>dialog.close()
  form.oninput=preview
  for(const b of form.querySelectorAll('[data-remove]'))b.onclick=()=>{draft[b.dataset.remove]='';preview()}
  form.onchange=async e=>{
    const input=e.target,key=input.dataset.image,file=input.files?.[0]
    if(!key||!file)return
    error.textContent=''
    submit.disabled=true
    try{draft[key]=await preparePhoto(file,key);preview()}
    catch{error.textContent='Gambar tidak bisa dibaca. Pilih JPG, PNG atau WebP hingga 10 MB.'}
    finally{input.value='';submit.disabled=false}
  }
  form.onsubmit=async e=>{
    e.preventDefault()
    preview()
    if(!draft.name){error.textContent='Masukkan nama panggilan.';return}
    if(submit.disabled)return
    submit.disabled=true
    try{
      if(auth){await post('profile',{look:draft});accountLook=draft}
      else{
        localStorage.setItem(storageKey,JSON.stringify({...library,look:draft}))
        library.look=draft
      }
      if(dialog.open){dialog.close();render();toast('Profil tersimpan')}
    }catch{error.textContent='Profil belum tersimpan. Coba lagi.';submit.disabled=false}
  }
  preview()
  dialog.showModal()
}
function profile(){
  const counts=new Map()
  let done=0
  for(const p of library.progress.filter(activeProgress)){
    if(p.done)done++
    for(const genre of arr(p.genres))counts.set(genre,(counts.get(genre)||0)+1)
  }
  const top=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>esc(x[0]))

  const rows=[['friends','Teman','friends'],['leaderboard','Peringkat','trophy'],['wrapped','Mution Wrapped','wrapped'],['settings','Pengaturan','settings']]
  return `<section class="socialProfile">${portrait(appearance(),true)}
    ${auth?'<a class="accountStatus" href="#settings">Mution ID '+icon('arrow')+'</a>':'<button class="accountStatus" data-link-wa>Tautkan WhatsApp '+icon('arrow')+'</button>'}
    ${top.length?`<div class="genreRow">${top.map(g=>`<span>${g}</span>`).join('')}</div>`:''}
    <div class="socialCounts"><span><b>${done}</b>Episode selesai</span><span><b id="followers">${auth?'—':0}</b>Pengikut</span><a href="#friends"><b id="following">${auth?'—':0}</b>Mengikuti</a></div>
    <div class="watchProgress">${levelBox(Math.floor((auth?accountWatchMs:library.guestWatchMs||0)/60000))}
    <div class="timeRow">${icon('clock')} Waktu tonton <strong id="watchTime">${watchLabel()}</strong></div></div>
    <div class="profileMenu">${rows.map(([route,name,symbol])=>`<a href="#${route}">${icon(symbol)}<span>${name}</span>${icon('arrow')}</a>`).join('')}</div>
    ${auth?'<div id="friendPreview"></div>':''}</section>`
}
function profilePage(title,body){
  return `<section class="profilePage"><a class="back" href="#profile">${icon('back')} Profil</a><h1>${title}</h1>${body}</section>`
}
function settingsPage(){
  const options=[['discover','Tampilkan profil','Di komunitas, komentar, dan peringkat'],['activity','Bagikan aktivitas','Pengikut bisa melihat judul yang sedang kamu tonton']]
  return profilePage('Pengaturan',`${accountPanel()}
    <section class="prefGroup"><h2>Pemutar</h2>
      <label><span>Lanjut otomatis<small>Putar episode berikutnya setelah video selesai</small></span><input type="checkbox" id="auto" ${library.auto!==false?'checked':''}></label>
    </section>
    ${auth?`<section class="prefGroup">${publicPanel()}
      <div id="socialPrefs">${options.map(([id,name,description])=>`<label><span>${name}<small>${description}</small></span><input type="checkbox" data-pref="${id}" ${preferences[id]?'checked':''}></label>`).join('')}</div>
      ${publicId?'':'<small>Pilihan berbagi berlaku setelah tautan profil diaktifkan.</small>'}
    </section><button data-logout>Keluar dari semua aplikasi Mution</button>`:''}`)
}
function mark(seconds,done=false){
  if(!episode||!Number.isFinite(seconds))return
  const {id,genres}=episode
  const prev=library.progress.find(p=>p.id===id)
  if(!done&&seconds===0&&prev?.at&&!$('#screen video')?.readyState)return
  const record={id,genres,done:done||!!prev?.done,at:done?0:Math.floor(seconds)}
  const duration=$('#screen video')?.duration
  record.duration=Number.isFinite(duration)?duration:prev?.duration
  record.month=prev?.month||(done&&!prev?.done?new Date(Date.now()+7*3600000).toISOString().slice(0,7):undefined)
  if(record.month)record.show=episode.title
  record.updated=Date.now()
  if(resumeKey){
    try{localStorage.setItem(resumeKey,JSON.stringify({record,recent:library.recent.find(a=>a.resume===id)}))}catch{}
  }
  library.progress=[record,...library.progress.filter(p=>p.id!==id)].slice(0,600)
  save()
}
function complete(){
  mark(0,true)
  const active=$('.episodes [aria-current]')
  active?.classList?.add('finished')
  if(episode.next&&(!$('#screen video')||library.auto!==false)&&(!party||party.host))goEpisode(episode.next)
  else toast('Episode selesai')
}
function smartPlayer(){
  const v=$('#screen video')
  const pos=library.progress.find(p=>p.id===episode.id)?.at||0
  const tools=$('#tools')
  tools.innerHTML=`<small>${v?'Posisi tersimpan otomatis · Ketuk dua kali untuk ±10 detik':pos?'Posisi terakhir '+clock(pos)+' · Server eksternal tanpa EXP':'Server eksternal · Waktu tonton dan EXP tidak dihitung'}</small>
    <div class="toolrow">${episode.next&&v&&(!party||party.host)?`<label><input type="checkbox" id="auto" ${library.auto!==false?'checked':''}> Lanjut otomatis</label>`:''}
    <button data-finish>${episode.next&&!v&&(!party||party.host)?'Selesai & lanjut →':'Tandai selesai'}</button></div>`
  if(!v)return
  let last=0,tap=0,side=0
  v.onloadedmetadata=()=>{
    if((!party||party.host)&&pos>0&&pos<v.duration){
      v.currentTime=pos
      toast('Lanjut dari '+clock(pos))
    }
    if(autoplay===episode.id&&(!party||party.host)){autoplay='';v.play().catch(()=>toast('Tekan Play untuk mulai'))}
  }
  v.onpointerup=e=>{
    const box=v.getBoundingClientRect()
    if(e.clientY>box.bottom-44)return
    const dir=e.clientX<box.left+box.width/2?-1:1
    if(dir===side&&Date.now()-tap<330&&Number.isFinite(v.duration)){
      v.currentTime=Math.max(0,Math.min(v.duration,v.currentTime+dir*10))
      toast(dir<0?'−10 detik':'+10 detik')
      tap=0
    }else{tap=Date.now();side=dir}
  }
  v.ontimeupdate=()=>{
    if(!v.paused&&Date.now()-last>10000){last=Date.now();mark(v.currentTime)}
  }
  v.onpause=()=>{if(!v.ended&&v.currentTime)mark(v.currentTime);sendPlayback()}
  v.onplay=()=>{delete v.dataset.finished;sendPlayback()}
  v.onseeked=()=>{if(!v.ended)mark(v.currentTime);sendPlayback()}
  v.onended=complete
}
let autoplay=''
function flush(){
  const v=$('#screen video')
  if(v){
    v.stopViewing?.()
    v.releaseCinema?.()
    if(!v.ended&&v.currentTime&&!v.dataset.finished)mark(v.currentTime)
    v.onwaiting=v.onplaying=v.onerror=v.onloadeddata=v.onpause=v.onended=v.ontimeupdate=v.onplay=v.onseeked=v.onloadedmetadata=null
  }
}
document.addEventListener('visibilitychange',()=>{
  const v=$('#screen video')
  if(document.hidden&&v&&!v.ended&&v.currentTime&&!v.dataset.finished)mark(v.currentTime)
})
window.addEventListener('pagehide',()=>{
  const v=$('#screen video')
  if(v&&!v.ended&&v.currentTime&&!v.dataset.finished)mark(v.currentTime)
})

const roomCall=(action,extra={})=>post('party',{action,device:deviceKey,room:party?.room,name:appearance().name||'Tamu '+deviceKey.slice(0,4),...extra})
function hostUpdate(state){
  const active=party
  const title=episode?.title
  const send=()=>roomCall('sync',{...state,title,room:active.room})
  active.pending=(active.pending||Promise.resolve()).then(send,send)
  return active.pending
}
function goEpisode(id){
  if(party&&!party.host)return toast('Episode dipilih oleh host')
  autoplay=id
  if(party){
    const active=party
    active.changing=true
    hostUpdate({episode:id,position:null,playing:false}).then(()=>{
      if(party===active)location.replace(link('party',{id,room:party.room}))
    }).catch(()=>{active.changing=false;toast('Gagal mengganti episode')})
  }else location.hash=link('watch',{id})
}
function playbackState(){
  const v=$('#screen video')
  const ready=v&&!v.error&&v.readyState>=1
  return {episode:episode.id,position:ready?v.currentTime:null,playing:!!ready&&!v.paused&&!v.dataset.waiting}
}
function sendPlayback(){
  if(!party?.host||!episode||party.changing)return
  hostUpdate(playbackState()).catch(()=>{})
}
function followHost(v,data){
  const unlock=$('#unlock')
  if(!v||v.error||v.readyState<1||data.position==null||data.host)return
  if(Math.abs(v.currentTime-data.position)>(data.playing?1.2:0.25))v.currentTime=data.position
  if(!data.playing){
    unlock.hidden=true
    if(!v.paused)v.pause()
    return
  }
  if(!v.paused){unlock.hidden=true;return}
  if(!unlock.hidden||v.dataset.starting)return
  v.dataset.starting='1'
  const start=async()=>{
    try{
      await v.play()
    }catch(e){
      if(e.name!=='NotAllowedError'||v!==$('#screen video')||!party?.playing)return
      v.muted=true
      try{await v.play();toast('Video dimulai tanpa suara. Aktifkan audio di pemutar.')}
      catch{
        if(v!==$('#screen video')||!party?.playing)return
        unlock.hidden=false
        unlock.onclick=()=>{
          unlock.hidden=true
          v.muted=false
          followHost(v,party)
        }
      }
    }finally{delete v.dataset.starting}
  }
  start()
}
function partyBox(){
  if(!party)return '<div class="partyChoice"><button class="partyStart" data-create>＋ Buat Mution Party</button><label><input type="checkbox" id="listed"> Tampilkan di ruangan publik</label></div>'
  return `<section class="party"><div class="heading"><h2>Obrolan · ${party.listed?'Publik':'Privat'}</h2><small id="count"></small></div>
    <small id="people"></small><div id="chat"><div aria-live="polite"></div></div>
    <form id="message"><input required maxlength="220" placeholder="Tulis pesan…" aria-label="Pesan"><button>Kirim</button></form>
    </section>`
}
function drawParty(data){
  const chat=$('#chat>div')
  if(!chat)return
  $('#count').textContent=data.people.length+' online'
  $('#people').textContent=data.people.map(p=>p.name+(p.host?' (host)':'')).join(', ')
  const v=$('#screen video')
  if(!v?.error)$('#roomStatus').textContent=!v?'Server eksternal · Play dan jeda manual':
    party.host?'Kamu mengontrol pemutaran':data.position==null?'Menunggu host memilih server sinkron':
    data.playing?'Mengikuti host':'Dijeda oleh host'
  const html=data.chat.map(m=>m.kind==='join'
    ?`<p class="joined">${esc(m.name)} telah bergabung ke Mution Party</p>`
    :`<p><b>${esc(m.name)}</b> ${esc(m.text)}</p>`).join('')
  if(chat.dataset.last!==html){
    chat.innerHTML=html||'<p class="firstChat">Mulai obrolan pertama</p>'
    chat.scrollTop=chat.scrollHeight
    chat.dataset.last=html
  }
  Object.assign(party,{position:data.position,playing:data.playing})
  followHost(v,data)
}
function monitorRoom(){
  const room=party,signal=controller.signal
  const update=data=>{
    if(signal.aborted||party!==room||room.changing)return
    if(data.episode!==episode.id){
      autoplay=''
      location.replace(link('party',{id:data.episode,room:room.room}))
    }else drawParty(data)
  }
  drawParty(room)
  $('#message').onsubmit=async e=>{
    e.preventDefault()
    const input=$('#message input'),text=input.value.trim()
    if(!text)return
    input.value=''
    try{update(await roomCall('chat',{text}))}
    catch{input.value=text;toast('Pesan belum terkirim. Coba lagi.')}
  }
  async function poll(){
    if(signal.aborted)return
    try{
      if(!document.hidden&&!room.changing){
        update(await (room.host?hostUpdate(playbackState()):roomCall('poll')))

      }
    }catch(e){
      if(!signal.aborted&&e.message==='404'){
        party=null
        toast('Ruangan sudah berakhir')
        location.replace(link('watch',{id:episode.id}))
        return
      }
      if(!signal.aborted)$('#roomStatus').textContent='Menyambung ulang…'
    }
    if(!signal.aborted)setTimeout(poll,room.host?2500:900)
  }
  setTimeout(poll,900)
}
async function partyAction(d,b){
  if('create'in d){
    b.disabled=true
    try{
      const id=episode.id
      const {room}=await roomCall('create',{episode:id,title:episode.title,listed:$('#listed').checked})
      if(id===episode?.id)location.hash=link('party',{room,id})
    }catch{toast('Ruangan belum bisa dibuat');b.disabled=false}
  }
  if('share'in d){
    const code=party.room
    try{await navigator.clipboard.writeText(code);toast('Kode disalin')}
    catch{prompt('Salin kode ruangan',code)}
  }
  if('leave'in d){
    try{
      await roomCall(party.host?'end':'leave')
      party=null
      location.replace(link('watch',{id:episode.id}))
    }catch{toast('Coba lagi')}
  }
}

let searchTimer,searchRequest
function hideSearch(){
  clearTimeout(searchTimer)
  searchRequest?.abort()
  $('#suggest').hidden=true
}
function suggest(){
  hideSearch()
  const box=$('#suggest'),q=$('header input').value.trim()
  if(!q){
    box.innerHTML=library.queries.length?'<button data-forget>Hapus pencarian</button>'+library.queries.map(s=>`<a href="${link('explore',{q:s})}">${esc(s)}</a>`).join(''):''
    box.hidden=!library.queries.length
    return
  }
  if(cinema||q.length<2)return
  searchTimer=setTimeout(async()=>{
    const request=searchRequest=new AbortController()
    try{
      const res=await fetch(root+'/api?path=search&q='+encodeURIComponent(q),{signal:request.signal})
      const items=clean((await res.json()).data).slice(0,5)
      if(request.signal.aborted)return
      box.innerHTML=items.map(a=>`<a href="${routeOf(a)}">${img(cover(a))}${esc(title(a))}</a>`).join('')+`<a href="${link('explore',{q})}">Cari “${esc(q)}” →</a>`
      box.hidden=false
    }catch{}
  },400)
}
$('header input').oninput=$('header input').onfocus=suggest
document.addEventListener('click',e=>{
  if(e.target.closest('[data-forget]')){library.queries=[];save()}
  if(!e.target.closest('header form'))hideSearch()
})
function rememberQuery(q){
  if(q&&q!==library.queries[0]){
    library.queries=[q,...library.queries.filter(s=>s!==q)].slice(0,8)
    save()
  }
}


$('form').onsubmit=e=>{
  e.preventDefault()
  const q=$('input').value.trim()
  if(q){hideSearch();$('input').blur();location.hash=link('explore',{q})}
}
let navCount=0
async function render(){
  flush()
  hideSearch()
  controller?.abort()
  episode=null
  const previous=party
  party=null
  const active=controller=new AbortController()
  const [route,query]=location.hash.slice(1).split('?')
  const p=new URLSearchParams(query)
  let id=slug(p.get('id'))
  if(drama&&['detail','watch'].includes(route)&&/^\d+(-\d+)?$/.test(id)){
    location.replace('#home')
    return
  }
  const room=route==='party'&&/^[A-Z0-9]{4}$/.test(p.get('room'))?p.get('room'):''
  document.body.classList.toggle('inRoom',!!room)
  $('header').hidden=!!route&&!Object.hasOwn(menu,route)
  if(previous && previous.room!==room)post('party',{device:deviceKey,action:'leave',room:previous.room}).catch(()=>{})
  const tab=['viewer','wrapped','settings','friends'].includes(route)?'profile':Object.hasOwn(menu,route)?route:'home'
  $('input').value=(p.get('q')||'').slice(0,100)
  rememberQuery($('input').value)
  $('nav').innerHTML=Object.entries(menu).map(([key,name])=>`<a ${key===tab?'aria-current="page"':''} href="#${key}">${icon(key)}${name}</a>`).join('')
  document.title=(route==='wrapped'?'Mution Wrapped':route==='settings'?'Pengaturan':menu[tab]||brand)+' · '+brand
  const shape=room||route==='watch'?'video':route==='detail'?'detail':tab
  main.innerHTML=`<div class="skeleton sk-${shape}" role="status" aria-label="Memuat">${'<i></i>'.repeat(7)}</div>`
  const animeStart=!cinema&&!drama&&(!route||route==='home')
  if(animeStart){main.innerHTML=animeShell();$('#join').onsubmit=joinRoom}
  window.scrollTo(0,0)
  try{
    if(room){
      const data=await roomCall('poll',{room})
      if(active.signal.aborted)return
      party={...data,room}
      id=data.episode
    }
    const body=await (route==='wrapped'?profilePage('Wrapped',wrappedCard()):route==='settings'?settingsPage():route==='rooms'?roomList():route==='friends'?friends():route==='viewer'?viewer(id):tab==='profile'?profile():(room||route==='watch')&&id?watch(id):route==='detail'&&id?detail(id):
      tab==='explore'?explore(p):(route==='schedule'||route==='categories')?schedule(p):route==='leaderboard'?leaderboard():tab==='library'?collection(p):home())
    if(active.signal.aborted)return
    if(animeStart&&($('#join input')?.value||document.activeElement===$('#join input'))){
      const next=document.createElement('template')
      next.innerHTML=body
      next.content.querySelector('.invite')?.replaceWith($('#join').closest('.invite'))
      main.replaceChildren(next.content)
    }else main.innerHTML=body
    if($('#discussion'))discussion(id)
    if($('#friendPreview'))socialPreview()
    if($('#join'))$('#join').onsubmit=joinRoom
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
    if(party)monitorRoom()
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      main.animate([{opacity:.6,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'})
      main.querySelectorAll('.grid .card:nth-child(-n+9)').forEach((el,i)=>el.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:240,delay:i*22,fill:'backwards',easing:'ease-out'}))
    }
    const hero=$('.hero')
    if(hero){
      const sync=()=>document.querySelectorAll('[data-slide]').forEach((el,i)=>el.toggleAttribute('aria-current',i===Math.round(hero.scrollLeft/hero.clientWidth)))
      hero.onscroll=sync
      sync()
    }
    $('.chips [aria-current]')?.scrollIntoView({block:'nearest',inline:'center'})
    if($('[data-more]')&&$('.synopsis').scrollHeight<=$('.synopsis').clientHeight)$('[data-more]').remove()
  }catch(error){
    if(active.signal.aborted)return
    if(cinema&&error.filmbox){
      const home=!route||route==='home'
      main.innerHTML=(home?shortcuts()+joinPanel()+shelf('Lanjut nonton',library.recent,'#library'):back)+
        '<div class="empty"><p>'+esc(error.message)+'</p><button class="primary" data-retry>Coba lagi</button></div>'
      if(home)$('#join').onsubmit=joinRoom
      return
    }
    if(drama&&error.retryIn){
      const reset=new Date(Date.now()+error.retryIn*1000).toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit'})
      main.innerHTML=back+'<div class="empty"><h2>Kuota Melolo habis</h2><p>Coba lagi sekitar pukul '+reset+' WIB.</p><button class="primary" data-retry>Coba lagi</button></div>'
      return
    }
    if(drama&&route==='watch'){main.innerHTML=back+'<p class="empty">Episode tidak tersedia. Coba lagi nanti.</p><button class="primary" data-retry>Coba lagi</button>';return}
    if(room && error.message==='404'){
      main.innerHTML='<div class="empty"><h2>Ruangan tidak tersedia</h2><p>Kode salah, ruangan penuh, atau sudah berakhir.</p><a href="#home">Ke beranda</a></div>'
      return
    }
    if(animeStart){
      const note=main.querySelector('[role=status]')
      if(note)note.outerHTML='<div class="rankNote" role="status">Sumber anime sedang bermasalah.'+(storedHome()?' Katalog terakhir ditampilkan.':'')+'<button data-retry>Coba lagi</button></div>'
      return
    }
    if(!route||route==='home'){main.innerHTML=shortcuts()+joinPanel()+'<button data-retry>Muat ulang katalog</button>';$('#join').onsubmit=joinRoom;return}
    main.innerHTML=`<div class="empty"><h2>Gagal memuat halaman</h2><p>Cek koneksi atau coba lagi nanti.</p><button class="primary" data-retry>Coba lagi</button><p><a href="#home">Ke beranda</a></p></div>`
  }
}
main.onchange=e=>{
  const pref=e.target.dataset.pref
  if(pref&&Object.hasOwn(preferences,pref)){
    const input=e.target
    input.disabled=true
    post('community',{action:'settings',id:pref,on:input.checked}).then(()=>{
      preferences[pref]=input.checked
      shareActivity=!!publicId&&preferences.activity
    }).catch(()=>{input.checked=!input.checked;toast('Pengaturan gagal disimpan')})
      .finally(()=>{input.disabled=false})
    return
  }
  if(e.target.id==='month'){$('.wrapped').outerHTML=wrappedCard(e.target.value);return}
  if(e.target.id==='auto'){library.auto=e.target.checked;save()}
  if(e.target.matches('select'))location.hash=link('explore',{genre:e.target.value})
}
main.onclick=async e=>{
  const watchLink=e.target.closest('a[href^="#watch?"]')
  if(watchLink&&party){
    e.preventDefault()
    const target=new URLSearchParams(watchLink.hash.split('?')[1]).get('id')
    if(target!==episode.id)goEpisode(target)
    return
  }
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset
  if(d.follow)return changeFollow(b)
  if('edit'in d)return editProfile()
  if(d.wrapped)return shareText(monthly(d.wrapped).text)
  if('publicShare'in d)return shareText(location.origin+location.pathname+link('viewer',{id:publicId}))
  if(d.publish){
    b.disabled=true
    post('profile',{publish:d.publish==='on'}).then(result=>{
      publicId=result.publicId
      if(publicId){
        preferences.discover=result.discover
        preferences.activity=result.activity
      }
      shareActivity=!!publicId&&preferences.activity
      if($('.sharing'))render()
      toast(publicId?'Tautan profil aktif':'Tautan dinonaktifkan')
    }).catch(()=>{b.disabled=false;toast('Gagal memperbarui tautan')})
    return
  }
  if('linkWa'in d)return linkWhatsApp()
  if('importGuest'in d)return importGuest(b)
  if('logout'in d){
    b.disabled=true
    try{
      await timeSync
      await account('logout')
      try{
        for(const scope of ['anime','drama','cinema','drakor'])sessionStorage.removeItem(scope+'-profile')
        if(resumeKey)localStorage.removeItem(resumeKey)
      }catch{}
      location.reload()
    }catch{b.disabled=false;toast('Gagal keluar. Coba lagi.')}
    return
  }
  if('finish'in d){
    const v=$('#screen video')
    if(v){v.pause();v.dataset.finished="1"}
    complete()
    return
  }
  if('create'in d||'share'in d||'leave'in d)return partyAction(d,b)
  if('retry'in d)render()
  if('clear'in d){
    if(b.textContent==='Hapus riwayat'){b.textContent='Hapus riwayat dan rekap? Waktu tonton tetap tersimpan. Ketuk lagi';return}
    library.recent=library.recent.filter(a=>!activeTitle(a))
    library.progress=library.progress.filter(p=>!activeProgress(p))
    if(resumeKey)try{localStorage.removeItem(resumeKey)}catch{}
    save()
    render()
  }
  if('back'in d)navCount?history.back():location.hash='home'
  if('server'in d)play(+d.server)
  if('slide'in d)$('.hero').scrollTo({left:+d.slide*$('.hero').clientWidth,behavior:'smooth'})
  if('more'in d)b.textContent=$('.synopsis').classList.toggle('full')?'Ringkas':'Baca selengkapnya'
  if('sort'in d)$('.episodes').append(...[...$('.episodes').children].reverse())
  if(d.list==='saved'||d.list==='liked'){
    const added=toggleList(d.list)
    $('.reactions').innerHTML=animeActions()
    if(d.list==='saved')toast(added?'Masuk ke Koleksi · Disimpan':'Dihapus dari koleksi')
  }
}
window.addEventListener('hashchange',()=>{navCount++;render()})
loadProfile().then(render)

function levelOf(xp){
  return Math.floor((1+Math.sqrt(1+4*xp/15))/2)
}
function levelBox(xp){
  const level=levelOf(xp),floor=15*level*(level-1),goal=level*30
  return `<div id="levelBox"><div><strong>Level ${level}</strong><span>${xp-floor} / ${goal} EXP</span></div>
    <progress value="${xp-floor}" max="${goal}" aria-label="Progres level"></progress>
    <small>${xp} EXP total · 1 EXP per menit aktif</small></div>`
}
function profileLink(id,name){
  return id?`<a href="${link('viewer',{id})}">${esc(name)}</a>`:esc(name)
}
function followButton(id,on){
  return `<button class="follow" data-follow="${esc(id)}" aria-pressed="${on}">${on?'Mengikuti':'Ikuti'}</button>`
}
async function changeFollow(b){
  b.disabled=true
  try{
    const result=await post('community',{action:'follow',id:b.dataset.follow,on:b.getAttribute('aria-pressed')!=='true'})
    if(b.isConnected)render()
    toast(result.following?'Sekarang mengikuti':'Berhenti mengikuti')
  }catch{b.disabled=false;toast('Tidak bisa mengubah daftar teman')}
}
function personRow(p,on){
  return `<div class="person"><span>${esc(Array.from(p.name)[0])}</span><div><strong>${profileLink(p.id,p.name)}</strong>
    <small>Level ${levelOf(p.xp)}</small>
    ${p.watch?`<a class="liveTitle" href="${link('detail',{id:p.watch.series})}">● Menonton ${esc(p.watch.title)}</a>`:''}</div>${followButton(p.id,on)}</div>`
}
async function friends(){
  if(!auth)return back+'<p class="empty">Tautkan WhatsApp di Profil untuk mengikuti teman.</p>'
  const {following,suggestions}=await post('community',{action:'list'})
  const ordered=following.sort((a,b)=>Number(!!b.watch)-Number(!!a.watch))
  return `${back}<div class="heading"><h1>Teman</h1><button data-retry>Perbarui</button></div>
    <div id="friendFeed">${ordered.map(p=>personRow(p,true)).join('')||'<p class="hint">Buka profil publik teman dan ketuk Ikuti.</p>'}</div>
    <h2>Temukan teman</h2>${suggestions.map(p=>personRow(p,false)).join('')||'<p class="hint">Belum ada saran baru.</p>'}`
}
async function socialPreview(){
  const box=$('#friendPreview')
  if(!box)return
  try{
    const data=await post('community',{action:'list'})
    if(!box.isConnected)return
    $('#followers').textContent=data.followers
    $('#following').textContent=data.following.length
    const active=data.following.filter(p=>p.watch)
    box.innerHTML=active.length?'<h2>Sedang menonton</h2>'+active.slice(0,3).map(p=>personRow(p,true)).join(''):''
  }catch{box.textContent='Data teman belum tersedia.'}
}
async function roomList(){
  const res=await fetch(root+'/rooms',{signal:controller.signal})
  if(!res.ok)throw Error()
  const rows=await res.json()
  return `${back}<div class="heading"><h1>Ruangan publik</h1><button data-retry>Perbarui</button></div>
    ${rows.map(r=>`<a class="listedRoom" href="${link('party',{room:r.room})}">${icon('play')}<div><strong>${esc(r.title)}</strong>
    <small>Host · ${esc(r.host)} · ${r.count}/40</small></div><b>Gabung</b></a>`).join('')||
    '<p class="empty">Belum ada ruangan aktif. Buat Mution Party publik dari halaman episode.</p>'}`
}
async function discussion(id){
  const box=$('#discussion')
  box.innerHTML=`<div class="heading"><h2>Komentar episode</h2><button data-refresh>Perbarui</button></div>
    ${auth?`<form><button type="button" hidden data-cancel></button>
    <textarea maxlength="500" required placeholder="Tulis komentar…" aria-label="Komentar"></textarea>
    <div><label><input type="checkbox"> Spoiler</label><button class="primary">Kirim</button></div></form>`:
    '<p>Tautkan WhatsApp di Profil untuk berkomentar.</p>'}<div class="thread"></div>`
  const thread=box.querySelector('.thread'),form=box.querySelector('form')
  const cancel=box.querySelector('[data-cancel]')
  let parent=null,rows=[],request=0
  const call=(action,opts={})=>post('comments',{action,episode:id,...opts})
  const item=c=>`<article><strong>${profileLink(c.profile,c.name)}</strong>
    <small>${new Date(c.at).toLocaleString('id-ID',{dateStyle:'short',timeStyle:'short'})}</small>
    ${c.spoiler?`<details><summary>Lihat spoiler</summary><p>${esc(c.text)}</p></details>`:`<p>${esc(c.text)}</p>`}
    <button data-heart="${c.id}" aria-pressed="${c.liked}">${c.liked?'♥':'♡'} ${c.likes}</button>
    ${!c.parent?`<button data-reply="${c.id}">Balas</button>`:''}
    ${c.mine?`<button data-delete="${c.id}">Hapus</button>`:''}</article>`
  async function refresh(){
    const ticket=++request
    try{
      const list=await call('list')
      if(ticket!==request||!box.isConnected)return
      rows=list
      const ids=new Set(rows.map(c=>c.id))
      thread.innerHTML=rows.filter(c=>!ids.has(c.parent)).map(c=>item(c)+
        `<div class="replies">${rows.filter(r=>r.parent===c.id).reverse().map(item).join('')}</div>`).join('')||'<p class="hint">Belum ada komentar.</p>'
    }catch{thread.textContent='Komentar belum bisa dimuat.'}
  }
  if(form)form.onsubmit=async e=>{
    e.preventDefault()
    const send=form.querySelector('.primary')
    if(send.disabled)return
    send.disabled=true
    try{
      await call('write',{parent,text:form.querySelector('textarea').value,spoiler:form.querySelector('input').checked})
      form.reset();parent=null;cancel.hidden=true
      await refresh()
    }catch(e){toast(e.message==='429'?'Tunggu sebentar sebelum mengirim lagi':'Komentar belum terkirim')}
    finally{send.disabled=false}
  }
  box.onclick=async e=>{
    const b=e.target.closest('button')
    if(!b||b.type==='submit'&&b.form)return
    const d=b.dataset
    if('refresh'in d)return refresh()
    if(!auth)return toast('Tautkan WhatsApp di Profil')
    if('cancel'in d){parent=null;cancel.hidden=true;return}
    if(d.reply){
      parent=d.reply
      cancel.textContent='Membalas '+rows.find(c=>c.id===parent).name+' ×'
      cancel.hidden=false
      form.querySelector('textarea').focus()
      return
    }
    b.disabled=true
    try{
      if(d.heart)await call('like',{id:d.heart,on:b.getAttribute('aria-pressed')!=='true'})
      if(d.delete&&confirm('Hapus komentar ini?'))await call('delete',{id:d.delete})
      await refresh()
    }catch{toast('Coba lagi')}
    finally{b.disabled=false}
  }
  await refresh()
}
function localCollection(key=storageKey){
  try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
}
function accountPanel(){
  if(!auth)return '<div class="waPanel"><strong>Mution ID</strong><small>Mode tamu · Tautkan akun untuk menyimpan progres.</small><button class="primary" data-link-wa>Tautkan WhatsApp</button></div>'
  const pending=guestMs>0||['anime','drama','cinema','drakor'].some(scope=>{
    const local=localCollection('sea-'+scope+'-v1')
    return ['saved','liked','recent','progress'].some(k=>arr(local[k]).length)||local.look&&!accountLook
  })
  return '<div class="waPanel"><strong>Mution ID</strong><small>'+(broken?'Muat ulang untuk sinkronisasi':'WhatsApp terhubung')+(phoneTail?' · •••• '+esc(phoneTail):'')+'</small>'+
    '<button data-link-wa>Verifikasi ulang atau ganti akun</button>'+
    (pending?'<button data-import-guest>Gabungkan data tamu'+(guestMs>=1000?' · '+durationLabel(Math.floor(guestMs/1000)):'')+'</button>':'')+'</div>'
}
function linkWhatsApp(){
  const dialog=document.createElement('dialog')
  dialog.className='editor waEditor'
  dialog.innerHTML='<form><div class="heading"><h2>Tautkan WhatsApp</h2><button type="button" data-close>Batal</button></div><p>Masuk ke Mution ID untuk menghubungkan semua aplikasi Mution di browser ini.</p><label>Nomor WhatsApp<input name="phone" type="tel" autocomplete="tel" maxlength="20" placeholder="08… atau +62…" required></label><label hidden>Kode WhatsApp<input name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" placeholder="6 digit" disabled required></label><p role="alert"></p><button class="primary" type="submit">Kirim kode</button><button hidden type="button" data-change>Ubah nomor atau kirim ulang</button></form>'
  document.body.append(dialog)
  const form=dialog.querySelector('form'),phone=form.elements.phone,code=form.elements.code
  const send=form.querySelector('[type=submit]'),error=form.querySelector('[role=alert]'),change=form.querySelector('[data-change]')
  let challenge=''
  dialog.onclose=()=>dialog.remove()
  form.querySelector('[data-close]').onclick=()=>dialog.close()
  function stage(value){
    challenge=value
    code.value=''
    code.disabled=code.parentElement.hidden=change.hidden=!value
    phone.readOnly=!!value
    error.textContent=''
    send.textContent=value?'Verifikasi & masuk':'Kirim kode'
    form.querySelector('p').textContent=value?'Masukkan kode dari bot. Berlaku 5 menit.':'Gunakan nomor WhatsApp milikmu.'
    if(value)code.focus()
    else phone.focus()
  }
  change.onclick=()=>stage('')
  form.onsubmit=async e=>{
    e.preventDefault()
    if(send.disabled)return
    send.disabled=change.disabled=true
    error.textContent=''
    try{
      if(!challenge){
        const result=await account('send',{phone:phone.value})
        if(dialog.open)stage(result.challenge)
      }else{
        await timeSync
        await account('verify',{challenge,code:code.value})
        location.reload()
      }
    }catch(err){error.textContent=err.message||'Coba lagi nanti.'}
    finally{send.disabled=change.disabled=false}
  }
  dialog.showModal()
}
function combineLibrary(remote,guest){
  const result={...remote}
  for(const key of ['progress','saved','liked','recent']){
    const unique=new Map()
    for(const row of [...arr(remote[key]),...arr(guest[key])]){
      const id=slug(key==='progress'?row?.id:row?.slug)
      if(!id)continue
      if(!unique.has(id)||key==='progress'&&Number(row.updated||0)>Number(unique.get(id).updated||0))unique.set(id,row)
    }
    const limit=key==='progress'?600:150
    if(unique.size>limit)throw Error('Koleksi melebihi kapasitas. Kurangi isi koleksi lalu coba lagi.')
    result[key]=[...unique.values()]
  }
  return result
}
async function importGuest(button){
  if(!confirm('Gabungkan waktu, koleksi, suka, dan riwayat tamu semua aplikasi Mution di perangkat ini ke Mution ID yang aktif? Data yang dipindahkan akan dihapus dari profil tamu.'))return
  button.disabled=true
  try{
    await timeSync
    if(syncing||broken)throw Error('sync')
    for(const scope of [subject,...['anime','drama','cinema','drakor'].filter(x=>x!==subject)]){
      const key='sea-'+scope+'-v1',local=localCollection(key)
      if(!Object.keys(local).length)continue
      const remote=await post('profile',{},'/'+scope)
      const data=combineLibrary(remote.data||{},local)
      const saved=await post('profile',{data,version:remote.version},'/'+scope)
      if(scope===subject){version=saved.version;library=data}
      if(local.look&&!remote.look)await post('profile',{look:local.look},'/'+scope)
      for(const field of ['progress','saved','recent','liked','look','guestWatchMs'])delete local[field]
      localStorage.setItem(key,JSON.stringify(local))
    }
    await account('merge')
    location.reload()
  }catch(err){button.disabled=false;toast(err.message.startsWith('Koleksi')?err.message:'Belum selesai. Muat ulang dan coba lagi.')}
}
