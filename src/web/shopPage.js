const games = {
  ml: { name: 'Mobile Legends', currency: 'Diamond', mark: 'ML', tint: '#e7e1fb', packs: [86, 172, 257, 344] },
  ff: { name: 'Free Fire', currency: 'Diamond', mark: 'FF', tint: '#ffe5d2', packs: [70, 140, 355, 720] },
  pubg: { name: 'PUBG Mobile', currency: 'UC', mark: 'PUBG', tint: '#e1eee0', packs: [60, 325, 660, 1800] }
}

export function shopPage(selected, query) {
  const game = typeof selected === 'string' && Object.hasOwn(games, selected) ? games[selected] : null
  const search = typeof query === 'string' ? query.trim().slice(0, 80) : ''
  const escapedSearch = search.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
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
</style></head>
<body><header><div><a href="/shop"><span class="brand" aria-hidden="true">S</span>SeaBot Shop</a></div></header>
<main>
${game ? `<a class="back" href="/shop">← Semua game</a>
<section class="hero"><div class="hero-copy"><h1>${game.name}</h1><p>Pemesanan belum dibuka.</p></div><div class="art" aria-hidden="true"><strong>${game.mark}</strong></div></section>
<h2>Paket ${game.currency}</h2><div class="grid">${game.packs.map(value => `<article class="pack"><strong>${amount.format(value)} ${game.currency}</strong><small>Belum dijual</small></article>`).join('')}</div>`
: `<form class="search" method="get" action="/shop" role="search"><input type="search" name="q" value="${escapedSearch}" aria-label="Cari game atau mata uang" placeholder="Cari game atau mata uang"><button>Cari</button></form>
${search ? '<a class="back" href="/shop">← Semua game</a>' : `<section class="hero"><div class="hero-copy"><h1>Top-up game favoritmu</h1><p>Lihat pilihan paket Diamond dan UC.</p><a class="button" href="#game">Lihat katalog</a></div><div class="art" aria-hidden="true"><strong>GAMES</strong></div></section>`}
<section id="game"><h2>${search ? 'Hasil pencarian' : 'Game populer'}</h2>
<div class="grid">${matches.map(([id,item]) => `<a class="card" href="/shop?game=${id}"><span class="mark" style="--tint:${item.tint}" aria-hidden="true">${item.mark}</span><strong>${item.name}</strong><small>${item.currency} · Lihat paket →</small></a>`).join('') || '<p>Game tidak ditemukan.</p>'}</div></section>`}
</main></body></html>`
}
