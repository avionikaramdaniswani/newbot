const rupiah = new Intl.NumberFormat('id-ID')
const escape = value => String(value ?? '').replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char])

export function claimPage({ token, item, order, error }) {
  let body = ''
  if (order) {
    body = `<section class="card">
      <span class="badge ok">Berhasil</span>
      <h1>Klaim Flash Sale Berhasil</h1>
      <p>Order kamu sudah masuk dan konfirmasi telah dikirim ke WhatsApp.</p>
      <div class="summary">
        <div><span>ID Order</span><strong>${escape(order.orderId)}</strong></div>
        <div><span>Item</span><strong>${escape(order.itemName)}</strong></div>
        <div><span>Harga</span><strong>Rp${rupiah.format(order.price)}</strong></div>
        <div><span>User ID</span><strong>${escape(order.userId)}</strong></div>
        <div><span>Server</span><strong>${escape(order.server)}</strong></div>
      </div>
      <p class="hint">Kamu boleh menutup halaman ini dan kembali ke chat WhatsApp.</p>
    </section>`
  } else if (error || !item) {
    body = `<section class="card">
      <span class="badge err">Tidak Tersedia</span>
      <h1>Form Tidak Berlaku</h1>
      <p>${escape(error || 'Sesi klaim sudah berakhir atau item flash sale habis.')}</p>
      <p class="hint">Kembali ke WhatsApp lalu ketik <code>.fs</code> untuk melihat promo aktif.</p>
    </section>`
  } else {
    body = `<section class="card">
      <span class="badge">Flash Sale</span>
      <h1>${escape(item.name)}</h1>
      <p class="price"><s>Rp${rupiah.format(item.normalPrice)}</s> <strong>Rp${rupiah.format(item.salePrice)}</strong> · Stok: ${item.stock}</p>
      <form method="POST" action="/fs-claim">
        <input type="hidden" name="token" value="${escape(token)}">
        <label for="userId">User ID</label>
        <input id="userId" name="userId" type="text" placeholder="Contoh: 12345678" required autofocus>
        <label for="server">Server</label>
        <input id="server" name="server" type="text" placeholder="Contoh: 1234" required>
        <button type="submit">Klaim Sekarang</button>
      </form>
    </section>`
  }

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Klaim Flash Sale · SeaBot</title>
<style>
  * { box-sizing: border-box }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 18px; background: #fffaf6; color: #2e241e; font: 16px/1.5 Inter, system-ui, sans-serif }
  .card { width: min(100%, 420px); background: #fff; border: 1px solid #f1e2d8; border-radius: 20px; padding: 24px; box-shadow: 0 10px 28px #78391710 }
  h1 { margin: 10px 0 6px; font-size: 1.4rem; line-height: 1.2 }
  p { margin: 0 0 14px; color: #66554a }
  .price strong { color: #783917; font-size: 1.15rem }
  .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; background: #ffedd7; color: #79451e; font-size: .82rem; font-weight: 700 }
  .badge.ok { background: #edf6e9; color: #2d6438 }
  .badge.err { background: #fdecec; color: #8c2626 }
  form { display: grid; gap: 10px; margin-top: 12px }
  label { font-weight: 600; font-size: .92rem }
  input { padding: 11px 12px; border: 1px solid #e4cfc1; border-radius: 10px; font: inherit; background: #fffaf6; color: #2e241e }
  button { margin-top: 6px; padding: 12px 16px; border: 0; border-radius: 10px; background: #783917; color: #fff; font: inherit; font-weight: 700; cursor: pointer }
  button:hover { background: #5f2c11 }
  .summary { display: grid; gap: 8px; padding: 14px; border-radius: 12px; background: #fffaf6; border: 1px solid #f1e2d8; margin: 12px 0 }
  .summary div { display: flex; justify-content: space-between; gap: 12px }
  .summary span { color: #66554a }
  .hint { font-size: .88rem; margin-top: 12px }
</style>
</head>
<body>${body}</body>
</html>`
}
