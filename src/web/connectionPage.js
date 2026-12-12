import { baseStyles } from './baseStyles.js'
import { variantImageUrl } from './variantImages.js'
import { groupVipPackages } from './catalog.js'
const pages = {
  dashboard: ['Ringkasan', 'Aktivitas bot dan pesanan yang perlu ditangani.', 'home', 'Utama'],
  pesanan: ['Pesanan', 'Tindak lanjuti permintaan pelanggan.', 'send', 'Toko'],
  banner: ['Banner', 'Atur gambar dan urutan carousel di beranda toko.', 'sidebar', 'Toko'],
  katalog: ['Katalog', 'Atur produk dan nominal di panel pengguna.', 'sidebar', 'Toko'],
  flashsale: ['Flash Sale', 'Kelola harga promo, stok, dan masa aktif.', 'tag', 'Toko'],
  grup: ['Grup', 'Daftar grup dan kontrol per grup.', 'users', 'Bot WhatsApp'],
  pengguna: ['Pengguna', 'Daftar pengguna dan saldo akun.', 'user', 'Bot WhatsApp'],
  koneksi: ['Koneksi', 'Perangkat WhatsApp dan pengiriman pesan tes.', 'link', 'Bot WhatsApp'],
  log: ['Log aktivitas', 'Pesan masuk terbaru.', 'activity', 'Bot WhatsApp'],
  pengaturan: ['Pengaturan', 'Nomor owner dan URL publik.', 'settings', 'Bot WhatsApp']
}

const icons = {
  home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
  activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
  sidebar: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/>'
}

const iconSvg = (name, size = 16) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] ?? ''}</svg>`

export function connectionPage({ status, image, code, view, activity, vip, vipCatalog, bannerIds = [], pendingTopup = 0, pendingFlash = 0, orders = [], orderTab, products = {}, tab, ownerNumber = '', publicUrl = '', saved, flashSalesData, groupsData, usersData, coinMarket }) {
  const page = Object.hasOwn(pages, view) ? view : 'dashboard'
  const [title, description] = pages[page]
  const online = status === 'Terhubung'
  const statusPill = `<span class="pill ${online ? 'pill-ok' : 'pill-warn'}"><span class="dot"></span>${status}</span>`

  const groups = ['Utama', 'Toko', 'Bot WhatsApp']
  const navigation = groups.map(group => {
    const links = Object.entries(pages)
      .filter(([, [, , , g]]) => g === group)
      .map(([id, [label, , icon]]) =>
        `<a href="?view=${id}" title="${label}" ${id === page ? 'aria-current="page"' : ''}>${iconSvg(icon)}<span class="nav-label">${label}</span>${id === 'pesanan' && pendingTopup + pendingFlash ? `<b class="pending-count">${pendingTopup + pendingFlash}</b>` : ''}</a>`)
      .join('')
    return `<div class="nav-group"><div class="nav-heading">${group}</div>${links}</div>`
  }).join('')

  const formatTime = new Intl.DateTimeFormat('id-ID', { timeStyle: 'medium', timeZone: 'Asia/Jakarta' })
  const rupiah = new Intl.NumberFormat('id-ID')
  const escape = value => String(value).replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char])

  const fsNotices = {
    added: '<div class="alert alert-ok">Item flash sale berhasil disimpan.</div>',
    toggled: '<div class="alert alert-ok">Status item flash sale diperbarui.</div>',
    deleted: '<div class="alert alert-ok">Item flash sale dihapus.</div>',
    order_updated: '<div class="alert alert-ok">Status order flash sale diperbarui.</div>',
    order_deleted: '<div class="alert alert-ok">Order flash sale dihapus.</div>',
    order_cleared: '<div class="alert alert-ok">Semua daftar order flash sale dibersihkan.</div>',
    invalid: '<div class="alert alert-err">Data tidak valid. Periksa kode, harga, stok, dan durasi.</div>'
  }

  const now = Date.now()
  const fsItems = flashSalesData?.items ?? []
  const fsOrders = flashSalesData?.orders ?? []
  const fsNotice = fsNotices[flashSalesData?.fsSaved] ?? ''

  const fsItemRows = fsItems.map(item => {
    const isUnlimited = item.endsAt == null
    const expired = !isUnlimited && item.endsAt <= now
    const statusLabel = !item.active ? 'Nonaktif' : item.stock <= 0 ? 'Habis' : expired ? 'Berakhir' : 'Aktif'
    const isLive = item.active && item.stock > 0 && !expired
    const minsLeft = isUnlimited ? 0 : Math.max(1, Math.ceil((item.endsAt - now) / 60000))
    const fieldsList = Array.isArray(item.formFields) ? item.formFields : ['User ID', 'Server']
    const fieldsStr = fieldsList.join(', ')
    return `<tr data-search="${escape((item.code + ' ' + item.name + ' ' + (item.description || '')).toLowerCase())}">
      <td><div class="cell-main"><strong>${escape(item.name)}</strong><code class="mono-tag">${escape(item.code)}</code></div><div class="cell-sub">Form: ${fieldsStr ? escape(fieldsStr) : 'Tanpa form'}${item.description ? ' · ' + escape(item.description) : ''}</div></td>
      <td class="num"><span class="strike">Rp${rupiah.format(item.normalPrice)}</span> <strong>Rp${rupiah.format(item.salePrice)}</strong></td>
      <td class="num">${item.stock}<div class="cell-sub">Maks ${item.maxPerUser ?? 1}x/user</div></td>
      <td><span class="pill ${isLive ? 'pill-ok' : 'pill-muted'}">${statusLabel}</span>${isLive ? `<div class="cell-sub">${isUnlimited ? 'Unlimited' : `${minsLeft}m lagi`}</div>` : ''}</td>
      <td class="actions-cell">
        <button type="button" class="btn btn-ghost btn-xs js-fs-edit"
          data-code="${escape(item.code)}"
          data-name="${escape(item.name)}"
          data-normal="${item.normalPrice}"
          data-sale="${item.salePrice}"
          data-stock="${item.stock}"
          data-duration="${minsLeft}"
          data-maxuser="${item.maxPerUser ?? 1}"
          data-fields="${escape(fieldsStr)}"
          data-desc="${escape(item.description ?? '')}">Edit</button>
        <form method="POST" action="/flash-sale/toggle"><input type="hidden" name="code" value="${escape(item.code)}"><input type="hidden" name="active" value="${item.active ? '0' : '1'}"><button type="submit" class="btn btn-ghost btn-xs">${item.active ? 'Matikan' : 'Aktifkan'}</button></form>
        <button type="button" class="btn btn-danger-ghost btn-xs js-fs-del" data-code="${escape(item.code)}" data-name="${escape(item.name)}">Hapus</button>
      </td>
    </tr>`
  }).join('')

  const fsOrderRows = fsOrders.map(order => {
    const isFinal = order.status === 'done' || order.status === 'cancelled'
    const formEntries = Array.isArray(order.formData) && order.formData.length
      ? order.formData
      : (order.userId ? [{ label: 'User ID', value: order.userId }, { label: 'Server', value: order.server || '-' }] : [])
    const formCell = formEntries.length
      ? `<div class="cell-main">${formEntries.map(f => `<code class="mono-tag">${escape(f.label)}: ${escape(f.value)}</code>`).join('')}</div>`
      : '<span class="muted">—</span>'
    const formSearch = formEntries.map(f => f.value).join(' ')
    const actionCell = isFinal
      ? `<span class="muted" style="font-size:12px">Terkunci</span><button type="button" class="btn btn-danger-ghost btn-xs js-fs-order-del" data-order-id="${escape(order.orderId)}">Hapus</button>`
      : `<form method="POST" action="/flash-sale/order-status"><input type="hidden" name="orderId" value="${escape(order.orderId)}"><input type="hidden" name="status" value="done"><button type="submit" class="btn btn-ghost btn-xs">Selesai</button></form>
         <form method="POST" action="/flash-sale/order-status"><input type="hidden" name="orderId" value="${escape(order.orderId)}"><input type="hidden" name="status" value="cancelled"><button type="submit" class="btn btn-danger-ghost btn-xs">Batal</button></form>
         <button type="button" class="btn btn-danger-ghost btn-xs js-fs-order-del" data-order-id="${escape(order.orderId)}">Hapus</button>`
    return `<tr data-search="${escape((order.orderId + ' ' + order.itemName + ' ' + order.code + ' ' + order.buyerPhone + ' ' + formSearch).toLowerCase())}">
      <td><code class="mono-tag">${escape(order.orderId)}</code><div class="cell-sub">${formatTime.format(order.createdAt)} WIB</div></td>
      <td><strong>${escape(order.itemName)}</strong><div class="cell-sub">Rp${rupiah.format(order.price)} · ${escape(order.code)}</div></td>
      <td>${escape(order.buyerPhone)}</td>
      <td>${formCell}</td>
      <td><span class="pill ${order.status === 'done' ? 'pill-ok' : order.status === 'cancelled' ? 'pill-err' : 'pill-warn'}">${escape(order.status)}</span></td>
      <td class="actions-cell">${actionCell}</td>
    </tr>`
  }).join('')

  const grpNotices = {
    rvo: '<div class="alert alert-ok">Pengaturan RVO grup diperbarui.</div>',
    moderation: '<div class="alert alert-ok">Pengaturan moderasi grup diperbarui.</div>',
    moderation_error: '<div class="alert alert-err">Pengaturan tidak valid. Batas Warn harus antara 1 dan 100.</div>',
    setting: '<div class="alert alert-ok">Pengaturan chat grup diperbarui.</div>',
    left: '<div class="alert alert-ok">Bot berhasil keluar dari grup.</div>',
    err: '<div class="alert alert-err">Aksi gagal. Pastikan bot terhubung dan menjadi admin grup.</div>'
  }
  const grpItems = groupsData?.items ?? []
  const grpNotice = grpNotices[groupsData?.notice] ?? ''
  const groupLink = (id, tab) => '?view=grup&group=' + encodeURIComponent(id) + '&tab=' + tab
  const selectedGroup = grpItems.find(group => group.id === groupsData?.selected)
  const tabs = { ringkasan: 'Ringkasan', moderasi: 'Moderasi', pengaturan: 'Pengaturan' }
  const groupTab = Object.hasOwn(tabs, groupsData?.tab ?? '') ? groupsData.tab : 'ringkasan'
  const grpRows = grpItems.map(g => `<tr data-search="${escape((g.subject + ' ' + g.id).toLowerCase())}">
    <td><strong>${escape(g.subject)}</strong></td>
    <td class="num">${g.size ?? '—'}</td>
    <td><a class="btn btn-ghost btn-xs" href="${escape(groupLink(g.id, 'ringkasan'))}">Lihat</a></td>
  </tr>`).join('')

  function groupDetail(g) {
    const jid = `<input type="hidden" name="jid" value="${escape(g.id)}">`
    const row = (title, description, control) => `<div class="group-detail-row"><div><strong>${title}</strong><p class="muted">${description}</p></div>${control}</div>`
    const toggle = (action, name, enabled) => `<form method="POST" action="${action}">${jid}
      <button class="btn btn-ghost btn-xs" name="${name}" value="${enabled ? '0' : '1'}">${enabled ? 'Nonaktifkan' : 'Aktifkan'}</button></form>`
    const chat = !g.live ? 'Offline' : g.announce ? 'Hanya admin' : 'Terbuka'
    const panels = {
      ringkasan: row('ID grup', escape(g.id), '') + row('Anggota', escape(g.size ?? 'Belum tersedia'), '')
        + row('Status chat', chat, ''),
      moderasi: row('RVO', g.rvo ? 'Aktif' : 'Nonaktif', toggle('/groups/rvo', 'rvo', g.rvo))
        + row('Anti-delete', g.antiDelete ? 'Aktif' : 'Nonaktif', toggle('/groups/moderation', 'antiDelete', g.antiDelete))
        + row('Batas Warn', 'Jumlah peringatan sebelum admin diberi tahu.', `<form method="POST" action="/groups/moderation">${jid}
          <input class="group-warn-input" type="number" name="warnLimit" value="${escape(g.warnLimit ?? 3)}" min="1" max="100" required aria-label="Batas Warn">
          <button class="btn btn-primary btn-xs">Simpan</button></form>`),
      pengaturan: g.live ? row('Izin kirim pesan', chat, `<form method="POST" action="/groups/setting">${jid}
          <button class="btn btn-ghost btn-xs" name="setting" value="${g.announce ? 'not_announcement' : 'announcement'}">${g.announce ? 'Buka Chat' : 'Tutup Chat'}</button></form>`)
        + row('Keanggotaan bot', 'Keluarkan SeaBot dari grup ini.', `<button type="button" class="btn btn-danger-ghost btn-xs js-grp-leave" data-jid="${escape(g.id)}" data-name="${escape(g.subject)}">Keluarkan bot</button>`)
        : '<div class="empty">Pengaturan WhatsApp tersedia saat bot terhubung ke grup.</div>'
    }
    return `<section class="panel"><div class="panel-head"><div>
      <a class="group-back" href="?view=grup">← Kembali ke daftar grup</a><h2>${escape(g.subject)}</h2>
      </div></div><nav class="group-tabs" aria-label="Detail grup">${Object.entries(tabs).map(([id,label]) =>
        `<a href="${escape(groupLink(g.id,id))}" ${id === groupTab ? 'aria-current="page"' : ''}>${label}</a>`).join('')}
      </nav><div class="group-detail">${panels[groupTab]}</div></section>`
  }

  const usrNotices = {
    missing: '<div class="alert alert-err">Pengguna tidak ditemukan. <a href="?view=pengguna">Kembali ke daftar pengguna</a></div>',
    updated: '<div class="alert alert-ok">Data pengguna berhasil diperbarui.</div>',
    deleted: '<div class="alert alert-ok">Pengguna berhasil dihapus.</div>',
    invalid: '<div class="alert alert-err">Data tidak valid. Nama wajib diisi, saldo minimal 0, dan coin berupa angka bulat.</div>'
  }
  const usrItems = usersData?.items ?? []
  const usrNotice = usrNotices[usersData?.notice] ?? ''
  const userLink = (lid, tab) => '?view=pengguna&user=' + encodeURIComponent(lid) + '&tab=' + tab
  const selectedUser = usrItems.find(user => user.lid === usersData?.selected)
  const userTabs = { ringkasan: 'Ringkasan', pengaturan: 'Pengaturan' }
  const userTab = usersData?.tab === 'pengaturan' ? 'pengaturan' : 'ringkasan'
  const usrRows = usrItems.map(u => `<tr data-search="${escape((u.name + ' ' + u.phone + ' ' + u.lid).toLowerCase())}">
    <td><strong>${escape(u.name)}</strong></td>
    <td class="num">${rupiah.format(u.coin)} coin</td>
    <td><a class="btn btn-ghost btn-xs" href="${escape(userLink(u.lid, 'ringkasan'))}">Lihat</a></td>
  </tr>`).join('')

  function userDetail(u) {
    const row = (label, value) => `<div class="group-detail-row"><strong>${label}</strong><span>${value}</span></div>`
    const panels = {
      ringkasan: row('ID pengguna', escape(u.lid)) + row('Nomor', u.phone ? '+' + escape(u.phone) : 'Belum tersedia')
        + row('Saldo', 'Rp' + rupiah.format(u.saldo)) + row('Coin', rupiah.format(u.coin) + ' coin'),
      pengaturan: `<form class="form-stack user-settings" method="POST" action="/users/edit">
        <input type="hidden" name="lid" value="${escape(u.lid)}">
        <div><label for="usr-name">Nama</label><input id="usr-name" name="name" value="${escape(u.name)}" maxlength="80" required></div>
        <div><label for="usr-saldo">Saldo (Rp)</label><input id="usr-saldo" name="saldo" type="number" value="${u.saldo}" min="0" required></div>
        <div><label for="usr-coin">Coin</label><input id="usr-coin" name="coin" type="number" value="${u.coin}" required></div>
        <div><button type="submit" class="btn btn-primary">Simpan Perubahan</button></div>
      </form><div class="group-detail-row"><div><strong>Hapus pengguna</strong><p class="muted">Data profil, saldo, dan coin akan dihapus.</p></div>
        <button type="button" class="btn btn-danger-ghost btn-xs js-usr-del" data-lid="${escape(u.lid)}" data-name="${escape(u.name)}">Hapus pengguna</button></div>`
    }
    return `<section class="panel"><div class="panel-head"><div>
      <a class="group-back" href="?view=pengguna">← Kembali ke daftar pengguna</a><h2>${escape(u.name)}</h2>
      </div></div><nav class="group-tabs" aria-label="Detail pengguna">${Object.entries(userTabs).map(([id, label]) =>
        `<a href="${escape(userLink(u.lid, id))}" ${id === userTab ? 'aria-current="page"' : ''}>${label}</a>`).join('')}
      </nav><div class="group-detail">${panels[userTab]}</div></section>`
  }

  const logRows = activity.events.map(({ time, name, sender, group, preview }) =>
    `<div class="feed-row">
      <div class="feed-meta">
        <strong>${escape(name || sender)}</strong>
        <span class="cell-sub">${escape([name && sender, group ? 'Grup' : 'DM'].filter(Boolean).join(' · '))}</span>
        <time>${formatTime.format(time)}</time>
      </div>
      <div class="feed-msg">${escape(preview)}</div>
    </div>`).join('')

  const logPanel = `<section class="panel">
    <div class="panel-head"><div><h2>Pesan masuk</h2></div><span class="mono-tag">${activity.events.length} log</span></div>
    ${logRows ? '<div class="feed">' + logRows + '</div>' : '<div class="empty">Belum ada pesan masuk.</div>'}
  </section>`

  const trendText = coinMarket
    ? (coinMarket.ratePer100 > coinMarket.prevRatePer100 ? 'Naik' : coinMarket.ratePer100 < coinMarket.prevRatePer100 ? 'Turun' : 'Stabil')
    : 'Stabil'

  const category = ['sosmed','vip'].includes(tab) ? tab : 'game'
  const storeTabs = (view, options, current) => `<nav class="group-tabs">${options.map(([key,label]) => `<a href="?view=${view}&tab=${key}" ${key === current ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav>`
  function productForm(id = '', product = {}) {
    return `<form class="form-grid panel-body" method="post" action="/admin/catalog">
      <input type="hidden" name="category" value="${category}">
      <label>Kode<input name="id" value="${escape(id)}" pattern="[a-z][a-z0-9_-]{1,23}" required ${id ? 'readonly' : ''}></label>
      <label>Nama produk<input name="name" value="${escape(product.name || '')}" maxlength="60" required></label>
      <label>Satuan<input name="currency" value="${escape(product.currency || '')}" required maxlength="32"></label>
      <label>Nominal, pisahkan dengan koma<input name="quantities" value="${escape((product.packs || []).join(', '))}" required></label>
      <button class="btn btn-primary">Simpan produk</button></form>`
  }
  const vipNotices = {
    melo_status:'Status Melo belum bisa diperiksa. Coba lagi nanti.',
    vip_config:'Periksa konfigurasi VIPayment, kode paket, ID, dan server.',
    vip_status:'Status VIPayment belum bisa diperiksa.',
    vip_nickname:'Nickname belum bisa diperiksa. Cek ID dan server.',
    vip_review:'Hasil pengiriman belum pasti. Cocokkan transaksi di VIPayment sebelum memproses ulang.'
  }
  function vipActions(order) {
    if (order.provider === 'melo') {
      return ['review','processing'].includes(order.status) ? `<form method="post" action="/admin/topup/melo"><input type="hidden" name="id" value="${escape(order._id)}"><button class="btn btn-ghost">Cek status Melo</button></form>` : ''
    }
    if (order.game !== 'ml') return ''
    const button = (action,label) => `<button class="btn btn-ghost" name="action" value="${action}">${label}</button>`
    const actions = order.status === 'processing' ? button('status','Cek status VIPayment')
      : order.status === 'pending' && vip?.configured && vip.service(order.pack)
        ? (vip.nicknameEnabled ? button('nickname','Cek nickname') : '') + button('send','Kirim ke VIPayment')
        : ''
    return actions ? `<form method="post" action="/admin/topup/vipayment"><input type="hidden" name="id" value="${escape(order._id)}">${actions}</form>` : ''
  }
  const topupRows = orders.map(o => `<tr><td><strong>${escape(o.game.toUpperCase())} · ${escape(o.pack)}</strong><div class="cell-sub">${escape(o.account)}${o.nickname ? ` · ${escape(o.nickname)}` : ''}${o.vipTrxid ? ` · ${escape(o.vipTrxid)}` : ''}</div></td><td><a href="https://wa.me/${escape(o.phone)}">+${escape(o.phone)}</a><div class="cell-sub">${o.verified ? 'Login WhatsApp' : 'Tamu'}</div></td><td>${escape(o.createdAt.toLocaleString('id-ID',{timeZone:'Asia/Jakarta'}))} WIB</td><td>${o.status === 'pending' ? `<form method="post" action="/admin/topup/complete"><input type="hidden" name="id" value="${escape(o._id)}"><button class="btn btn-ghost">Tandai selesai</button></form>` : ({ queued:'Menunggu dikirim', review:'Perlu diperiksa', processing:'Diproses pemasok', failed:'Pesanan gagal', done:'Selesai' })[o.status] || '—'}${o.meloError ? `<small class="cell-sub">Melo · ${escape(o.meloError)}</small>` : ""}${vipActions(o)}</td></tr>`).join('')
  function gameCatalog() {
    const groups = groupVipPackages(vipCatalog.result.items || [])
    const selected = groups.find(([group]) => group === vipCatalog.variant)
    const gameUrl = '/?view=katalog&tab=game'
    const variantUrl = group => gameUrl + '&amp;variant=' + encodeURIComponent(group)
    const pricingFields = `          <input type="hidden" name="tier" value="basic">
          <label>Margin (%)<input type="number" min="0" max="1000" step="0.01" name="margin" required value="${vipCatalog.pricing?.margin ?? 0}"></label>
`
    if (!selected) return `<section class="panel"><div class="panel-head"><h2>Game</h2></div>
      <div class="panel-body vip-image-grid">${groups.map(([group, items]) => `<a class="vip-image-card" href="${variantUrl(group)}">
        <img src="${variantImageUrl(group)}" alt="" width="64" height="64" onerror="this.hidden=true">
        <strong>${escape(group)}</strong><small>${items.length} layanan</small></a>`).join('') || '<p>Belum ada layanan Mobile Legends.</p>'}</div>
      ${vipCatalog.result.error ? `<p class="panel-body">${escape(vipCatalog.result.error)} ${escape(vipCatalog.result.providerMessage || '')}</p>` : ''}
      </section><section class="panel"><div class="panel-head"><h2>Margin semua game</h2></div>
      <form class="form-grid panel-body vip-settings" method="post" action="/admin/catalog/vip">${pricingFields}<label>Kode voucher ML<input name="voucher" maxlength="24" placeholder="Opsional" value="${escape(vipCatalog.pricing?.voucher || '')}"></label>
      <label>Potongan per pesanan (Rp)<input name="discount" type="number" min="0" value="${vipCatalog.pricing?.discount || ''}"></label>
      <small class="full">Berlaku berulang untuk paket dengan margin cukup. Kosongkan keduanya untuk menonaktifkan.</small>
      <button class="btn btn-primary">Simpan harga</button></form></section>`
    const [group, items] = selected
    const imageTab = vipCatalog.detail === 'settings'
    return `<a class="vip-back" href="${gameUrl}">← Semua Game</a><section class="panel vip-detail">
      <div class="panel-head vip-title"><h2>${escape(group)}</h2><small>${items.length} layanan</small></div>
      <nav class="group-tabs"><a href="${variantUrl(group)}" ${imageTab ? '' : 'aria-current="page"'}>Layanan</a>
      <a href="${variantUrl(group)}&amp;detail=settings" ${imageTab ? 'aria-current="page"' : ''}>Pengaturan</a></nav>
      ${imageTab ? `<div class="panel-body"><article class="vip-image-card">
        <img src="${variantImageUrl(group)}" alt="Pratinjau" width="64" height="64" onerror="this.hidden=true"><strong>${escape(group)}</strong>
        <form class="image-upload" data-group="${escape(group)}" data-endpoint="/admin/catalog/vip/image">
          <label>Gambar persegi<input type="file" required accept="image/jpeg,image/png,image/webp"></label><button class="btn btn-primary">Simpan gambar</button><p role="status"></p>
        </form><form method="post" action="/admin/catalog/vip/image/remove"><input type="hidden" name="group" value="${escape(group)}"><button class="btn btn-ghost">Pakai ikon bawaan</button></form>
      </article></div>` : `<form id="vipVisibility" class="vip-toolbar" method="post" action="/admin/catalog/vip/visibility">
        <input type="hidden" name="variant" value="${escape(group)}"><input type="hidden" name="codes">
        <label class="vip-search">Cari layanan<input type="search" id="vipServiceSearch" placeholder="Nama atau kode"></label>
        <label>Ubah status pilihan<select name="visibility"><option value="show">Tampil</option><option value="hide">Disembunyikan</option><option value="review">Belum ditinjau</option></select></label>
        <button class="btn btn-primary">Terapkan</button><p class="vip-feedback" role="status"></p>
      </form><form method="post" action="/admin/catalog/vip">
        <input type="hidden" name="variant" value="${escape(group)}">
        <input type="hidden" name="tier" value="${escape(vipCatalog.pricing?.tier || 'basic')}">
        <input type="hidden" name="margin" value="${vipCatalog.pricing?.margin ?? 0}">
        <div class="table-wrap"><table><thead><tr><th><input type="checkbox" id="vipSelectAll" aria-label="Pilih semua hasil"></th><th>Paket</th><th>Status shop</th><th>Modal</th><th>Harga jual</th><th>Harga khusus (Rp)</th></tr></thead><tbody>
        ${items.map(item => `<tr data-vip-service="${escape((item.name+' '+item.code).toLowerCase())}"><td><input type="checkbox" data-vip-code="${escape(item.code)}" aria-label="Pilih ${escape(item.name)}"></td><td><strong>${escape(item.name)}</strong><div class="cell-sub">${escape(item.code)}</div></td><td><span class="vip-status" data-status="${escape(item.visibility || 'review')}">${({show:'Tampil',hide:'Disembunyikan',review:'Belum ditinjau'})[item.visibility] || 'Belum ditinjau'}</span></td>
          <td>${item.cost == null ? '—' : 'Rp' + rupiah.format(item.cost)}</td><td><strong>${item.price == null ? '—' : 'Rp' + rupiah.format(item.price)}</strong>${item.checkoutReason ? `<div class="cell-sub">${escape(item.checkoutReason)}</div>` : ''}</td>
          <td><input aria-label="Harga khusus ${escape(item.code)}" type="number" min="1" name="price_${escape(item.code)}" placeholder="Ikuti margin" value="${vipCatalog.pricing?.custom?.find(entry => entry.code === item.code)?.price ?? ''}"></td></tr>`).join('')}
        </tbody></table></div><div class="panel-body vip-actions"><button class="btn btn-primary">Simpan harga khusus</button></div></form>`}
      </section>`
  }

  const panels = {
    banner: `<section class="panel"><div class="panel-head"><h2>Banner beranda</h2><span class="mono-tag">${bannerIds.length} / 8</span></div>
      <div class="panel-body">${saved === 'refresh' ? '<p>Daftar berubah. Periksa urutan terbaru.</p>' : ''}
      ${bannerIds.length < 8 ? '<form id="bannerUpload" class="form-grid"><label>Gambar banner<input type="file" required accept="image/jpeg,image/png,image/webp"></label><p>JPG, PNG, atau WebP hingga 4 MB. Gunakan rasio 1200 × 490 agar gambar tampil utuh.</p><button class="btn btn-primary">Unggah banner</button><p role="status"></p></form>' : '<p>Semua slot banner sudah terisi.</p>'}
      </div></section>${bannerIds.map((id,i) => `<section class="panel"><div class="panel-head"><strong>Banner ${i+1}</strong><form method="post" action="/admin/banners/change"><input type="hidden" name="id" value="${escape(id)}">
      <button class="btn btn-ghost" name="action" value="up" ${i === 0 ? 'disabled' : ''}>Naik</button>
      <button class="btn btn-ghost" name="action" value="down" ${i === bannerIds.length-1 ? 'disabled' : ''}>Turun</button>
      <button class="btn btn-danger-ghost" name="action" value="remove" onclick="return confirm('Hapus banner ini?')">Hapus</button></form></div>
      <img style="display:block;width:min(100%,480px)" src="/shop/banner/${escape(id)}" alt="Pratinjau banner ${i+1}"></section>`).join('') || '<p class="empty">Beranda menampilkan banner bawaan sampai kamu mengunggah gambar pertama.</p>'}`,
    katalog: `${storeTabs('katalog',[['game','Game'],['sosmed','Sosmed']],category === 'sosmed' ? 'sosmed' : 'game')}
      ${vipCatalog ? gameCatalog() : `
      <section class="panel"><details><summary class="panel-head">Tambah produk</summary>${productForm()}</details></section>
      ${Object.entries(products).filter(([,p]) => (p.category || 'game') === category).map(([id,p]) => `<section class="panel"><details><summary class="panel-head"><strong>${escape(p.name)}</strong><span>${p.packs.length} nominal · Edit</span></summary>${productForm(id,p)}</details></section>`).join('') || '<p class="empty">Belum ada produk.</p>'}`}`,
    pesanan: `${Object.hasOwn(vipNotices,saved) ? `<p class="alert alert-err">${vipNotices[saved]}</p>` : ''}${storeTabs('pesanan',[['topup','Top-up ('+pendingTopup+')'],['flash','Klaim Flash Sale ('+pendingFlash+')'],['riwayat','Top-up selesai']],orderTab)}
      ${orderTab === 'flash' ? `${fsNotice}    <section class="panel">
      <div class="panel-head">
        <div><h2>Pesanan dan klaim</h2></div>
        <div class="head-actions">
          <input type="search" class="search-input" id="fsOrderSearch" placeholder="Cari order, ID, atau nomor..." aria-label="Cari order">
          <span class="mono-tag">${fsOrders.length} order</span>
          ${fsOrders.length ? '<button type="button" class="btn btn-danger-ghost btn-xs" id="fsClearOrdersBtn">Bersihkan Semua</button>' : ''}
        </div>
      </div>
      ${fsOrderRows ? `<div class="table-wrap"><table id="fsOrdersTable"><thead><tr><th>Order</th><th>Item</th><th>Pembeli</th><th>Data Form</th><th>Status</th><th></th></tr></thead><tbody>${fsOrderRows}</tbody></table></div>` : '<div class="empty">Belum ada klaim flash sale.</div>'}
    </section>
    <div class="modal-backdrop" id="fsOrderDeleteModal" hidden>
      <div class="modal modal-sm" role="dialog" aria-modal="true" aria-labelledby="fsOrderDelTitle">
        <div class="modal-head">
          <h3 id="fsOrderDelTitle">Hapus Order?</h3>
          <button type="button" class="icon-btn" id="fsOrderDelClose" aria-label="Tutup modal">&times;</button>
        </div>
        <form class="modal-body" method="POST" action="/flash-sale/order-delete" id="fsOrderDelForm">
          <input type="hidden" name="orderId" id="fsOrderDelId">
          <p class="muted" id="fsOrderDelText">Order yang dihapus tidak bisa dikembalikan.</p>
          <div class="modal-foot" style="margin-top:16px">
            <button type="button" class="btn btn-ghost" id="fsOrderDelCancel">Batal</button>
            <button type="submit" class="btn btn-danger" id="fsOrderDelSubmit">Ya, Hapus</button>
          </div>
        </form>
      </div>
    </div>` : `<section class="panel">${topupRows ? `<div class="table-wrap"><table><thead><tr><th>Pesanan / ID akun</th><th>WhatsApp</th><th>Diajukan</th><th>Status</th></tr></thead><tbody>${topupRows}</tbody></table></div>` : '<p class="empty">Belum ada pesanan di sini.</p>'}</section>`}`,
    dashboard: `<div class="stat-strip">
      <div class="stat-item">
        <span class="stat-label">Koneksi WhatsApp</span>
        <div class="stat-value">${statusPill}</div>
        <a class="stat-link" href="?view=koneksi">Detail perangkat →</a>
      </div>
      <div class="stat-item">
        <span class="stat-label">Pesanan menunggu</span><div class="stat-value num">${pendingTopup + pendingFlash}</div><a class="stat-link" href="?view=pesanan&tab=${pendingTopup ? 'topup' : 'flash'}">Lihat pesanan →</a>
      </div>
      <div class="stat-item">
        <span class="stat-label">Pesan Hari Ini</span>
        <div class="stat-value num">${activity.today}</div>
        <span class="stat-sub">Masuk sejak start</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Kurs Coin (5m)</span>
        <div class="stat-value num">${coinMarket ? `Rp${rupiah.format(coinMarket.ratePer100)}` : 'Rp5'} <span class="stat-unit">/ 100 coin</span></div>
        <span class="stat-sub">${coinMarket ? trendText : ''}</span>
      </div>
    </div>${logPanel}`,

    koneksi: `<section class="panel">
      <div class="panel-head"><div><h2>Status Perangkat</h2></div>${statusPill}</div>
      <div class="panel-body">
        ${image ? '<p class="muted">Buka <strong>Perangkat tertaut</strong> di WhatsApp, lalu pindai QR di bawah:</p><img class="qr" alt="QR WhatsApp" src="' + image + '">' : ''}
        ${code ? '<p class="muted">Masukkan kode pairing berikut di WhatsApp:</p><code class="pair-code">' + code.replace(/[^a-zA-Z0-9-]/g, '') + '</code>' : ''}
        ${saved === 'test' ? '<p class="alert alert-ok">Pesan tes terkirim.</p>' : ''}
        ${online ? '<form class="form-grid" method="post" action="/admin/test-message"><label>Nomor penerima tes<input type="tel" name="phone" placeholder="628…" required></label><button class="btn btn-primary">Kirim pesan tes</button></form>' : ''}
        ${online ? '<p class="muted">Perangkat terhubung dan siap memproses pesan.</p>' : ''}
      </div>
    </section>`,

    log: logPanel,
    grup: `${grpNotice}
    ${selectedGroup ? groupDetail(selectedGroup) : `<section class="panel">
      <div class="panel-head">
        <div><h2>Grup WhatsApp</h2></div>
        <div class="head-actions">
          <input type="search" class="search-input" id="grpSearch" placeholder="Cari nama atau ID grup..." aria-label="Cari grup">
          <span class="mono-tag">${grpItems.length} grup</span>
        </div>
      </div>
      ${grpRows ? `<div class="table-wrap"><table id="grpTable"><thead><tr><th>Grup</th><th class="num">Anggota</th><th>Aksi</th></tr></thead><tbody>${grpRows}</tbody></table></div>` : '<div class="empty">Belum ada grup. Pastikan WhatsApp sudah terhubung.</div>'}
    </section>`}
    <div class="modal-backdrop" id="grpLeaveModal" hidden>
      <div class="modal modal-sm" role="dialog" aria-modal="true" aria-labelledby="grpLeaveTitle">
        <div class="modal-head">
          <h3 id="grpLeaveTitle">Keluar dari Grup?</h3>
          <button type="button" class="icon-btn" id="grpLeaveClose" aria-label="Tutup modal">&times;</button>
        </div>
        <form class="modal-body" method="POST" action="/groups/leave">
          <input type="hidden" name="jid" id="grpLeaveJid">
          <p class="muted" id="grpLeaveText">Bot akan keluar dari grup ini.</p>
          <div class="modal-foot" style="margin-top:16px">
            <button type="button" class="btn btn-ghost" id="grpLeaveCancel">Batal</button>
            <button type="submit" class="btn btn-danger">Ya, Keluar</button>
          </div>
        </form>
      </div>
    </div>`,
    pengguna: `${usrNotice}
    ${selectedUser ? userDetail(selectedUser) : `<section class="panel">
      <div class="panel-head">
        <div><h2>Pengguna</h2></div>
        <div class="head-actions">
          <input type="search" class="search-input" id="usrSearch" placeholder="Cari nama, nomor, atau ID..." aria-label="Cari pengguna">
          <span class="mono-tag">${usrItems.length} pengguna</span>
        </div>
      </div>
      ${usrRows ? `<div class="table-wrap"><table id="usrTable"><thead><tr><th>Pengguna</th><th class="num">Coin</th><th>Aksi</th></tr></thead><tbody>${usrRows}</tbody></table></div>` : '<div class="empty">Belum ada pengguna yang terdaftar (`.profile`).</div>'}
    </section>`}
    <div class="modal-backdrop" id="usrDeleteModal" hidden>
      <div class="modal modal-sm" role="dialog" aria-modal="true" aria-labelledby="usrDelTitle">
        <div class="modal-head">
          <h3 id="usrDelTitle">Hapus Pengguna?</h3>
          <button type="button" class="icon-btn" id="usrDelClose" aria-label="Tutup modal">&times;</button>
        </div>
        <form class="modal-body" method="POST" action="/users/delete">
          <input type="hidden" name="lid" id="usrDelLid">
          <p class="muted" id="usrDelText">Apakah Anda yakin ingin menghapus pengguna ini?</p>
          <div class="modal-foot" style="margin-top:16px">
            <button type="button" class="btn btn-ghost" id="usrDelCancel">Batal</button>
            <button type="submit" class="btn btn-danger">Ya, Hapus</button>
          </div>
        </form>
      </div>
    </div>`,

    flashsale: `${fsNotice}
    <section class="panel">
      <div class="panel-head">
        <div><h2>Katalog Flash Sale</h2><p>Kelola item promo yang tampil di perintah <code>.fs</code>.</p></div>
        <div class="head-actions">
          <input type="search" class="search-input" id="fsItemSearch" placeholder="Cari produk atau kode..." aria-label="Cari produk">
          <button type="button" class="btn btn-primary" id="fsAddBtn">+ Tambah Item</button>
        </div>
      </div>
      ${fsItemRows ? `<div class="table-wrap"><table id="fsItemsTable"><thead><tr><th>Produk</th><th class="num">Harga</th><th class="num">Stok</th><th>Status</th><th></th></tr></thead><tbody>${fsItemRows}</tbody></table></div>` : '<div class="empty">Belum ada item flash sale. Klik <strong>+ Tambah Item</strong> untuk membuat promo.</div>'}
    </section>
    <div class="modal-backdrop" id="fsModal" hidden>
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="fsModalTitle">
        <div class="modal-head">
          <h3 id="fsModalTitle">Tambah Item Flash Sale</h3>
          <button type="button" class="icon-btn" id="fsModalClose" aria-label="Tutup modal">&times;</button>
        </div>
        <form class="form-grid modal-body" method="POST" action="/flash-sale/add" id="fsForm">
          <div><label for="fs-code">Kode Item</label><input id="fs-code" name="code" type="text" placeholder="nitro" pattern="[a-zA-Z0-9_-]{2,24}" title="2-24 karakter: huruf, angka, - atau _" required></div>
          <div><label for="fs-name">Nama Produk</label><input id="fs-name" name="name" type="text" placeholder="Nitro 1 Bulan" required></div>
          <div><label for="fs-normal">Harga Normal (Rp)</label><input id="fs-normal" name="normalPrice" type="number" min="1" placeholder="150000" required></div>
          <div><label for="fs-sale">Harga Flash Sale (Rp)</label><input id="fs-sale" name="salePrice" type="number" min="1" placeholder="75000" required></div>
          <div><label for="fs-stock">Stok</label><input id="fs-stock" name="stock" type="number" min="1" placeholder="5" required></div>
          <div><label for="fs-duration">Durasi (menit, 0 = Unlimited)</label><input id="fs-duration" name="durationMinutes" type="number" min="0" placeholder="0 = Unlimited" required></div>
          <div><label for="fs-maxuser">Maks Klaim / User</label><input id="fs-maxuser" name="maxPerUser" type="number" min="1" value="1" required></div>
          <div><label for="fs-desc">Deskripsi (opsional)</label><input id="fs-desc" name="description" type="text" placeholder="Garansi full 30 hari"></div>
          <div class="full"><label for="fs-fields">Kolom Form (pisahkan dengan koma, kosongkan jika tanpa form)</label><input id="fs-fields" name="formFields" type="text" placeholder="User ID, Server" value="User ID, Server"></div>
          <div class="full modal-foot">
            <button type="button" class="btn btn-ghost" id="fsModalCancel">Batal</button>
            <button type="submit" class="btn btn-primary" id="fsSubmitBtn">Simpan Item</button>
          </div>
        </form>
      </div>
    </div>
    <div class="modal-backdrop" id="fsDeleteModal" hidden>
      <div class="modal modal-sm" role="dialog" aria-modal="true" aria-labelledby="fsDeleteTitle">
        <div class="modal-head">
          <h3 id="fsDeleteTitle">Hapus Item Flash Sale?</h3>
          <button type="button" class="icon-btn" id="fsDelClose" aria-label="Tutup modal">&times;</button>
        </div>
        <form class="modal-body" method="POST" action="/flash-sale/delete">
          <input type="hidden" name="code" id="fsDelCode">
          <p class="muted" id="fsDelText">Item yang dihapus tidak bisa dikembalikan.</p>
          <div class="modal-foot" style="margin-top:16px">
            <button type="button" class="btn btn-ghost" id="fsDelCancel">Batal</button>
            <button type="submit" class="btn btn-danger">Ya, Hapus</button>
          </div>
        </form>
      </div>
    </div>
`,

    pengaturan: `<section class="panel">
      <div class="panel-head"><div><h2>Konfigurasi Bot</h2></div></div>
      <div class="panel-body">
        ${saved === '1' ? '<div class="alert alert-ok">Pengaturan berhasil disimpan.</div>' : ''}
        ${saved === 'invalid' ? '<div class="alert alert-err">Format tidak valid. Nomor owner 8-15 digit tanpa +, URL diawali http:// atau https://.</div>' : ''}
        <form class="form-stack" method="POST" action="/settings">
          <div><label for="ownerNumber">Nomor Owner</label><input id="ownerNumber" name="ownerNumber" type="text" inputmode="numeric" placeholder="628123456789" value="${escape(ownerNumber)}"><span class="hint">Format internasional tanpa tanda + (kosongkan untuk default .env).</span></div>
          <div><label for="publicUrl">URL Publik WebView</label><input id="publicUrl" name="publicUrl" type="url" placeholder="https://nama-app.herokuapp.com" value="${escape(publicUrl)}"><span class="hint">Opsional. Dipakai untuk tombol form WebView Flash Sale.</span></div>
          <div><button type="submit" class="btn btn-primary">Simpan Perubahan</button></div>
        </form>
      </div>
    </section>`,

    tes: '<section class="panel"><div class="panel-head"><div><h2>Pesan Tes</h2></div></div><div class="empty">Form pengiriman tes tersedia setelah antrean pesan diaktifkan.</div></section>'
  }

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${['dashboard', 'koneksi', 'log'].includes(page) ? '<meta http-equiv="refresh" content="8">' : ''}
<title>${title} · SeaBot</title>
<style>
  :root {
    --bg: #fff8f2;
    --surface: #ffffff;
    --border: #efd9ca;
    --text: #362118;
    --muted: #70594e;
    --side-bg: #ffffff;
    --side-hover: #fff2e8;
    --side-active: #ffe0c9;
    --side-text: #634735;
    --primary: #a3451f;
    --primary-hover: #873a15;
    --side-w: 240px;
  }
  .group-back { display: inline-block; margin-bottom: 9px; color: var(--primary); font-weight: 650 }
  nav.group-tabs { display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 16px; border-bottom: 1px solid var(--border) }
  nav.group-tabs a { width: auto; padding: 8px 12px; border-radius: 8px }
  .group-detail { padding: 0 18px }
  .group-detail-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; padding: 16px 0 }
  .group-detail-row + .group-detail-row { border-top: 1px solid var(--border) }
  .group-detail-row form { display: flex; align-items: center; gap: 8px }
  .group-detail-row .group-warn-input { width: 5rem }
  .user-settings { max-width: 460px; padding: 18px 0 }
  * { box-sizing: border-box }
  body { margin: 0; background: var(--bg); color: var(--text); font: 13.5px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif; -webkit-font-smoothing: antialiased }
  .shell { display: flex; min-height: 100vh }
  aside {
    position: sticky; top: 0; height: 100vh; width: var(--side-w); flex-shrink: 0;
    background: var(--side-bg); color: var(--text); padding: 14px 10px; border-right: 1px solid var(--border);
    display: flex; flex-direction: column; gap: 16px; transition: width .18s ease, transform .2s ease; z-index: 40;
  }
  body.collapsed aside { width: 62px }
  .brand { display: flex; align-items: center; gap: 10px; padding: 6px 8px; font-weight: 700; font-size: 14px; letter-spacing: -.01em; white-space: nowrap; overflow: hidden }
  .brand-dot { width: 24px; height: 24px; flex-shrink: 0; border-radius: 6px; background: #ffe0c9; color: #873a15; display: grid; place-items: center; font-weight: 800; font-size: 13px }
  nav { display: grid; gap: 14px; overflow-y: auto }
  .shop-footer { margin-top:auto;flex-shrink:0 }.pending-count { margin-left:auto;background:#ffdfc9;border-radius:10px;padding:0 7px }body.collapsed .pending-count{display:none}
  .nav-group { display: grid; gap: 2px }
  .nav-heading { padding: 0 10px 4px; font-size: 10.5px; font-weight: 600; text-transform: uppercase; letter-spacing: .06em; color: #52525b; white-space: nowrap; overflow: hidden }
  nav a {
    display: flex; align-items: center; gap: 10px; padding: 7px 10px; border-radius: 6px;
    color: var(--side-text); text-decoration: none; font-weight: 500; white-space: nowrap; overflow: hidden;
    transition: background .12s, color .12s;
  }
  nav a svg { flex-shrink: 0 }
  nav a:hover { background: var(--side-hover); color: var(--primary-hover) }
  nav a[aria-current] { background: var(--side-active); color: var(--primary-hover) }
  body.collapsed .brand-text, body.collapsed .nav-label, body.collapsed .nav-heading { opacity: 0; width: 0; height: 0; padding: 0; overflow: hidden; pointer-events: none }
  .main-wrap { flex: 1; min-width: 0; display: flex; flex-direction: column }
  .topbar {
    position: sticky; top: 0; z-index: 20; height: 54px; padding: 0 24px;
    background: rgba(255,255,255,.9); backdrop-filter: blur(8px); border-bottom: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
  }
  .topbar-left { display: flex; align-items: center; gap: 12px; min-width: 0 }
  .crumb { display: flex; align-items: center; gap: 8px; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
  .crumb span { color: var(--muted) }
  .crumb strong { font-weight: 600 }
  .icon-btn { display: grid; place-items: center; width: 32px; height: 32px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text); cursor: pointer; flex-shrink: 0 }
  .icon-btn:hover { background: var(--bg) }
  main { width: min(100%, 1160px); margin: 0 auto; padding: 24px; display: grid; gap: 18px }
  .page-intro { display: none }
  .stat-strip {
    display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
    background: var(--surface); border: 1px solid var(--border); border-radius: 8px; overflow: hidden;
  }
  .stat-item { padding: 16px 18px; display: flex; flex-direction: column; gap: 6px; border-right: 1px solid var(--border) }
  .stat-item:last-child { border-right: 0 }
  .stat-label { font-size: 12px; font-weight: 500; color: var(--muted) }
  .stat-value { font-size: 20px; font-weight: 700; letter-spacing: -.02em; line-height: 1.25 }
  .stat-unit { font-size: 12.5px; font-weight: 500; color: var(--muted) }
  .stat-sub { font-size: 12px; color: var(--muted) }
  .stat-link { font-size: 12px; font-weight: 500; color: var(--text); text-decoration: none }
  .stat-link:hover { text-decoration: underline }
  .panel { background: var(--surface); border: 1px solid var(--border); border-radius: 8px; overflow: hidden }
  .panel-head { padding: 14px 18px; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; gap: 12px }
  .panel-head h2 { margin: 0; font-size: 14px; font-weight: 600 }
  .panel-head p { margin: 2px 0 0; font-size: 12.5px; color: var(--muted) }
  .panel-body { padding: 18px }
  .muted { margin: 0; color: var(--muted) }
  .empty { padding: 28px 18px; text-align: center; color: var(--muted); font-size: 13px }
  .pill { display: inline-flex; align-items: center; gap: 6px; padding: 2px 8px; border-radius: 999px; font-size: 11.5px; font-weight: 600; width: fit-content; border: 1px solid transparent }
  .pill .dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor }
  .pill-ok { background: #ecfdf5; color: #047857; border-color: #a7f3d0 }
  .pill-warn { background: #fffbeb; color: #b45309; border-color: #fde68a }
  .pill-err { background: #fef2f2; color: #b91c1c; border-color: #fecaca }
  .pill-muted { background: #f4f4f5; color: #52525b; border-color: #e4e4e7 }
  .mono-tag { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; padding: 2px 6px; border-radius: 4px; background: #f4f4f5; border: 1px solid var(--border); color: var(--text) }
  .num { font-variant-numeric: tabular-nums }
  .strike { color: var(--muted); text-decoration: line-through; font-size: 12px; margin-right: 4px }
  .table-wrap { overflow-x: auto }
  table { width: 100%; border-collapse: collapse; text-align: left; font-size: 13px }
  th { padding: 10px 18px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); background: #fafafa; border-bottom: 1px solid var(--border) }
  td { padding: 12px 18px; border-bottom: 1px solid var(--border); vertical-align: middle }
  tr:last-child td { border-bottom: 0 }
  tr:hover td { background: #fafafa }
  .cell-main { display: flex; align-items: center; gap: 8px; flex-wrap: wrap }
  .cell-sub { font-size: 12px; color: var(--muted); margin-top: 2px }
  .actions-cell { display: flex; align-items: center; justify-content: flex-end; gap: 6px; white-space: nowrap }
  .actions-cell form { margin: 0 }
  .feed { divide-y: 1px solid var(--border) }
  .feed-row { padding: 11px 18px; border-bottom: 1px solid var(--border); display: grid; gap: 3px }
  .feed-row:last-child { border-bottom: 0 }
  .feed-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap }
  .feed-meta time { margin-left: auto; font-size: 11.5px; color: var(--muted); font-variant-numeric: tabular-nums }
  .feed-msg { color: #27272a; overflow-wrap: anywhere }
  .qr { display: block; width: 220px; margin-top: 12px; border: 1px solid var(--border); border-radius: 8px; padding: 8px; background: #fff }
  .pair-code { display: inline-block; margin-top: 10px; padding: 8px 14px; background: #f4f4f5; border: 1px solid var(--border); border-radius: 6px; font-family: ui-monospace, monospace; font-size: 18px; font-weight: 700; letter-spacing: .08em }
  .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px }
  .form-stack { display: grid; gap: 14px; max-width: 440px }
  .form-grid > div, .form-stack > div { display: grid; gap: 5px }
  .full { grid-column: 1 / -1 }
  label { font-weight: 500; font-size: 12.5px; color: var(--text) }
  .hint { font-size: 11.5px; color: var(--muted) }
  input { width: 100%; padding: 8px 10px; border: 1px solid var(--border); border-radius: 6px; font: inherit; background: #fff; color: var(--text); transition: border-color .12s, box-shadow .12s }
  input:focus { outline: 0; border-color: #18181b; box-shadow: 0 0 0 2px rgba(24,24,27,.1) }
  input[readonly] { background: #f4f4f5; color: var(--muted) }
  .btn-row { display: flex; gap: 8px; align-items: center }
  .btn { display: inline-flex; align-items: center; justify-content: center; padding: 8px 14px; border: 1px solid transparent; border-radius: 6px; font: inherit; font-weight: 500; font-size: 13px; text-decoration: none; cursor: pointer; transition: background .12s }
  .btn-xs { padding: 4px 9px; font-size: 12px }
  .btn-primary { background: var(--primary); color: #fff }
  .btn-primary:hover { background: var(--primary-hover) }
  .btn-ghost { background: #fff; border-color: var(--border); color: var(--text) }
  .btn-ghost:hover { background: var(--bg) }
  .btn-danger-ghost { background: #fff; border-color: #fecaca; color: #b91c1c }
  .btn-danger-ghost:hover { background: #fef2f2 }
  .btn-danger { background: #dc2626; color: #fff }
  .btn-danger:hover { background: #b91c1c }
  .head-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap }
  .search-input { width: 210px; padding: 6px 10px; font-size: 12.5px }
  .modal-backdrop[hidden] { display: none }
  .modal-backdrop { position: fixed; inset: 0; background: rgba(9,9,11,.52); backdrop-filter: blur(2px); display: grid; place-items: center; padding: 16px; z-index: 60 }
  .modal { width: min(100%, 520px); max-height: 90vh; overflow-y: auto; background: var(--surface); border: 1px solid var(--border); border-radius: 10px; box-shadow: 0 20px 50px rgba(0,0,0,.22) }
  .modal-sm { width: min(100%, 400px) }
  .modal-head { display: flex; align-items: center; justify-content: space-between; padding: 14px 18px; border-bottom: 1px solid var(--border) }
  .modal-head h3 { margin: 0; font-size: 15px; font-weight: 600 }
  .modal-body { padding: 18px }
  .modal-foot { display: flex; justify-content: flex-end; gap: 8px; padding-top: 6px }
  .alert { padding: 10px 12px; border-radius: 6px; font-size: 13px; font-weight: 500; margin-bottom: 14px; border: 1px solid transparent }
  .alert-ok { background: #ecfdf5; color: #065f46; border-color: #a7f3d0 }
  .alert-err { background: #fef2f2; color: #991b1b; border-color: #fecaca }
  .backdrop { display: none; position: fixed; inset: 0; background: rgba(9,9,11,.45); z-index: 30 }
  @media (max-width: 960px) { .stat-strip { grid-template-columns: repeat(2, minmax(0, 1fr)) } .stat-item { border-bottom: 1px solid var(--border) } }
  @media (max-width: 768px) {
    aside { position: fixed; left: 0; top: 0; transform: translateX(-100%); width: var(--side-w) !important }
    body.drawer-open aside { transform: translateX(0) }
    body.drawer-open .backdrop { display: block }
    body.collapsed .brand-text, body.collapsed .nav-label, body.collapsed .nav-heading { opacity: 1; width: auto; height: auto }
    .topbar { padding: 0 16px }
    main { padding: 16px }
    .panel-head { flex-direction: column; align-items: flex-start }
    .head-actions { width: 100% }
    .search-input { flex: 1; min-width: 0 }
    .form-grid, .stat-strip { grid-template-columns: 1fr }
    .stat-item { border-right: 0 }
  }
.vip-settings{background:#fff8f2;border-bottom:1px solid var(--border)}
.vip-settings select{display:block;width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:8px;background:white;color:inherit;font:inherit}
.vip-group th{background:#fff1e7;color:#792f12}.vip-panel td{vertical-align:middle}.vip-panel td input{min-width:125px}
.vip-actions{display:flex;justify-content:flex-end;border-top:1px solid var(--border)}
.vip-image-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:12px}
.vip-image-card{border:1px solid var(--border);border-radius:10px;padding:14px;display:grid;gap:8px}
.vip-image-card img{object-fit:cover;border-radius:10px}.vip-image-card form label{display:block}
.vip-back { width: fit-content; color: #873a15; font-weight: 600; text-decoration: none }
.vip-back:hover { text-decoration: underline }
.vip-detail { border-radius: 14px }
.vip-title { background: #fffaf6; padding-block: 18px }
.vip-title h2 { font-size: 18px; letter-spacing: -.025em }
.vip-title small { color: var(--muted); white-space: nowrap }
.vip-toolbar { display: grid; grid-template-columns: minmax(0,1fr) minmax(150px,210px) auto; align-items: end; gap: 12px; padding: 14px 18px; background: #fffaf6; border-bottom: 1px solid var(--border) }
.vip-toolbar label { display: grid; gap: 5px; min-width: 0 }
.vip-toolbar input, .vip-toolbar select, .vip-toolbar button { min-height: 40px; font: inherit }
.vip-toolbar select { width: 100%; border: 1px solid var(--border); border-radius: 8px; padding: 7px 10px; background: white; color: inherit }
.vip-feedback { grid-column: 1/-1; margin: 0; color: #873a15 }
.vip-feedback:empty { display: none }
.vip-detail table { min-width: 720px }
.vip-detail tbody tr[hidden] { display: none }
.vip-detail tbody tr:hover { background: #fffaf6 }
.vip-detail input[type=checkbox] { accent-color: #a44019 }
.vip-detail input[name^=price_] { width: 130px }
.vip-status { display: inline-block; padding: 3px 8px; border-radius: 20px; font-size: 11.5px; white-space: nowrap; background: #fff0db; color: #774810 }
.vip-status[data-status=show] { background: #e8f6ed; color: #235b37 }
.vip-status[data-status=hide] { background: #efedea; color: #5b534e }
@media(max-width:680px) {
  .vip-toolbar { grid-template-columns: minmax(0,1fr) auto }
  .vip-search { grid-column: 1/-1 }
}
${baseStyles}

  :root{--side-active:var(--peach);--side-text:#45413f;--side-hover:#faf5f1}
  main{grid-template-columns:minmax(0,1fr)}
  .brand{font-size:16px}.nav-heading{color:var(--muted);font-size:11px;text-transform:none;letter-spacing:.02em}
  aside nav a{min-height:38px;border-radius:9px}nav a[aria-current]{font-weight:650}
  .topbar{background:white;height:60px}.crumb strong{font-size:16px}
  .stat-value{font-size:24px}.stat-item{gap:4px}
  .panel-head{padding-block:16px}.panel-head p:empty{display:none}
  nav.group-tabs{gap:16px;flex-wrap:nowrap;overflow-x:auto;padding:0 18px}
  nav.group-tabs a{flex:none;padding:13px 2px;border-radius:0;color:var(--muted)}
  nav.group-tabs a[aria-current]{color:var(--primary);background:none;box-shadow:inset 0 -2px var(--primary)}
  th{background:#f8f8f7;text-transform:none;letter-spacing:0;font-size:12px}
  td{font-variant-numeric:tabular-nums}tbody tr:hover{background:#fffbf7}
  select{padding:9px 12px;border:1px solid var(--border);color:inherit;background:white;font:inherit}
  .form-grid label,.form-stack label{display:grid;gap:6px;min-width:0}
  .vip-settings{align-items:end}.vip-image-card{color:inherit;text-decoration:none}
  .vip-image-card:hover{border-color:#ea9d67;background:#fffaf6}
  .btn-row,.group-detail-row form{flex-wrap:wrap}
  @media(max-width:600px){
    main{padding:14px;gap:14px}.panel-body,.panel-head,.stat-item{padding:14px}
    .form-grid{grid-template-columns:minmax(0,1fr)}.stat-value{font-size:20px}
    .crumb span{display:none}.group-detail-row{overflow-wrap:anywhere}
  }
</style>
</head>
<body>
<div class="backdrop" id="backdrop"></div>
<div class="shell">
  <aside aria-label="Sidebar">
    <div class="brand"><span class="brand-dot" aria-hidden="true">S</span><span class="brand-text">SeaBot Admin</span></div>
    <nav aria-label="Menu admin">${navigation}</nav><nav class="shop-footer"><a href="/blindbox#kebunku" title="Buka rak tanaman">${iconSvg('link')}<span class="nav-label">Kebunku · Rak tanaman</span></a><a href="/shop" target="_blank" rel="noopener" title="Buka panel pengguna">${iconSvg('link')}<span class="nav-label">Buka panel pengguna ↗</span></a></nav>
  </aside>
  <div class="main-wrap">
    <header class="topbar">
      <div class="topbar-left">
        <button type="button" class="icon-btn" id="sidebarToggle" aria-label="Buka atau tutup sidebar">${iconSvg('sidebar', 16)}</button>
        <div class="crumb"><span>SeaBot</span><span>/</span><strong>${title}</strong></div>
      </div>
      ${statusPill}
    </header>
    <main>${panels[page]}</main>
  </div>
</div>
<script>
  (function () {
    const key = 'seabot_sidebar_collapsed';
    const isMobile = () => window.matchMedia('(max-width: 768px)').matches;
    if (!isMobile() && localStorage.getItem(key) === '1') {
      document.body.classList.add('collapsed');
    }
    document.getElementById('sidebarToggle').addEventListener('click', () => {
      if (isMobile()) {
        document.body.classList.toggle('drawer-open');
      } else {
        const next = document.body.classList.toggle('collapsed');
        localStorage.setItem(key, next ? '1' : '0');
      }
    });
    document.getElementById('backdrop').addEventListener('click', () => {
      document.body.classList.remove('drawer-open');
    });

    const fsModal = document.getElementById('fsModal');
    const fsDeleteModal = document.getElementById('fsDeleteModal');
    const fsOrderDeleteModal = document.getElementById('fsOrderDeleteModal');
      const closeModals = () => {
        if (fsModal) fsModal.hidden = true;
        if (fsDeleteModal) fsDeleteModal.hidden = true;
        if (fsOrderDeleteModal) fsOrderDeleteModal.hidden = true;
      };

    if (fsModal) {
      const codeInput = document.getElementById('fs-code');
      const nameInput = document.getElementById('fs-name');
      const normalInput = document.getElementById('fs-normal');
      const saleInput = document.getElementById('fs-sale');
      const stockInput = document.getElementById('fs-stock');
      const durationInput = document.getElementById('fs-duration');
      const maxUserInput = document.getElementById('fs-maxuser');
      const fieldsInput = document.getElementById('fs-fields');
      const descInput = document.getElementById('fs-desc');
      const titleEl = document.getElementById('fsModalTitle');
      const submitBtn = document.getElementById('fsSubmitBtn');

      const openCreate = () => {
        document.getElementById('fsForm').reset();
        codeInput.readOnly = false;
        maxUserInput.value = '1';
        fieldsInput.value = 'User ID, Server';
        titleEl.textContent = 'Tambah Item Flash Sale';
        submitBtn.textContent = 'Simpan Item';
        fsModal.hidden = false;
        codeInput.focus();
      };

      const openEdit = btn => {
        codeInput.value = btn.dataset.code || '';
        codeInput.readOnly = true;
        nameInput.value = btn.dataset.name || '';
        normalInput.value = btn.dataset.normal || '';
        saleInput.value = btn.dataset.sale || '';
        stockInput.value = btn.dataset.stock || '';
        durationInput.value = btn.dataset.duration || '';
        maxUserInput.value = btn.dataset.maxuser || '1';
        fieldsInput.value = btn.dataset.fields ?? '';
        descInput.value = btn.dataset.desc || '';
        titleEl.textContent = 'Edit Item (' + codeInput.value + ')';
        submitBtn.textContent = 'Update Item';
        fsModal.hidden = false;
        nameInput.focus();
      };

      document.getElementById('fsAddBtn')?.addEventListener('click', openCreate);
      document.getElementById('fsModalClose')?.addEventListener('click', closeModals);
      document.getElementById('fsModalCancel')?.addEventListener('click', closeModals);
      fsModal.addEventListener('click', e => { if (e.target === fsModal) closeModals(); });

      document.querySelectorAll('.js-fs-edit').forEach(btn => {
        btn.addEventListener('click', () => openEdit(btn));
      });

      if (fsDeleteModal) {
        const delCode = document.getElementById('fsDelCode');
        const delText = document.getElementById('fsDelText');
        document.querySelectorAll('.js-fs-del').forEach(btn => {
          btn.addEventListener('click', () => {
            delCode.value = btn.dataset.code || '';
            delText.textContent = 'Yakin ingin menghapus "' + (btn.dataset.name || delCode.value) + '" (' + delCode.value + ')?';
            fsDeleteModal.hidden = false;
          });
        });
        document.getElementById('fsDelClose')?.addEventListener('click', closeModals);
        document.getElementById('fsDelCancel')?.addEventListener('click', closeModals);
        fsDeleteModal.addEventListener('click', e => { if (e.target === fsDeleteModal) closeModals(); });
      }

      document.addEventListener('keydown', e => {
        if (e.key === 'Escape') closeModals();
      });

    }
      const bindFilter = (inputId, tableId) => {
        const input = document.getElementById(inputId);
        const table = document.getElementById(tableId);
        if (!input || !table) return;
        input.addEventListener('input', () => {
          const q = input.value.trim().toLowerCase();
          table.querySelectorAll('tbody tr').forEach(row => {
            row.style.display = !q || (row.dataset.search || '').includes(q) ? '' : 'none';
          });
        });
      };
      bindFilter('fsItemSearch', 'fsItemsTable');
      bindFilter('fsOrderSearch', 'fsOrdersTable');

      if (fsOrderDeleteModal) {
        const orderDelForm = document.getElementById('fsOrderDelForm');
        const orderDelId = document.getElementById('fsOrderDelId');
        const orderDelTitle = document.getElementById('fsOrderDelTitle');
        const orderDelText = document.getElementById('fsOrderDelText');
        const orderDelSubmit = document.getElementById('fsOrderDelSubmit');

        document.querySelectorAll('.js-fs-order-del').forEach(btn => {
          btn.addEventListener('click', () => {
            const id = btn.dataset.orderId || '';
            orderDelForm.action = '/flash-sale/order-delete';
            orderDelId.value = id;
            orderDelTitle.textContent = 'Hapus Order?';
            orderDelText.textContent = 'Yakin ingin menghapus riwayat order "' + id + '"?';
            orderDelSubmit.textContent = 'Ya, Hapus';
            fsOrderDeleteModal.hidden = false;
          });
        });

        document.getElementById('fsClearOrdersBtn')?.addEventListener('click', () => {
          orderDelForm.action = '/flash-sale/order-clear';
          orderDelId.value = '';
          orderDelTitle.textContent = 'Bersihkan Semua Order?';
          orderDelText.textContent = 'Semua data riwayat order & klaim flash sale akan dihapus permanen.';
          orderDelSubmit.textContent = 'Ya, Bersihkan Semua';
          fsOrderDeleteModal.hidden = false;
        });

        document.getElementById('fsOrderDelClose')?.addEventListener('click', closeModals);
        document.getElementById('fsOrderDelCancel')?.addEventListener('click', closeModals);
        fsOrderDeleteModal.addEventListener('click', e => { if (e.target === fsOrderDeleteModal) closeModals(); });
      }

    const grpSearch = document.getElementById('grpSearch');
    const grpTable = document.getElementById('grpTable');
    if (grpSearch && grpTable) {
      grpSearch.addEventListener('input', () => {
        const q = grpSearch.value.trim().toLowerCase();
        grpTable.querySelectorAll('tbody tr').forEach(row => {
          row.style.display = !q || (row.dataset.search || '').includes(q) ? '' : 'none';
        });
      });
    }
    const grpLeaveModal = document.getElementById('grpLeaveModal');
    if (grpLeaveModal) {
      const jidInput = document.getElementById('grpLeaveJid');
      const leaveText = document.getElementById('grpLeaveText');
      const closeLeave = () => { grpLeaveModal.hidden = true; };
      document.querySelectorAll('.js-grp-leave').forEach(btn => {
        btn.addEventListener('click', () => {
          jidInput.value = btn.dataset.jid || '';
          leaveText.textContent = 'Bot akan keluar dari grup "' + (btn.dataset.name || jidInput.value) + '".';
          grpLeaveModal.hidden = false;
        });
      });
      document.getElementById('grpLeaveClose')?.addEventListener('click', closeLeave);
      document.getElementById('grpLeaveCancel')?.addEventListener('click', closeLeave);
      grpLeaveModal.addEventListener('click', e => { if (e.target === grpLeaveModal) closeLeave(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLeave(); });
    }

    const usrSearch = document.getElementById('usrSearch');
    const usrTable = document.getElementById('usrTable');
    if (usrSearch && usrTable) {
      usrSearch.addEventListener('input', () => {
        const q = usrSearch.value.trim().toLowerCase();
        usrTable.querySelectorAll('tbody tr').forEach(row => {
          row.style.display = !q || (row.dataset.search || '').includes(q) ? '' : 'none';
        });
      });
    }
    const usrDeleteModal = document.getElementById('usrDeleteModal');
    if (usrDeleteModal) {
      const closeUsrModals = () => {
        usrDeleteModal.hidden = true;
      };
      const delLid = document.getElementById('usrDelLid');
      const delText = document.getElementById('usrDelText');
      document.querySelectorAll('.js-usr-del').forEach(btn => {
        btn.addEventListener('click', () => {
          delLid.value = btn.dataset.lid || '';
          delText.textContent = 'Apakah Anda yakin ingin menghapus pengguna "' + (btn.dataset.name || delLid.value) + '"? Data saldo dan coin akan terhapus permanen.';
          usrDeleteModal.hidden = false;
        });
      });
      document.getElementById('usrDelClose')?.addEventListener('click', closeUsrModals);
      document.getElementById('usrDelCancel')?.addEventListener('click', closeUsrModals);
      usrDeleteModal.addEventListener('click', e => { if (e.target === usrDeleteModal) closeUsrModals(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape') closeUsrModals(); });
    }
  })();
    document.querySelectorAll('#bannerUpload, .image-upload').forEach(upload => upload.addEventListener('submit', async event => {
      event.preventDefault()
      const form = event.currentTarget
      const file = form.querySelector('input').files[0]
      const notice = form.querySelector('[role=status]')
      if (!file || file.size > 4096000) { notice.textContent = 'Pilih gambar hingga 4 MB.'; return }
      const button = form.querySelector('button')
      button.disabled = true
      notice.textContent = 'Mengunggah gambar…'
      try {
        const reader = new FileReader()
        const data = await new Promise((resolve,reject) => {
          reader.onload = () => resolve(reader.result.split(',')[1])
          reader.onerror = reject
          reader.readAsDataURL(file)
        })
        const response = await fetch(form.dataset.endpoint || '/admin/banners/upload',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data,group:form.dataset.group})})
        if (response.ok) location.reload()
        else notice.textContent = await response.text()
      } catch { notice.textContent = 'Unggah gagal. Coba lagi.' }
      finally { button.disabled = false }
    }))
    const visibilityForm = document.getElementById('vipVisibility')
    if (visibilityForm) {
      const rows = Array.from(document.querySelectorAll('[data-vip-service]'))
      const search = document.getElementById('vipServiceSearch')
      const selectAll = document.getElementById('vipSelectAll')
      search.addEventListener('input', () => {
        for (const row of rows) row.hidden = !row.dataset.vipService.includes(search.value.trim().toLowerCase())
        selectAll.checked = false
      })
      selectAll.addEventListener('change', () => {
        for (const row of rows) if (!row.hidden) row.querySelector('[data-vip-code]').checked = selectAll.checked
      })
      visibilityForm.addEventListener('submit', event => {
        const codes = rows.filter(row => !row.hidden).map(row => row.querySelector('[data-vip-code]'))
          .filter(input => input.checked).map(input => input.dataset.vipCode)
        if (!codes.length) {
          event.preventDefault()
          visibilityForm.querySelector('[role=status]').textContent = 'Pilih minimal satu layanan.'
        }
        visibilityForm.elements.codes.value = codes.join(',')
      })
    }
</script>
</body>
</html>`
}
