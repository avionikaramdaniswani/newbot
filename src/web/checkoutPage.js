import {baseStyles} from './baseStyles.js'
import {mobileLegendsTarget} from './vipayment.js'

const esc = value => String(value ?? '').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
const money = n => n == null ? '—' : 'Rp'+Number(n).toLocaleString('id-ID')
const row = (label,value) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`
const field = (key,value) => `<input type="hidden" name="${key}" value="${esc(value)}">`
const states = {
  queued:['Mengirim pesanan','Menunggu respons Melo. Jangan ulangi pembayaran.'],
  processing:['Sedang diproses','Pesanan diterima Melo. Status diperbarui otomatis.'],
  review:['Perlu diperiksa','Hasil belum terkonfirmasi. Jangan beli lagi. Hubungi admin dengan nomor pesanan.'],
  done:['Selesai','Top-up berhasil.'],
  failed:['Dibatalkan','Pesanan gagal diproses.']
}
export function checkoutPage(data,{receipt=false,balance,error}={}) {
  const [,uid,zone] = mobileLegendsTarget(data.account) || []
  const sandbox = receipt ? data.meloSandbox : data.sandbox
  const pending = receipt && ['queued','processing','review'].includes(data.status)
  const [title,description] = states[data.status] || ['Checkout','']
  const total = data.total ?? (sandbox ? null : data.paidAmount)
  const insufficient = !sandbox && !(balance >= total)
  const back = '/shop?game=ml&amp;variant='+encodeURIComponent(data.variant)
  const ref = String(data._id).slice(3,15).toUpperCase()
  return `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${pending ? '<meta http-equiv="refresh" content="'+(data.status==='review'?60:8)+'">' : ''}
<title>${receipt?'Struk':'Checkout'} · SeaBot</title><style>
*{box-sizing:border-box}body{margin:0;font:14px/1.5 system-ui}
${baseStyles}
main,footer{max-width:540px;margin:auto;background:white}
main.receipt{padding-bottom:16px}.receipt footer{position:static;padding:18px 0;border:0}.receipt section:first-of-type{border-bottom:1px dashed var(--border)}
main{min-height:100dvh;padding:0 20px 120px}
header,dl div,footer,form{display:flex;align-items:center;justify-content:space-between;gap:12px}
header{height:62px;border-bottom:1px solid var(--border);font-weight:700}
a{color:var(--primary);text-decoration:none;font-weight:600}
section{padding:18px 0;border-bottom:1px solid var(--border)}
h1,h2,p,dl{margin:0}h1{font-size:21px;letter-spacing:-.03em}h2{font-size:15px;margin-bottom:10px}
p,dt,small{color:var(--muted)}dl div{margin-top:7px;align-items:baseline}dt{flex:none}dd{margin:0;text-align:right;overflow-wrap:anywhere;font-weight:550}
.total{font-weight:750;font-size:16px;padding-top:12px;border-top:1px dashed var(--border);margin-top:14px}
.total dt,.total dd{color:var(--text);font-weight:inherit}
footer{position:fixed;bottom:0;left:0;right:0;border-top:1px solid var(--border);padding:14px 20px calc(14px + env(safe-area-inset-bottom))}
footer strong{display:block;font-size:18px}
button,input{font:inherit;padding:11px 14px;border:0;border-radius:10px}
button{cursor:pointer;font-weight:650;background:var(--peach);color:var(--primary)}
footer button{background:var(--primary);color:white;min-width:116px}
button:disabled{background:#eee;color:#666;cursor:default}
input{flex:1;border:1px solid var(--border);font-size:16px;width:100%}
.notice{background:#fff2e6;padding:12px;margin-top:12px;border-radius:10px;color:#863901}
.state h1{display:flex;align-items:center;gap:9px;margin-bottom:6px}
.state h1::before{content:"…";display:grid;place-items:center;background:var(--peach);color:var(--primary);width:30px;height:30px;border-radius:50%;font-size:16px}
.done h1::before{content:"✓";background:#e2f6ec;color:#157048}
.failed h1::before{content:"×";background:#ffe6e0;color:#a02626}
.review h1::before{content:"!"}
.done h1{color:#157048}.failed h1,[role=alert]{color:#a02626}
[role=alert]{margin-top:12px}form strong{overflow-wrap:anywhere}
@media print{footer,header a{display:none}main{padding-bottom:0}}
</style></head><body><main class="${receipt ? 'receipt' : 'checkout'}">
<header><a href="${receipt?'/shop?tab=profil':back}">← ${receipt?'Pesanan':'Paket'}</a><span>${receipt?'Struk pembelian':'Checkout'}</span></header>
${sandbox?'<p class="notice">Sandbox · Simulasi tanpa potongan saldo</p>':''}
${error?`<p role="alert">${esc(error)}</p>`:''}
${receipt?`<section class="state ${esc(data.status)}"><h1>${title}</h1><p role="status">${sandbox && data.status==='done'?'Simulasi berhasil. Tidak ada item yang dikirim.':description}</p>
<dl>${row('No. pesanan',ref)}${row('Tanggal',new Date(data.createdAt).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})+' WIB')}
${data.meloTrxid?row('ID Melo',data.meloTrxid):''}</dl></section>`:''}
<section><h1>${esc(data.variant)}</h1><dl>${row('Nickname',data.nickname)}${row('User ID',uid)}${row('Server ID',zone)}
${data.region?row('Region',data.region):''}</dl></section>
<section><h2>Detail pesanan</h2><dl>${row('Nominal',receipt?data.pack:data.name)}${row('Harga',money(data.subtotal??total))}${row('Jumlah','1')}</dl></section>
${receipt?'':`<section><h2>Voucher</h2><form action="/shop/voucher" method="post">
${field('id',data.checkoutId)}${data.voucher?`<strong>${esc(data.voucher)}</strong><button>Hapus</button>`:'<input name="voucher" aria-label="Kode voucher" maxlength="24" placeholder="Kode voucher" required><button>Terapkan</button>'}</form></section>`}
<section><h2>Ringkasan pembayaran</h2><dl>${row('Metode',sandbox?'Sandbox':'Saldo SeaBot')}
${!receipt&&!sandbox?row('Saldo tersedia',money(balance)):''}
${row('Total pesanan',money(data.subtotal??total))}${row('Promo'+(data.voucher?' · '+esc(data.voucher):''),data.discount?'−'+money(data.discount):'Rp0')}
<div class="total"><dt>Total pembayaran</dt><dd>${money(total)}</dd></div>
${receipt?row('Saldo terpotong',money(data.paidAmount))+(data.refundedAmount?row('Saldo dikembalikan',money(data.refundedAmount))+row('Dibayar setelah refund',money(data.paidAmount-data.refundedAmount)):''):''}</dl>
${!receipt&&insufficient?'<p role="alert">Saldo tidak cukup.</p>':''}</section>
${receipt?`<footer><a href="/shop">Beranda</a>${pending?'<a href="">Cek status</a>':'<a href="/shop?tab=profil">Riwayat pesanan</a>'}</footer>`:
`<footer><div><small>Total pembayaran</small><strong>${money(total)}</strong></div>
<form method="post" action="/shop/buy">${field('id',data.checkoutId)}${field('version',data.version)}
<button ${insufficient?'disabled':''}>${sandbox?'Uji beli':'Beli sekarang'}</button></form></footer>`}
</main></body></html>`
}
