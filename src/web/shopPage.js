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
body{margin:0;background:#fff8f3;color:#302019;font:16px/1.5 "DM Sans",system-ui,sans-serif}
header{background:#fff;border-bottom:1px solid #f3e3d8}
header div,main{max-width:960px;margin:auto;padding-inline:clamp(16px,4vw,36px)}
header div{padding-block:16px}
header a{display:inline-flex;align-items:center;gap:10px;font-weight:800;text-decoration:none}
.brand{display:grid;place-items:center;width:34px;height:34px;border-radius:11px;background:#ffe3cf;color:#8c391a}
a{color:inherit}main{padding-block:22px 52px}h1,h2,p{margin:0}
h1{font-size:clamp(28px,5vw,48px);line-height:1.08;letter-spacing:-.045em}
h2{font-size:21px;letter-spacing:-.025em;margin-bottom:12px}p{color:#6d5144}
.search{display:flex;gap:8px;margin-bottom:18px}
input,button,.button{font:inherit;border-radius:12px;padding:10px 14px}
input{flex:1;min-width:0;border:1px solid #edd9cd;background:white;color:inherit}
button,.button{border:0;background:#a84822;color:white;font-weight:700;text-decoration:none;cursor:pointer}
.button{display:inline-block;margin-top:16px}
.hero{display:grid;grid-template-columns:1.1fr .9fr;overflow:hidden;background:#fff;border:1px solid #f0ded2;border-radius:22px;margin-bottom:26px}
.hero-copy{padding:clamp(20px,4vw,40px)}.hero p{margin-top:10px}
.art{min-height:145px;display:grid;place-items:center;background:radial-gradient(circle at 72% 24%,#fff4ea,transparent 42%),linear-gradient(145deg,#ffd7bd,#efaf94)}
.art strong{font-size:clamp(40px,10vw,90px);line-height:1;color:#8c391a;letter-spacing:-.08em;transform:rotate(-9deg)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,175px),1fr));gap:12px}
.card,.pack{overflow:hidden;background:#fff;border:1px solid #efded3;border-radius:15px;padding:12px}
.card{text-decoration:none;display:grid;gap:4px}.card:hover{border-color:#d47c55}
.mark{display:grid;place-items:center;min-height:75px;background:var(--tint);border-radius:10px;font-size:22px;font-weight:850;letter-spacing:-.045em;margin-bottom:4px}
.card small,.pack small{color:#764b37}.pack strong{display:block}
.back{display:inline-block;margin-bottom:14px;color:#8c391a}
:focus-visible{outline:3px solid #be6037;outline-offset:3px}
@media(max-width:560px){.hero{grid-template-columns:1fr}.art{grid-row:1}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
header div,main{max-width:590px;padding-inline:16px}
header div{padding-block:10px}main{padding-block:14px 92px}
.search{padding:5px;background:#fff0e5;border-radius:99px}.search input{border:0;background:transparent}
.search button,.button,.featured a{border-radius:99px;background:#ffa275;color:#532915}
.hero{display:block;margin-bottom:16px}.hero-image{display:block;width:100%;aspect-ratio:107/61;object-fit:cover}
.hero-copy{padding:16px}.hero-copy h1{font-size:clamp(24px,5.8vw,34px);margin-top:6px}
.eyebrow{font-weight:750;color:#914520}.button{display:block;text-align:center}
.section{margin-bottom:18px}.featured,.banner-carousel{display:grid;grid-auto-flow:column;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory}
.featured{grid-auto-columns:clamp(158px,46%,240px);padding-bottom:8px}
.banner-carousel{grid-auto-columns:100%;max-width:480px;margin:0 auto 16px;border-radius:18px}
.banner-carousel img{scroll-snap-align:start;aspect-ratio:107/61;max-height:215px}
.featured article{scroll-snap-align:start;overflow-wrap:anywhere}.featured code{display:block;margin-top:8px;color:#713410}
.featured .pack,.info{background:#fff0e6}.featured a{display:block;text-align:center;padding:6px;margin-top:8px;text-decoration:none;font-size:13px;font-weight:750}
.grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.card{padding:7px;font-size:12px}.card small{font-size:11px}.mark{min-height:66px;font-size:19px}
.info{padding:14px;border-radius:14px;margin-top:16px}.info h2{margin-bottom:4px}
.bottom-nav{position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:min(100%,590px);display:grid;grid-template-columns:repeat(4,1fr);text-align:center;background:white;border-top:1px solid #edd9cd;padding:7px 8px max(7px,env(safe-area-inset-bottom))}
.bottom-nav a{text-decoration:none;font-weight:750;color:#914520}.bottom-nav span{display:block;font-size:11px}
</style></head>
<body><header><div><a href="/shop"><span class="brand" aria-hidden="true">S</span>SeaBot Shop</a></div></header>
<main>
${game ? `<a class="back" href="/shop">← Semua game</a>
<section class="hero"><div class="hero-copy"><h1>${game.name}</h1><p>Pemesanan belum dibuka.</p></div><div class="art" aria-hidden="true"><strong>${game.mark}</strong></div></section>
<h2>Paket ${game.currency}</h2><div class="grid">${game.packs.map(value => `<article class="pack"><strong>${amount.format(value)} ${game.currency}</strong><small>Belum dijual</small></article>`).join('')}</div>`
: `<form class="search" method="get" action="/shop" role="search"><input type="search" name="q" value="${escapedSearch}" aria-label="Cari game atau mata uang" placeholder="Cari game atau mata uang"><button>Cari</button></form>
${search ? '<a class="back" href="/shop">← Semua game</a>' : `<section class="banner-carousel" aria-label="Banner Shop"><img class="hero-image" src="/shop/hero.webp" alt=""></section>
<section class="section" id="paket"><h2>Flash Sale</h2>${flashSales.length
  ? `<div class="featured" tabindex="0" aria-label="Daftar Flash Sale">${flashSales.map(item => `<article class="pack"><strong>${escape(item.name)}</strong><small><del>Rp${amount.format(item.normalPrice)}</del> · Stok ${amount.format(item.stock)}</small><strong>Rp${amount.format(item.salePrice)}</strong><code>.fs beli ${escape(item.code)}</code></article>`).join('')}</div>`
  : '<p>Belum ada Flash Sale aktif.</p>'}</section>`}
<section id="game"><h2>${search ? 'Hasil pencarian' : 'Game populer'}</h2>
<div class="grid">${matches.map(([id,item]) => `<a class="card" href="/shop?game=${id}"><span class="mark" style="--tint:${item.tint}" aria-hidden="true">${item.mark}</span><strong>${item.name}</strong><small>${item.currency} · Lihat paket →</small></a>`).join('') || '<p>Game tidak ditemukan.</p>'}</div></section>`}
${!search && !game ? '<section class="info" id="info"><h2>Informasi Top-Up</h2><p>Cek nominal Diamond dan UC berdasarkan game. Pemesanan belum dibuka.</p></section>' : ''}
</main><nav class="bottom-nav" aria-label="Navigasi toko"><a href="/shop">⌂ <span>Beranda</span></a><a href="/shop#paket">◇ <span>Flash Sale</span></a><a href="/shop#game">▦ <span>Game</span></a><a href="/shop#info">ⓘ <span>Info</span></a></nav></body></html>`
}
