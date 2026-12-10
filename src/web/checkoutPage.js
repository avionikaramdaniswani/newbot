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
  const date = receipt && new Date(data.createdAt).toLocaleString('id-ID',{
    day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'
  })
  const account = `<dl>${row('Nickname',data.nickname)}${row('User ID',uid)}${row('Server ID',zone)}
    ${data.region ? row('Region',data.region) : ''}</dl>`
  const promo = data.discount ? row(receipt && data.voucher ? 'Voucher '+esc(data.voucher) : 'Potongan voucher','−'+money(data.discount)) : ''
  const product = `<div class="item"><span>${esc(receipt ? data.pack : data.name)}</span><b>${money(data.subtotal ?? total)}</b></div>`
  const slip = () => `<header><a href="/shop?tab=profil">← Pesanan</a>
    <button id="print" hidden>Cetak / PDF</button></header>
    <article>
      <div class="merchant"><b>SeaBot</b><div>${sandbox?'SIMULASI · TANPA DEBIT':'STRUK PEMBELIAN'}</div></div>
      <section><div class="status"><span>No. ${esc(ref)}</span><strong class="${esc(data.status)}">${sandbox && data.status==='done'?'Simulasi berhasil':title}</strong></div>
      <time>${esc(date)} WIB</time>${pending ? `<p role="status">${description}</p>` : ''}</section>
      <section><h1>${esc(data.variant)}</h1>${account}</section>
      <section>${product}<dl>${promo}</dl>
      <div class="sum"><span>${sandbox?'Total simulasi':'Total pesanan'}</span><b>${money(total)}</b></div>
      ${sandbox ? '' : `<dl>${row('Metode','Saldo SeaBot')}${data.refundedAmount ? row('Saldo dikembalikan',money(data.refundedAmount)) : ''}</dl>`}
      </section>
      ${data.meloTrxid ? `<div class="transaction">ID MELO<br>${esc(data.meloTrxid)}</div>` : ''}
    </article>${pending?'<a class="refresh" href="">Cek status</a>':''}
    <script defer src="/shop/print-receipt.js"></script>`
  const confirm = () => `<header><a href="${back}">← Paket</a><strong>Checkout</strong></header>
    ${sandbox?'<p class="notice">Sandbox · Saldo tidak dipotong</p>':''}
    ${error?`<p role="alert">${esc(error)}</p>`:''}
    <section><h1>${esc(data.variant)}</h1>${account}</section>
    <section>${product}
    <form action="/shop/voucher" method="post">${field('id',data.checkoutId)}
    ${data.voucher?`<strong>${esc(data.voucher)}</strong><button>Hapus</button>`:'<input name="voucher" aria-label="Kode voucher" maxlength="24" placeholder="Kode voucher" required><button>Terapkan</button>'}</form>
    <dl>${promo}</dl></section>
    ${sandbox?'':`<section class="wallet"><span>Saldo SeaBot</span><strong>${money(balance)}</strong></section>`}
    ${insufficient?'<p role="alert">Saldo tidak cukup.</p>':''}
    <footer><div><small>Total pembayaran</small><strong>${money(total)}</strong></div>
    <form method="post" action="/shop/buy">${field('id',data.checkoutId)}${field('version',data.version)}
    <button ${insufficient?'disabled':''}>${sandbox?'Uji beli':'Beli sekarang'}</button></form></footer>`
  return `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${pending ? '<meta http-equiv="refresh" content="'+(data.status==='review'?60:8)+'">' : ''}
<title>${receipt?'Struk '+esc(ref):'Checkout'} · SeaBot</title><style>
*{box-sizing:border-box}body{margin:0;font:14px/1.5 system-ui}
${baseStyles}
main,footer{max-width:510px;margin:auto}
.checkout{background:white;min-height:100dvh;padding:0 20px 110px}
header,dl div,footer,form,.item,.wallet,.sum,.status{display:flex;align-items:center;justify-content:space-between;gap:12px}
header{height:60px}a{color:var(--primary);text-decoration:none;font-weight:600}
section{padding:20px 0;border-top:1px solid var(--border)}
h1,p,dl,dd{margin:0}h1{font-size:20px;letter-spacing:-.025em;overflow-wrap:anywhere}
dt,small{color:var(--muted)}dl div{margin-top:8px;align-items:baseline}
dt{flex:0 1 auto}dd{text-align:right;font-weight:550}dd,.item span,form strong,dt{overflow-wrap:anywhere;min-width:0}
.item{align-items:baseline;font-size:16px;font-weight:650}.item b,.sum b{white-space:nowrap}
section form{margin-top:16px}
footer{position:fixed;bottom:0;left:0;right:0;background:white;border-top:1px solid var(--border);padding:14px 20px calc(14px + env(safe-area-inset-bottom))}
footer strong{display:block;font-size:18px}
button,input{font:inherit;padding:11px 14px;border:0;border-radius:10px}
button{cursor:pointer;font-weight:650;background:var(--peach);color:var(--primary)}
footer button{background:var(--primary);color:white}
button:disabled{background:#eee;color:#666;cursor:default}
input{flex:1;border:1px solid var(--border);font-size:16px;width:100%}
.notice{background:#fff2e6;padding:10px 12px;color:#863901}
[role=alert]{margin:12px 0;color:#a02626}
.receipt{max-width:430px;padding:0 16px 36px}
.receipt header button{padding:8px 0;background:none}
article{background:white;color:#252421;font:13px/1.5 "Courier New",monospace;padding:26px 22px;box-shadow:0 3px 14px #2718010d;position:relative}
article:after{content:"";position:absolute;inset:auto 0 -6px;height:7px;background:conic-gradient(from 135deg at 50% 0,white 90deg,transparent 0) 0 0/12px 7px repeat-x}
.merchant,.transaction{text-align:center;letter-spacing:.1em;font-size:11px}
.merchant b{font:800 24px/1.4 system-ui;letter-spacing:-.05em}
.merchant{padding-bottom:18px}
article section,.transaction{border-top:1px dashed #aaa59f;padding:15px 0}
article h1,article .item{font:bold 14px/1.5 "Courier New",monospace;letter-spacing:0}
article dl div{margin-top:4px}article dd{font-weight:400;max-width:65%}
article dt,time{color:#565350}article p{margin-top:8px;font:13px/1.45 system-ui}
.status{flex-wrap:wrap;gap:4px}.status strong{color:#98400d}.status .done{color:#126044}.status .failed{color:#992519}
.sum{font-size:16px;font-weight:bold;border-top:1px solid #333;margin-top:12px;padding-top:10px}
.transaction{letter-spacing:0;overflow-wrap:anywhere;padding-bottom:0}
.refresh{display:block;text-align:center;margin-top:24px}
@media(max-width:370px){article{padding:20px 14px}.sum{font-size:14px}.receipt{padding-inline:10px}}
@media print{body{background:white}header,.refresh,article:after{display:none}.receipt{padding:0;max-width:80mm}article{padding:3mm;box-shadow:none;break-inside:avoid}article dt,.status strong,time{color:black}}
</style></head><body><main class="${receipt?'receipt':'checkout'}">${receipt?slip():confirm()}</main></body></html>`
}
