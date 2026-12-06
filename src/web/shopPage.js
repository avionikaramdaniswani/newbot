const games = {
  ml: { name: 'Mobile Legends', currency: 'Diamond', mark: 'ML', tint: '#e7e1fb', packs: [86, 172, 257, 344] },
  ff: { name: 'Free Fire', currency: 'Diamond', mark: 'FF', tint: '#ffe5d2', packs: [70, 140, 355, 720] },
  pubg: { name: 'PUBG Mobile', currency: 'UC', mark: 'PUBG', tint: '#e1eee0', packs: [60, 325, 660, 1800] }
}

export function shopPage(selected, query, flashSales = []) {
  const game = typeof selected === 'string' && Object.hasOwn(games, selected) ? games[selected] : null
  const search = typeof query === 'string' ? query.trim().slice(0, 80) : ''
  const escape = value => String(value).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const escapedSearch = escape(search)
  const matches = Object.entries(games).filter(([, item]) =>
    (item.name + ' ' + item.currency).toLowerCase().includes(search.toLowerCase()))
  const amount = new Intl.NumberFormat('id-ID')
  return `<!doctype html>
<html lang="id">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SeaBot Shop</title>
<style>
*{box-sizing:border-box}
:root{--ink:#302923;--muted:#70655c;--line:#eae2da;--orange:#a34218;--page:510px}
body{margin:0;background:#f6f3ef;color:var(--ink);font:15px/1.45 "Inter","Segoe UI",sans-serif}
header,main,.bottom-nav{max-width:var(--page);margin:auto;background:white}
header div{padding:18px 20px 10px}
header a{display:inline-flex;gap:9px;align-items:center;font-weight:800;font-size:20px;letter-spacing:-.045em}
.brand{display:grid;place-items:center;background:#ffb084;color:#53260e;width:32px;height:32px;border-radius:10px 10px 10px 3px;font:italic 800 24px Georgia,serif}
a{color:inherit;text-decoration:none}
main{min-height:100vh;padding:6px 20px calc(90px + env(safe-area-inset-bottom))}
h1,h2,p{margin:0}
h1{font-size:32px;letter-spacing:-.05em}h2{font-size:20px;letter-spacing:-.045em;margin-bottom:12px}
p,small{color:var(--muted)}
.search{display:flex;align-items:center;border:1px solid var(--line);background:#faf8f5;border-radius:14px;padding:3px 4px 3px 14px;margin-bottom:14px}
input,button{font:inherit}input{flex:1;min-width:0;border:0;background:transparent;padding:8px 0}
button{background:#ffe0ca;color:#773516;border:0;border-radius:10px;padding:8px 16px;font-size:13px;font-weight:700;cursor:pointer}
.banner-carousel,.featured{display:grid;grid-auto-flow:column;overflow-x:auto;scroll-snap-type:x mandatory}
.banner-carousel{grid-auto-columns:100%;border-radius:15px;overflow-y:hidden}
.hero-image{display:block;width:100%;aspect-ratio:2.45;object-fit:cover;scroll-snap-align:start}
.section,#game,.info{margin-top:25px;scroll-margin-block:16px 85px}
.featured{grid-auto-columns:min(74%,245px);gap:10px;padding-bottom:5px}
.featured .pack{scroll-snap-align:start;background:#fff6ee;border:1px solid #f4dac6;overflow-wrap:anywhere}
.pack{padding:14px;border-radius:12px;border:1px solid var(--line)}
.pack strong,.pack small{display:block}.sale-price{color:var(--orange);font-size:22px;letter-spacing:-.045em;margin-top:8px}
code{display:block;padding-top:9px;margin-top:10px;border-top:1px dashed #e7cbb7;font-size:12px}
.empty{padding:12px 15px;border-left:3px solid #fab68d;background:#fff8f2;font-size:14px}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.grid>p{grid-column:1/-1}
.card{min-width:0;display:flex;flex-direction:column;gap:2px;font-size:14px;line-height:1.3}
.mark,.art{position:relative;isolation:isolate;overflow:hidden;background:var(--cover);color:var(--letter);display:grid;place-items:center}
.mark{aspect-ratio:1.35;border-radius:12px;margin-bottom:6px;font:bold italic clamp(26px,8vw,43px)/1 Georgia,serif;letter-spacing:-.08em}
.mark::before,.art::before{content:"";position:absolute;z-index:-1;width:66%;aspect-ratio:1;transform:rotate(-32deg);border:8px double currentColor;opacity:.18}
.ml{--cover:#343647;--letter:#ffdf9f}.ff{--cover:#fcad78;--letter:#3e241b}.pubg{--cover:#44594c;--letter:#fff0bb}
.ff .mark,.pubg .mark{font-family:Impact,"Arial Narrow",sans-serif}.pubg .mark{font-style:normal;letter-spacing:-.06em}
.card:hover strong,.back:hover{text-decoration:underline}.card small{font-size:12px}
.info{border-top:1px solid var(--line);padding-top:16px}.info h2{font-size:16px;margin-bottom:4px}.info p{font-size:14px}
.back{display:inline-block;color:var(--orange);margin:8px 0 16px}.hero{display:flex;align-items:center;gap:16px;margin-bottom:24px}.art{order:-1;flex:0 0 76px;height:76px;border-radius:14px;font-size:22px}
.bottom-nav{position:fixed;z-index:1;bottom:0;left:0;right:0;display:flex;border-top:1px solid var(--line);padding:5px 8px max(5px,env(safe-area-inset-bottom))}
.bottom-nav a{flex:1;display:grid;place-items:center;align-content:center;gap:3px;min-height:48px;color:var(--muted);font-size:11px}
.bottom-nav svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round}
.bottom-nav a:hover,.bottom-nav a:focus-visible{color:var(--orange);background:#fff3eb;border-radius:9px}
:focus-visible{outline:2px solid var(--orange);outline-offset:2px}
@media(max-width:350px){main{padding-inline:14px}.grid{gap:8px}}
</style></head>
<body><header><div><a href="/shop"><span class="brand" aria-hidden="true">S</span>SeaBot Shop</a></div></header>
<main>
${game ? `<a class="back" href="/shop">← Semua game</a>
<section class="hero"><div class="hero-copy"><h1>${game.name}</h1><p>Pemesanan belum dibuka.</p></div><div class="art ${selected}" aria-hidden="true"><strong>${game.mark}</strong></div></section>
<h2>Paket ${game.currency}</h2><div class="grid">${game.packs.map(value => `<article class="pack"><strong>${amount.format(value)} ${game.currency}</strong><small>Belum dijual</small></article>`).join('')}</div>`
: `<form class="search" method="get" action="/shop" role="search"><input type="search" name="q" value="${escapedSearch}" aria-label="Cari game atau mata uang" placeholder="Cari game atau mata uang"><button>Cari</button></form>
${search ? '<a class="back" href="/shop">← Semua game</a>' : `<section class="banner-carousel" aria-label="Banner Shop"><img class="hero-image" src="/shop/hero.webp" alt=""></section>
<section class="section" id="paket"><h2>Flash Sale</h2>${flashSales.length
  ? `<div class="featured" tabindex="0" aria-label="Daftar Flash Sale">${flashSales.map(item => `<article class="pack"><strong>${escape(item.name)}</strong><small><del>Rp${amount.format(item.normalPrice)}</del> · Stok ${amount.format(item.stock)}</small><strong class="sale-price">Rp${amount.format(item.salePrice)}</strong><code>.fs beli ${escape(item.code)}</code></article>`).join('')}</div>`
  : '<p class="empty">Belum ada Flash Sale aktif.</p>'}</section>`}
<section id="game"><h2>${search ? 'Hasil pencarian' : 'Game populer'}</h2>
<div class="grid">${matches.map(([id,item]) => `<a class="card ${id}" href="/shop?game=${id}"><span class="mark" aria-hidden="true">${item.mark}</span><strong>${item.name}</strong><small>${item.currency}</small></a>`).join('') || '<p>Game tidak ditemukan.</p>'}</div></section>`}
${!search && !game ? '<section class="info" id="info"><h2>Informasi Top-Up</h2><p>Cek nominal Diamond dan UC berdasarkan game. Pemesanan belum dibuka.</p></section>' : ''}
</main><nav class="bottom-nav" aria-label="Navigasi toko"><a href="/shop"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 11l9-8 9 8 M5 10v11h5v-7h4v7h5V10"/></svg><span>Beranda</span></a><a href="/shop#paket"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M14 2L4 14h7l-1 8 10-13h-7z"/></svg><span>Flash Sale</span></a><a href="/shop#game"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 4h7v7H3z M14 4h7v7h-7z M3 15h7v6H3z M14 15h7v6h-7z"/></svg><span>Game</span></a><a href="/shop#info"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 11v6 M12 7v.2"/></svg><span>Info</span></a></nav></body></html>`
}
