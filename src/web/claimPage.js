const rupiah = new Intl.NumberFormat('id-ID')
const escape = value => String(value ?? '').replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char])

export function claimPage({ token, item, order, error }) {
  let body = ''
  if (order) {
    const formEntries = Array.isArray(order.formData) && order.formData.length
      ? order.formData
      : (order.userId ? [{ label: 'User ID', value: order.userId }, { label: 'Server', value: order.server || '-' }] : [])
    body = `<section class="panel">
      <div class="panel-head">
        <div>
          <span class="pill pill-ok"><span class="dot"></span>Berhasil</span>
          <h1>Klaim Flash Sale Berhasil</h1>
        </div>
      </div>
      <div class="panel-body">
        <p class="muted">Pembayaran saldo berhasil diproses dan konfirmasi telah dikirim ke WhatsApp.</p>
        <div class="summary">
          <div><span>ID Order</span><code class="mono-tag">${escape(order.orderId)}</code></div>
          <div><span>Item</span><strong>${escape(order.itemName)}</strong></div>
          <div><span>Harga</span><strong class="num">Rp${rupiah.format(order.price)}</strong></div>
          ${formEntries.map(f => `<div><span>${escape(f.label)}</span><code class="mono-tag">${escape(f.value)}</code></div>`).join('')}
        </div>
        <p class="hint">Kamu boleh menutup halaman ini dan kembali ke WhatsApp.</p>
      </div>
    </section>`
  } else if (error || !item) {
    body = `<section class="panel">
      <div class="panel-head">
        <div>
          <span class="pill pill-err"><span class="dot"></span>Tidak Tersedia</span>
          <h1>Form Tidak Berlaku</h1>
        </div>
      </div>
      <div class="panel-body">
        <p class="muted">${escape(error || 'Sesi klaim sudah berakhir atau item flash sale habis.')}</p>
        <p class="hint" style="margin-top:12px">Kembali ke WhatsApp lalu ketik <code class="mono-tag">.fs</code> untuk melihat promo aktif.</p>
      </div>
    </section>`
  } else {
    const fields = Array.isArray(item.formFields) ? item.formFields : ['User ID', 'Server']
    const inputsHtml = fields.map((label, i) => `
      <div>
        <label for="f-${i}">${escape(label)}</label>
        <input id="f-${i}" name="field_${i}" type="text" placeholder="Masukkan ${escape(label)}" required ${i === 0 ? 'autofocus' : ''}>
      </div>`).join('')
    body = `<section class="panel">
      <div class="panel-head">
        <div>
          <span class="pill pill-warn"><span class="dot"></span>Flash Sale</span>
          <h1>${escape(item.name)}</h1>
        </div>
      </div>
      <div class="panel-body">
        <div class="price-bar num">
          <span class="strike">Rp${rupiah.format(item.normalPrice)}</span>
          <strong>Rp${rupiah.format(item.salePrice)}</strong>
          <span class="mono-tag">Stok: ${item.stock}</span>
        </div>
        <form class="form-stack" method="POST" action="/fs-claim">
          <input type="hidden" name="token" value="${escape(token)}">
          ${inputsHtml}
          <button type="submit" class="btn btn-primary">Klaim Sekarang</button>
        </form>
      </div>
    </section>`
  }

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Klaim Flash Sale · SeaBot</title>
<style>
  :root {
    --bg: #f4f4f5;
    --surface: #ffffff;
    --border: #e4e4e7;
    --text: #09090b;
    --muted: #71717a;
    --primary: #18181b;
    --primary-hover: #27272a;
  }
  * { box-sizing: border-box }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 16px; background: var(--bg); color: var(--text); font: 13.5px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif; -webkit-font-smoothing: antialiased }
  .wrap { width: min(100%, 420px); display: grid; gap: 12px }
  .brand { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 14px; color: var(--text); padding: 0 2px }
  .brand-dot { width: 22px; height: 22px; border-radius: 6px; background: #09090b; color: #fafafa; display: grid; place-items: center; font-weight: 800; font-size: 12px }
  .panel { background: var(--surface); border: 1px solid var(--border); border-radius: 8px; overflow: hidden }
  .panel-head { padding: 16px 18px; border-bottom: 1px solid var(--border) }
  .panel-head h1 { margin: 8px 0 0; font-size: 17px; font-weight: 700; letter-spacing: -.02em; line-height: 1.25 }
  .panel-body { padding: 18px }
  .muted { margin: 0; color: var(--muted) }
  .pill { display: inline-flex; align-items: center; gap: 6px; padding: 2px 8px; border-radius: 999px; font-size: 11.5px; font-weight: 600; border: 1px solid transparent }
  .pill .dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor }
  .pill-ok { background: #ecfdf5; color: #047857; border-color: #a7f3d0 }
  .pill-warn { background: #fffbeb; color: #b45309; border-color: #fde68a }
  .pill-err { background: #fef2f2; color: #b91c1c; border-color: #fecaca }
  .mono-tag { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; padding: 2px 6px; border-radius: 4px; background: #f4f4f5; border: 1px solid var(--border); color: var(--text) }
  .num { font-variant-numeric: tabular-nums }
  .price-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding-bottom: 14px; margin-bottom: 14px; border-bottom: 1px solid var(--border) }
  .price-bar strong { font-size: 16px }
  .strike { color: var(--muted); text-decoration: line-through; font-size: 12.5px }
  .form-stack { display: grid; gap: 12px }
  .form-stack > div { display: grid; gap: 5px }
  label { font-weight: 500; font-size: 12.5px }
  input { width: 100%; padding: 9px 10px; border: 1px solid var(--border); border-radius: 6px; font: inherit; background: #fff; color: var(--text); transition: border-color .12s, box-shadow .12s }
  input:focus { outline: 0; border-color: #18181b; box-shadow: 0 0 0 2px rgba(24,24,27,.1) }
  .btn { width: 100%; padding: 9px 14px; border: 0; border-radius: 6px; font: inherit; font-weight: 600; font-size: 13px; cursor: pointer; transition: background .12s }
  .btn-primary { background: var(--primary); color: #fff; margin-top: 4px }
  .btn-primary:hover { background: var(--primary-hover) }
  .summary { display: grid; gap: 8px; padding: 12px 14px; border-radius: 6px; background: #fafafa; border: 1px solid var(--border); margin: 14px 0 }
  .summary div { display: flex; justify-content: space-between; align-items: center; gap: 12px }
  .summary span { color: var(--muted); font-size: 12.5px }
  .hint { margin: 0; font-size: 12px; color: var(--muted) }
</style>
</head>
<body>
  <div class="wrap">
    <div class="brand"><span class="brand-dot" aria-hidden="true">S</span>SeaBot Flash Sale</div>
    ${body}
  </div>
</body>
</html>`
}
