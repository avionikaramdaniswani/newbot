import { shopItems } from '../core/shop.js'

const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char])
const coin = value => new Intl.NumberFormat('id-ID').format(value) + ' coin'
const notices = {
  bought: 'Item masuk ke Koleksi Saya.',
  equipped: 'Item sudah dipakai.',
  unavailable: 'Pembelian tidak berhasil. Periksa saldo dan koleksimu.',
  unowned: 'Item ini belum ada di koleksimu.'
}

export function shopPage({ access, profile, publicCatalog, collection, notice, selected }) {
  const token = escape(access ?? '')
  const link = (tab, item = '') => '?access=' + token + (tab ? '&amp;tab=collection' : '') + (item ? '&amp;item=' + item : '')
  const owned = profile?.shopOwned ?? []
  const balance = profile?.coin ?? 0
  const items = Object.entries(shopItems).filter(([id]) => publicCatalog || !collection || owned.includes(id))
  const preview = item => item.kind === 'quote'
    ? `<div class="bubble" style="background:${item.bubble};color:${item.ink}"><strong style="color:${item.accent}">Nama kamu</strong><br>Sampai ketemu di grup!</div>`
    : `<span class="title-preview">${item.name}</span>`
  const form = (id, action, label) => `<form method="post" action="/shop"><input type="hidden" name="access" value="${token}"><input type="hidden" name="item" value="${id}"><button name="action" value="${action}">${label}</button></form>`
  const item = Object.hasOwn(shopItems, selected ?? '') ? shopItems[selected] : null
  return `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SeaBot Shop</title>
  <style>
  *{box-sizing:border-box}body{margin:0;background:#fff8f2;color:#362118;font:16px/1.5 Inter,system-ui,sans-serif}
  main{max-width:930px;margin:auto;padding:24px clamp(16px,5vw,48px) 64px}h1,h2,p{margin:0}
  header{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:16px 0 24px}h1{font-size:clamp(30px,6vw,48px);letter-spacing:-.05em}
  .balance,.title-preview{padding:9px 16px;border-radius:99px;background:#ffdec5;color:#713410;font-weight:700}
  nav{display:flex;gap:8px;margin-bottom:20px}a{color:#873a15}nav a{padding:8px 14px;border-radius:9px;text-decoration:none}nav a[aria-current]{background:#ffe0c9;font-weight:700}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:14px}
  article,.notice{background:white;border:1px solid #efd9ca;border-radius:16px;padding:14px}
  .preview{display:grid;place-items:center;background:#fff4eb;border-radius:10px;min-height:104px;margin-bottom:10px;padding:12px}
  .bubble{padding:8px 14px;border-radius:12px;font-size:14px}.cardfoot{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px}
  button,.button{display:inline-block;background:#a3451f;color:white;border:0;border-radius:9px;font:inherit;font-weight:650;padding:8px 13px;text-decoration:none;cursor:pointer}button:disabled{opacity:.6;cursor:default}
  .notice{margin-bottom:14px}.sheet{position:fixed;inset:0;background:#38211770;display:grid;align-items:end}.sheet article{margin:auto auto 0;width:min(100%,500px);padding:24px;border-radius:20px 20px 0 0}.sheet p{margin:10px 0}.sheet form{display:inline-block;margin-right:10px}
  </style><main>
  <header><div><h1>SeaBot Shop</h1>${profile ? '<p>' + escape(profile.name ?? 'Akun SeaBot') + '</p>' : ''}</div>${profile ? '<strong class="balance">' + coin(balance) + '</strong>' : ''}</header>
  ${profile ? `<nav aria-label="Navigasi Shop"><a href="${link(false)}" ${collection ? '' : 'aria-current="page"'}>Toko</a><a href="${link(true)}" ${collection ? 'aria-current="page"' : ''}>Koleksi Saya</a></nav>
  ${Object.hasOwn(notices, notice ?? '') ? '<p class="notice" role="status">' + notices[notice] + '</p>' : ''}
  <div class="grid">${items.map(([id, entry]) => `<article><div class="preview">${preview(entry)}</div><h2>${entry.name}</h2><div class="cardfoot">
    <span>${owned.includes(id) ? 'Dimiliki' : coin(entry.price)}</span>
    ${profile.shopEquipped?.[entry.kind] === id ? '<span>Dipakai</span>' : owned.includes(id) ? form(id, 'equip', 'Pakai') : '<a class="button" href="' + link(collection, id) + '">Beli</a>'}</div></article>`).join('') || '<p>Koleksimu masih kosong.</p>'}</div>
  ${item && !owned.includes(selected) ? `<div class="sheet"><article role="dialog" aria-label="Konfirmasi pembelian"><div class="preview">${preview(item)}</div><h2>${item.name}</h2><p>Harga ${coin(item.price)}. ${balance >= item.price ? 'Sisa saldo ' + coin(balance - item.price) + '.' : 'Saldo belum cukup.'}</p>${balance >= item.price ? form(selected, 'buy', 'Konfirmasi beli') : ''}<a href="${link(collection)}">Kembali</a></article></div>` : ''}`
  : publicCatalog ? `<p class="notice">Untuk membeli item dengan coin, ketik .shop di chat pribadi SeaBot.</p>
  <div class="grid">${items.map(([, entry]) => `<article><div class="preview">${preview(entry)}</div><h2>${entry.name}</h2><p>${coin(entry.price)}</p></article>`).join('')}</div>`
  : '<p class="notice">Buka link baru lewat .shop di WhatsApp. Jika profilmu belum ada, jalankan .profile dulu.</p>'}
  </main></html>`
}
