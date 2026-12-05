const games = {
  ml: { name: 'Mobile Legends', currency: 'Diamond', color: '#523ec6', glow: '#a290ff', packs: [86, 172, 257, 344] },
  ff: { name: 'Free Fire', currency: 'Diamond', color: '#a63f1f', glow: '#ffad63', packs: [70, 140, 355, 720] },
  pubg: { name: 'PUBG Mobile', currency: 'UC', color: '#17614f', glow: '#79d7ae', packs: [60, 325, 660, 1800] }
}

export function shopPage(selected) {
  const game = typeof selected === 'string' && Object.hasOwn(games, selected) ? games[selected] : null
  return `<!doctype html>
<html lang="id">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SeaBot Shop</title>
<style>
* { box-sizing: border-box }
body { margin: 0; color: #fff8f2; background: #15121d; font: 16px/1.55 Inter, system-ui, sans-serif }
main, header div { max-width: 1040px; margin: auto; padding-inline: clamp(18px, 5vw, 48px) }
header { border-bottom: 1px solid #ffffff20 }
header div { padding-block: 18px; font-weight: 750; letter-spacing: -.025em }
header a { color: inherit; text-decoration: none }
header span, .back { color: #ffbe99 }
main { padding-block: 24px 64px }
.hero { padding: clamp(22px, 6vw, 54px); margin: 0 0 28px; border-radius: 24px; background: linear-gradient(125deg,#2f213f,#442749 55%,#704033); border: 1px solid #ffffff20 }
h1,h2,p { margin: 0 }
h1 { font-size: clamp(34px, 7vw, 62px); letter-spacing: -.055em; line-height: 1.08 }
h2 { font-size: 20px; margin-bottom: 12px }
p { color: #e5dbe7; margin-top: 8px }
.grid { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,225px),1fr)); gap: 12px }
.card { position: relative; min-height: 150px; overflow: hidden; display: grid; align-content: end; gap: 3px; padding: 18px; border-radius: 16px; border: 1px solid #ffffff25; background: linear-gradient(145deg,var(--color),#241a32); color: white; text-decoration: none }
.card strong { font-size: 21px; letter-spacing: -.025em }
.card span { color: #f7e9f8 }
.card::before { content: ''; position: absolute; width: 64px; height: 64px; top: 14px; right: 24px; transform: rotate(32deg); border-radius: 13px; background: linear-gradient(145deg,var(--glow),transparent); border: 1px solid #ffffff50; pointer-events: none }
.card:focus-visible, .back:focus-visible, header a:focus-visible { outline: 3px solid #ffbe99; outline-offset: 3px }
.card:hover { border-color: #ffbe99 }
.pack { padding: 16px; border: 1px solid #ffffff24; border-radius: 14px; background: #251e32 }
.pack strong { display: block; font-size: 20px }
.pack span { color: #ffbe99; font-size: 14px }
.back { display: inline-block; margin-bottom: 16px }
</style></head>
<body><header><div><a href="/shop">SeaBot <span>Shop</span></a></div></header><main>
${game ? `<a class="back" href="/shop">← Semua game</a><section class="hero"><h1>${game.name}</h1><p>Pilih nominal setelah pemesanan dibuka.</p></section>
<h2>Paket ${game.currency}</h2><div class="grid">${game.packs.map(amount => `<article class="pack"><strong>${new Intl.NumberFormat('id-ID').format(amount)} ${game.currency}</strong><span>Belum dijual</span></article>`).join('')}</div>`
: `<section class="hero"><h1>Top-up game</h1><p>Lihat pilihan Diamond dan UC untuk game favoritmu.</p></section><h2>Pilih game</h2><div class="grid">${Object.entries(games).map(([id, entry]) => `<a class="card" href="/shop?game=${id}" style="--color:${entry.color};--glow:${entry.glow}"><strong>${entry.name}</strong><span>${entry.currency} · Lihat paket →</span></a>`).join('')}</div>`}
</main></body></html>`
}
