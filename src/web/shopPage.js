import { storefrontLayout } from './mobileLayout.js'
import { baseStyles } from './baseStyles.js'
import { variantImageUrl } from './variantImages.js'
import { games, groupVipPackages } from './catalog.js'
export function shopPage(selected, query, flashSales = [], panel = {}) {
  const catalog = panel.catalog || games
  const variants = groupVipPackages(panel.mlPackages || [])
  const variant = variants.find(([name]) => name === panel.variant)
  const game = typeof selected === 'string' && Object.hasOwn(catalog, selected) && (selected !== 'ml' || variant) ? catalog[selected] : null
  const search = typeof query === 'string' ? query.trim().slice(0, 80) : ''
  const escape = value => String(value).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const escapedSearch = escape(search)
  const entries = Object.entries(catalog).flatMap(([id, item]) => id === 'ml'
    ? variants.map(([name, packages]) => [id, { ...item, name, variant: name, thumbnail:packages.find(pack => pack.thumbnail)?.thumbnail }])
    : [[id,item]])
  const matches = entries.filter(([, item]) =>
    item.category !== 'sosmed' && (item.name + ' ' + item.currency).toLowerCase().includes(search.toLowerCase()))
  const amount = new Intl.NumberFormat('id-ID')
  const saleCards = flashSales.map(item => {
    const saving = item.normalPrice - item.salePrice
    const percent = Math.floor(100 * saving / item.normalPrice)
    const deadline = item.endsAt ? new Date(item.endsAt) : null
    return `<article class="deal"><div class="deal-body">
      <div class="deal-meta"><span>Stok ${amount.format(item.stock)}</span>${saving > 0 ? `<b>${percent > 0 ? '−' + percent + '%' : 'Hemat Rp' + amount.format(saving)}</b>` : ''}</div>
      <h3>${escape(item.name)}</h3>
      <div class="deal-price">Rp${amount.format(item.salePrice)}</div>
      ${saving > 0 ? `<del>Rp${amount.format(item.normalPrice)}</del>` : ''}
      ${deadline && Number.isFinite(deadline.getTime()) ? `<small>Sampai <time datetime="${deadline.toISOString()}">${deadline.toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})} WIB</time></small>` : ''}
      </div><div class="deal-ticket"><span>Pesan lewat bot</span><code>.fs beli ${escape(item.code)}</code></div></article>`
  }).join('')
  const tab = game?.category === 'sosmed' ? 'sosmed' : game || selected === 'ml' || search ? 'game' : panel.tab || 'beranda'
  const cards = entries => entries.map(([id,item]) => {
    const customImage = item.variant && variantImageUrl(item.variant)
    const image = panel.variantImages?.has(customImage) ? customImage : item.thumbnail
    const href = '/shop?game=' + encodeURIComponent(id) + (item.variant ? '&amp;variant=' + encodeURIComponent(item.variant) : '')
    return `<a class="card ${escape(id)}" href="${href}">
      <span class="mark${item.variant ? ' variant-mark' : ''}" aria-hidden="true">
        ${escape(item.mark)}${image ? `<img src="${escape(image)}" alt="" loading="lazy" data-variant-thumbnail>` : ''}
      </span><strong>${escape(item.name)}</strong></a>`
  }).join('')
  const profile = panel.profile
  const isMl = selected === 'ml' && game
  const packageCategory = ['diamond','pass'].includes(panel.packageCategory) ? panel.packageCategory : 'all'
  const packageKind = name => {
    if (/\b(?:weekly\s+diamond\s+pass|weekly\s+pass|wdp)\b/i.test(name)) return 'weekly'
    if (/\btwilight\s+pass\b/i.test(name)) return 'twilight'
    if (/\b(?:pass|membership|bundle|starlight)\b/i.test(name)) return 'pass'
    if (/\bdiamonds?\b/i.test(name)) return 'diamond'
    return 'other'
  }
  const classify = pack => {
    const kind = packageKind(pack.name)
    return kind === 'weekly' || kind === 'twilight' ? 'pass' : kind
  }
  const packs = isMl ? variant[1].filter(pack => packageCategory === 'all' || classify(pack) === packageCategory) : game?.packs || []
  const diamondGrid = isMl ? `<fieldset class="diamond-picker"><legend>Pilih paket</legend>
    <div class="package-tabs">${[['all','Semua'],['diamond','Diamond'],['pass','Pass']].map(([id,label]) =>
      `<a href="/shop?game=ml&amp;variant=${encodeURIComponent(variant[0])}&amp;packages=${id}" ${id === packageCategory ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</div>
    ${packs.length ? '' : '<p>Belum ada paket di kategori ini.</p>'}
    ${groupVipPackages(packs).map(([group, items]) => `<section class="diamond-group"><div class="diamond-grid">
      ${items.map(pack => `<label class="diamond-option">${panel.phone && panel.verifiedAccount && pack.sellable ? `<input type="radio" name="pack" value="${escape(pack.code)}:${pack.price}" aria-label="${escape(group + ' · ' + pack.name)}" required>` : ''}
        <span class="diamond-card"><span class="package-icon package-icon--${packageKind(pack.name)}" aria-hidden="true"></span><strong>${escape(pack.name)}</strong><b>${pack.price == null ? '—' : 'Rp' + amount.format(pack.price)}</b>${pack.sellable ? '' : `<small>${escape(pack.checkoutReason || 'Checkout belum tersedia')}</small>`}</span></label>`).join('')}
    </div></section>`).join('')}</fieldset>` : ''
  function accountForm(variantName, account) {
    const [, userId, serverId] = account?.account?.match(/^(\d+) \((\d+)\)$/) || []
    const region = /^[A-Z]{2}$/.test(account?.region || '')
      ? new Intl.DisplayNames(['id'], {type:'region'}).of(account.region) : 'Belum tersedia'
    return `${panel.nicknameEnabled ? `<form data-account-check method="post" action="/shop/nickname">
      <input type="hidden" name="variant" value="${escape(variantName)}">
      <div class="account-fields">
        <label>User ID<input name="userId" inputmode="numeric" pattern="[0-9]{1,20}" maxlength="20" required value="${userId || ''}"></label>
        <label>Server ID<input name="serverId" inputmode="numeric" pattern="[0-9]{1,12}" maxlength="12" required value="${serverId || ''}"></label>
      </div><noscript><button>Cek akun</button></noscript></form>` : ''}
      <div class="account-result" data-account-result role="status">${account ? `<p><strong>${escape(account.nickname)}</strong></p><p>${escape(region)}</p>
          ${variantName ? '' : '<a class="back" href="/shop?tab=game&amp;q=Mobile%20Legends">Lihat varian Mobile Legends →</a>'}`
          : panel.notice && panel.nicknameError ? `<p>${escape(panel.notice)}</p>`
          : panel.nicknameEnabled ? '' : '<p>Cek akun belum tersedia.</p>'}</div>`
  }
  const homeCheck = `<section class="section account-check"><h2>Cek region Mobile Legends</h2>${accountForm('',panel.homeAccount)}</section>`
  const accountCheck = isMl ? `<section class="account-check">${accountForm(variant[0],panel.verifiedAccount)}</section>` : ''
  const orderStatuses = {
    queued: ['Mengirim pesanan','Menunggu respons Melo.'],
    processing: ['Diproses','Menunggu hasil dari Melo.'],
    review: ['Perlu diperiksa','SeaBot masih mencocokkan hasil pesanan dengan Melo.'],
    done: ['Selesai','Melo mengonfirmasi top-up berhasil.'],
    failed: ['Gagal','Melo mengonfirmasi top-up gagal.']
  }
  const orderHistory = (panel.mlOrders || []).map(order => {
    const [label, detail] = orderStatuses[order.status] || ['Menunggu','Status belum tersedia.']
    const title = typeof order.pack === 'number' ? amount.format(order.pack) + ' Diamond' : order.pack
    const reference = typeof order._id === 'string' ? order._id.replace(/^ml:/,'').slice(0,12).toUpperCase() : String(order._id)
    const date = new Date(order.createdAt).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jakarta'})
    if (order.provider === 'melo') return `<li class="receipt">
      <div class="receipt-head"><span>${escape(date)} WIB</span><span class="receipt-status" data-state="${escape(order.status)}">${label}</span></div>
      <strong>${escape(title)}</strong><small>${escape(order.nickname || order.account)} · ${order.meloSandbox?'Sandbox':order.refundedAmount?'Saldo dikembalikan':'Rp'+amount.format(order.paidAmount)}</small>
      <a href="/shop/receipt?id=${encodeURIComponent(order._id)}">Lihat struk →</a></li>`
    return `<li class="receipt">
      <div class="receipt-head"><span>ML · ${escape(reference)}</span><span class="receipt-status" data-state="${escape(order.status)}">${label}</span></div>
      <strong>${escape(title)}</strong>
      ${order.variant ? `<small>${escape(order.variant)}</small>` : ''}
      <p>${order.meloSandbox && order.status === "done" ? "Simulasi berhasil." : detail}</p>
      <dl><dt>Akun tujuan</dt><dd>${order.nickname ? escape(order.nickname) + ' · ' : ''}${escape(order.account)}</dd>
      <dt>Pembayaran</dt><dd>${order.meloSandbox ? 'Simulasi Sandbox' : 'Rp' + amount.format(order.paidAmount)}</dd>
      ${order.refundedAmount > 0 ? `<dt>Saldo dikembalikan</dt><dd>Rp${amount.format(order.refundedAmount)}</dd>` : ''}
      <dt>Waktu pesan</dt><dd>${escape(date)} WIB</dd></dl></li>`
  }).join('')

  const phoneField = '<label>Nomor WhatsApp<input name="phone" type="tel" autocomplete="tel" placeholder="08… atau +62…" required maxlength="24"></label>'
  const profileView = panel.phone
    ? `<h1>Profil</h1><h2>${escape(profile?.name || 'Pengguna SeaBot')}</h2><p>+${escape(panel.phone)}</p>${profile ? `<dl><dt>Coin</dt><dd>${amount.format(profile.coin || 0)}</dd><dt>Saldo</dt><dd>Rp${amount.format(profile.saldo || 0)}</dd><dt>Bergabung</dt><dd>${profile.createdAt ? new Date(profile.createdAt).toLocaleDateString('id-ID',{timeZone:'Asia/Jakarta'}) : '—'}</dd></dl>` : '<p>Kirim .profile ke bot untuk menghubungkan data pemain.</p>'}<section class="section"><div class="receipt-head"><h2>Pesanan Mobile Legends</h2><a class="back" href="/shop?tab=profil">Muat ulang</a></div>
      ${orderHistory ? `<ul class="receipts">${orderHistory}</ul>` : '<p>Belum ada pesanan.</p>'}</section><form action="/shop/logout" method="post"><button>Keluar</button></form>`
    : `<h1>Profil</h1><p>Masuk dengan nomor WhatsApp kamu.</p>${panel.challenge ? '<form method="post" action="/shop/verify"><label>Kode dari WhatsApp<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label><button>Verifikasi</button></form>' : ''}<form method="post" action="/shop/login">${phoneField}<button>Kirim kode masuk</button></form>`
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
#paket{background:#fff1e5;border:1px solid #f5d7bf;border-radius:18px;overflow:hidden}
.sale-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 15px}
.sale-head h2{display:flex;align-items:center;gap:7px;margin:0;font-weight:850;color:#742c15}
.sale-bolt{display:inline-grid;place-items:center;width:25px;height:29px;background:#ffb181;color:#62230e;clip-path:polygon(21% 0,100% 0,79% 100%,0 100%);font-size:19px}
.sale-head small,.deal-meta{font-size:12px;color:#74503e}
.featured{grid-auto-columns:clamp(154px,46%,214px);gap:9px;padding:0 14px 14px;scroll-padding-inline:14px;scrollbar-width:thin;scrollbar-color:#dfac8f transparent}
.featured:has(.deal:only-child){grid-auto-columns:100%}
.deal{display:flex;flex-direction:column;scroll-snap-align:start;border:1px solid #eed6c7;border-radius:12px;background:#fff;overflow-wrap:anywhere}
.deal-body{padding:12px;flex:1}.deal-meta{display:flex;align-items:center;justify-content:space-between;gap:5px}
.deal-meta b{background:#ffdfc8;color:#812f10;border-radius:4px;padding:2px 5px}
.deal h3{font-size:15px;line-height:1.25;margin:10px 0 7px}.deal-price{font-size:23px;color:#a33710;letter-spacing:-.055em;font-weight:800;line-height:1.2}
.deal del,.deal-body small{font-size:11px;color:#746158}.deal-body small{display:block;margin-top:5px}
.deal-ticket{border-top:1px dashed #dfc6b5;padding:8px 12px;background:#fffbf7;border-radius:0 0 12px 12px}
.deal-ticket span,.deal-ticket code{display:block}.deal-ticket span{color:#765744;font-size:10px}.deal-ticket code{font-size:12px;user-select:all}
.sale-empty{padding:0 15px 15px;font-size:14px}
.empty{padding:12px 15px;border-left:3px solid #fab68d;background:#fff8f2;font-size:14px}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.grid>p{grid-column:1/-1}
.card{min-width:0;display:flex;flex-direction:column;gap:2px;font-size:14px;line-height:1.3}
.mark,.art{position:relative;isolation:isolate;overflow:hidden;background:var(--cover,#ffe0ca);color:var(--letter,#69391c);display:grid;place-items:center}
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
main form:not(.search){display:grid;gap:14px;margin:18px 0}
label{display:grid;gap:5px;font-weight:600}label input,select{width:100%;border:1px solid var(--line);background:#faf8f5;border-radius:10px;padding:11px;font:inherit}
.bottom-nav [aria-current]{color:var(--orange);font-weight:700}
dt{color:var(--muted)}dd{margin:0 0 12px;font-weight:700}
.diamond-picker{border:0;padding:0;margin:0;min-width:0}.diamond-picker legend{font-weight:750;margin-bottom:10px}
.diamond-group+.diamond-group{margin-top:18px}.diamond-group h3{font-size:14px;margin:0 0 8px}
.diamond-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
@media(min-width:480px){.diamond-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
.diamond-option{position:relative;display:block;cursor:pointer}
.diamond-option input{position:absolute;width:1px;height:1px;opacity:0}
.diamond-card{display:grid;gap:4px;padding:12px;border:1px solid var(--line);border-radius:12px;min-height:100%;background:#fff;font-size:13px;overflow-wrap:anywhere}
.package-icon{display:grid;place-items:center;width:34px;height:34px;border-radius:9px;background:#f2edf9;color:#7356a2;margin-bottom:3px}
.package-icon::before{content:"";width:19px;height:19px;border-radius:4px;background:currentColor}
.package-icon--diamond{background:#e4f4ff;color:#2688b7}
.package-icon--diamond::before{width:22px;height:19px;clip-path:polygon(19% 0,81% 0,100% 33%,50% 100%,0 33%);background:linear-gradient(126deg,#72d7f1 40%,#318db9 41% 62%,#51b5e2 63%)}
.package-icon--weekly,.package-icon--pass{background:#fff1da;color:#aa6118}
.package-icon--weekly::before,.package-icon--pass::before{content:"★";display:grid;place-items:center;width:22px;height:15px;font-size:11px;background:#ffcf7d;clip-path:polygon(0 0,100% 0,100% 33%,90% 50%,100% 67%,100% 100%,0 100%,0 67%,10% 50%,0 33%)}
.package-icon--twilight::before{background:none;border-radius:50%;box-shadow:inset 6px -4px currentColor;transform:rotate(-15deg)}
.diamond-card b{color:var(--orange);font-size:17px;align-self:end}
.diamond-option input:checked+.diamond-card{background:#fff1e5;border-color:var(--orange);box-shadow:inset 0 0 0 1px var(--orange)}
.diamond-option input:focus-visible+.diamond-card{outline:2px solid var(--orange);outline-offset:2px}
.variant-mark{aspect-ratio:1}.variant-mark img{background:var(--cover,#ffe0ca);width:100%;height:100%;object-fit:cover;position:absolute;inset:0}
.package-tabs{display:flex;gap:8px;margin-bottom:12px}.package-tabs a{padding:5px 10px;border:1px solid var(--line);border-radius:8px}.package-tabs [aria-current]{background:#fff1e5;color:var(--orange)}
.account-check{padding:14px;border:1px solid var(--line);border-radius:12px;margin-bottom:16px}.account-fields{display:grid;grid-template-columns:2fr 1fr;gap:10px}.account-check form:not(.search){margin:0}
.receipts{list-style:none;padding:0;margin:0;display:grid;gap:10px}
.receipt{border:1px solid var(--line);border-radius:14px;padding:14px;display:grid;gap:6px;overflow-wrap:anywhere}
.receipt-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;color:var(--muted)}
.receipt-head h2,.receipt-head .back{margin:0}.receipt-head h2{font-size:18px}
.receipt-status{border-radius:20px;padding:4px 9px;background:#fff1dc;color:#78480e;white-space:nowrap}
.receipt-status[data-state=done]{background:#e8f5eb;color:#235b37}
.receipt-status[data-state=failed]{background:#fbe9e5;color:#8e3522}
.receipt>a{color:var(--orange);font-size:13px;font-weight:600}.receipt p{font-size:13px}
.receipt dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:5px 12px;margin:5px 0 0;padding-top:8px;border-top:1px solid var(--line);font-size:12px}
.receipt dd{margin:0;text-align:right}
.account-result{margin-top:10px;padding:9px 11px;border-radius:8px;background:#fff7ee;font-size:13px}
${baseStyles}

:root{--line:var(--border);--orange:var(--primary);--ink:var(--text);--page:560px}
header div{padding-block:16px}header a{font-size:18px;letter-spacing:-.025em}
main{min-height:calc(100dvh - 64px)}
h1{font-size:23px;line-height:1.25;margin-bottom:6px}h2{font-size:17px;letter-spacing:-.025em}
.search{padding:4px 5px 4px 12px;background:#f8f8f7;border-radius:11px}
.search input:focus{box-shadow:none}.search:focus-within{border-color:#de7843}
button{min-height:36px;background:var(--peach);color:#84390e}
main form:not(.search) button{min-height:45px;background:var(--primary);color:white;font-size:14px}
main form[action="/shop/logout"] button{background:#f5f4f2;color:var(--text)}
button:disabled{opacity:.55;cursor:wait}
.grid{gap:18px 12px}.card{text-align:center;font-size:13px;overflow-wrap:anywhere}
.card strong{font-weight:550}.mark{aspect-ratio:1;border-radius:16px}
@media(min-width:400px){.grid{grid-template-columns:repeat(4,minmax(0,1fr))}}
.hero{gap:12px;margin-bottom:16px}.hero p,.back{font-size:13px}.art{flex-basis:56px;height:56px}
.account-check{padding:0 0 18px;border:0;border-bottom:1px solid var(--line);border-radius:0}
.account-fields{grid-template-columns:minmax(0,2fr) minmax(0,1fr)}
.account-fields label{min-width:0;font-size:13px}
label input,select{background:white;font-size:16px;font-weight:400}
.account-result:empty{display:none}.account-result{overflow-wrap:anywhere}
.account-result:has(strong){background:#eff8f2;display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px}
.account-result strong{color:#226348}.account-result .back{margin:0 0 0 auto}
.package-tabs{gap:18px;border-bottom:1px solid var(--line)}
.package-tabs a{border:0;border-radius:0;padding:8px 0;font-size:14px;color:var(--muted)}
.package-tabs [aria-current]{background:white;box-shadow:inset 0 -2px var(--primary);font-weight:650}
.diamond-card{grid-template-rows:auto 1fr auto;gap:6px;font-weight:500}
.diamond-card strong{font-weight:550}.diamond-card b{font-size:15px;font-variant-numeric:tabular-nums}
.diamond-option:not(:has(input)){cursor:default}
.diamond-option:has(:checked)::after{content:"✓";position:absolute;right:12px;top:12px;color:var(--primary)}
main>dl{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:16px;background:#fff5ec;border-radius:12px;font-size:14px}
main>dl dd{text-align:right;margin:0}.receipt-head{margin-bottom:8px}
.bottom-nav{z-index:5;padding-top:7px}.bottom-nav [aria-current] svg{stroke-width:2.2}
.bottom-nav a{position:relative}.bottom-nav [aria-current]::before{content:"";position:absolute;top:-7px;width:34px;height:3px;background:#eb8349;border-radius:0 0 3px 3px}

body:has(.checkout-bar) .bottom-nav{display:none}
.checkout-bar{position:fixed;bottom:0;left:0;right:0;z-index:4;background:white;border-top:1px solid var(--line);margin:auto;max-width:var(--page);padding:12px 18px calc(12px + env(safe-area-inset-bottom));display:flex;align-items:center;justify-content:space-between;gap:10px}
.checkout-bar strong{font-size:14px;overflow-wrap:anywhere}.checkout-bar button{min-width:120px}
.checkout-bar strong small{display:block;font-weight:450}
.diamond-option{scroll-margin-bottom:110px}
${storefrontLayout}
</style></head>
<body><header><div><a href="/shop"><span class="brand" aria-hidden="true">S</span>SeaBot Shop</a></div></header>
<main>
${panel.notice && !panel.nicknameError ? `<p class="empty" role="status">${escape(panel.notice)}</p>` : ''}
${tab === 'profil' ? profileView : tab === 'sosmed' && !game ? `<h1>Sosmed</h1><div class="grid">${cards(Object.entries(catalog).filter(([,item]) => item.category === 'sosmed')) || '<p>Belum ada layanan sosmed.</p>'}</div>` : game ? `<a class="back" href="/shop?tab=${tab}">← Katalog</a>
<section class="hero"><div class="hero-copy"><h1>${escape(isMl ? variant[0] : game.name)}</h1><p>${isMl ? (panel.mlSandbox ? 'Sandbox · Tanpa potongan saldo' : 'Bayar dengan saldo SeaBot') : 'Pesanan manual'}</p></div><div class="art ${selected}" aria-hidden="true"><strong>${escape(game.mark)}</strong></div></section>
${accountCheck}
<div data-checkout-content>
${isMl && !panel.verifiedAccount ? diamondGrid : !packs.length ? (isMl ? diamondGrid : '<p>Paket belum tersedia.</p>') : isMl && !packs.some(pack => pack.sellable) ? diamondGrid : isMl && !panel.phone ? `${diamondGrid}<a class="back" href="/shop?tab=profil&notice=ml_login">Masuk untuk bayar dengan saldo →</a>` : `<form class="checkout" method="post" action="/shop/order"><input type="hidden" name="game" value="${selected}">${isMl ? `<input type="hidden" name="variant" value="${escape(variant[0])}">` : ''}${isMl ? diamondGrid : `<label>Nominal<select name="pack">${packs.map(value => `<option value="${value}">${amount.format(value)} ${escape(game.currency)}</option>`).join('')}</select></label>`}${isMl ? `<input type="hidden" name="account" value="${escape(panel.verifiedAccount.account)}">` : `<label>${tab === 'sosmed' ? 'Username akun' : 'ID pemain'}${selected === 'ml' ? ' dan server' : ''}<input name="account" required maxlength="64" placeholder="${selected === 'ml' ? 'Contoh: 123456 (9876)' : tab === 'sosmed' ? '@username' : 'ID akun game'}"></label>`}${panel.phone ? `<p>WhatsApp · +${escape(panel.phone)}</p>` : phoneField}${isMl ? '<div class="checkout-bar"><strong data-selection>Pilih paket</strong><button>Checkout</button></div>' : '<p>Admin akan mengonfirmasi harga dan ketersediaan lewat WhatsApp sebelum pembayaran.</p><button>Ajukan top-up</button>'}</form>`}</div>`
: `<form class="search" method="get" action="/shop" role="search"><input type="search" name="q" value="${escapedSearch}" aria-label="Cari game atau mata uang" placeholder="Cari game atau mata uang"><button>Cari</button></form>
${tab === 'game' ? '' : `<section class="banner-carousel" aria-label="Banner toko" tabindex="0">${(panel.banners?.length ? panel.banners.map(id => '/shop/banner/' + encodeURIComponent(id)) : ['/shop/hero.webp']).map((src,i) => `<img class="hero-image" src="${src}" alt="Banner toko ${i + 1}">`).join('')}</section>
${saleCards ? `<section class="section" id="paket" aria-labelledby="sale-title"><div class="sale-head"><h2 id="sale-title"><span class="sale-bolt" aria-hidden="true">ϟ</span>Flash Sale</h2>${flashSales.length ? `<small>${flashSales.length} promo</small>` : ''}</div>
<div class="featured" tabindex="0" role="region" aria-label="Daftar Flash Sale">${saleCards}</div></section>` : ''}`}
<section id="game"><h2>${search ? 'Hasil pencarian' : tab === 'game' ? 'Semua game' : 'Game'}</h2>
<div class="grid">${cards(matches) || '<p>Game tidak ditemukan.</p>'}</div></section>${tab === 'beranda' ? homeCheck : ''}`}
</main><nav class="bottom-nav" aria-label="Navigasi panel">${[
    ['beranda','Beranda','M3 11l9-8 9 8 M5 10v11h5v-7h4v7h5V10'],
    ['game','Game','M3 4h7v7H3z M14 4h7v7h-7z M3 15h7v6H3z M14 15h7v6h-7z'],
    ['sosmed','Sosmed','M3 4h18v13H9l-6 4z M7 9h10 M7 13h6'],
    ['profil','Profil','M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0']
  ].map(([key,label,path]) => `<a href="${key === 'beranda' ? '/shop' : '/shop?tab='+key}" ${tab === key ? 'aria-current="page"' : ''}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg><span>${label}</span></a>`).join('')}</nav><script src="/shop/account-check.js" defer></script></body></html>`
}
