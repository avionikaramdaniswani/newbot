import { checkoutPage } from './checkoutPage.js'
import { mobileLegendsTarget } from './vipayment.js'
import { readFile } from 'node:fs/promises'
import { shopPage } from './shopPage.js'
import { games } from './catalog.js'
import { normalizePhone } from './shopAccess.js'

const secure = Boolean(process.env.DYNO || process.env.NODE_ENV === 'production')
const cookie = (name, value, age) => name + '=' + value + '; Path=/shop; HttpOnly; SameSite=Lax; Max-Age=' + age + (secure ? '; Secure' : '')
function readCookie(request, name) {
  return (request.headers.cookie || '').split(';').map(v => v.trim()).find(v => v.startsWith(name + '='))?.slice(name.length + 1) || ''
}
const notices = {
  ml_voucher: 'Voucher tidak berlaku untuk paket ini.',
  ml_sandbox: 'Pesanan uji tercatat. Saldo SeaBot tidak dipotong. Lihat status di Profil.',
  ml_nickname: 'Akun belum terverifikasi. Periksa User ID dan Server ID atau coba lagi nanti.',
  ml_changed: 'Harga paket berubah. Periksa harga terbaru sebelum membayar.',
  ml_login: 'Masuk lewat WhatsApp untuk membayar dengan saldo.',
  ml_form: 'Formulir pembayaran tidak valid. Muat ulang halaman dan pilih paket lagi.',
  ml_catalog: 'Katalog Melo gagal dimuat. Coba lagi nanti.',
  ml_unavailable: 'Paket ini sudah tidak aktif atau tidak tersedia di varian ini. Pilih paket lain.',
  ml_region: 'Region akun tidak sesuai dengan paket. Pilih varian yang sesuai.',
  ml_provider: 'Saldo penyedia belum bisa diperiksa. Saldo SeaBot tidak dipotong.',
  ml_funds: 'Saldo toko di Melo tidak cukup. Saldo SeaBot kamu tidak dipotong. Hubungi admin.',
  ml_balance: 'Saldo tidak cukup atau profil belum terhubung. Cek saldo lewat .profile.',
  ml_existing: 'Permintaan ini sudah diterima. Cek status lewat Profil.',
  ml_review: 'Saldo sudah dipotong. Admin akan mencocokkan transaksi dengan Melo.',
  ml_processing: 'Pembayaran berhasil. Status pesanan diperbarui otomatis di Profil.',
  sent: 'Kode dikirim ke WhatsApp. Berlaku 5 menit.',
  invalid: 'Kode salah atau kedaluwarsa. Coba lagi atau minta kode baru.',
  ordered: 'Permintaan top-up sudah masuk. Tunggu konfirmasi admin lewat WhatsApp.'
}
export function registerShopRoutes(app, listFlashSales, access, getCatalog = async () => games, banners, mlCheckout, settings) {
  app.get('/shop/print-receipt.js', async (_,reply)=>reply.type('application/javascript').send(
    "const printButton=document.getElementById('print');printButton.hidden=false;printButton.onclick=()=>window.print()"
  ))
  app.get('/shop/account-check.js', async (_request, reply) => reply.type('application/javascript')
    .send(await readFile(new URL('./shopAccountCheck.js', import.meta.url))))
  app.get('/shop/hero.webp', async (_request, reply) => reply.type('image/webp')
    .send(await readFile(new URL('./shopHero.webp', import.meta.url))))
  app.get('/shop/banner/:id', async (request, reply) => {
    const data = await banners?.read(request.params.id)
    if (!data) return reply.code(404).send()
    return reply.type('image/webp').header('Cache-Control','public, max-age=86400').send(data)
  })
  app.get('/shop/variant-image/:id', async (request, reply) => {
    const { id } = request.params
    if (!/^[a-f0-9]{64}$/.test(id)) return reply.code(404).send()
    const image = await settings?.findOne({ _id: 'ml-image:' + id })
    if (!image?.data) return reply.code(404).header('Cache-Control','no-store').send()
    return reply.header('Cache-Control','no-cache').type('image/webp').send(Buffer.from(image.data,'base64'))
  })
  app.get('/shop', async (request, reply) => {
    const { tab, game, q, notice } = request.query
    const phone = await access.identity(readCookie(request, 'shop_session'))
    const panel = {
      catalog: await getCatalog(),
      variantImages: new Set(settings && !game && tab !== 'profil' && tab !== 'sosmed'
        ? (await settings.find({ _id: /^ml-image:/ }, { projection: { _id:1 } }).toArray()).map(image => '/shop/variant-image/' + image._id.slice(9))
        : []),
      variant: request.query.variant,
      nicknameError: notice === 'ml_nickname',
      nicknameEnabled: mlCheckout?.nicknameEnabled,
      homeAccount: !game && !q && (!tab || tab === 'beranda')
        ? await mlCheckout?.verifiedAccount(readCookie(request,'shop_region'),'') : null,
      mlSandbox: mlCheckout?.sandbox,
      verifiedAccount: game === 'ml' && typeof request.query.variant === 'string'
        ? await mlCheckout?.verifiedAccount(readCookie(request,'shop_nickname'),request.query.variant) : null,
      packageCategory: request.query.packages,
      mlPackages: (!game || game === 'ml') && tab !== 'profil' && tab !== 'sosmed' && mlCheckout ? (await mlCheckout.catalog().catch(() => [])).filter(item => item.visibility === 'show') : [],
      mlOrders: tab === 'profil' && phone && mlCheckout
        ? await access.orders.find({ phone, paidWith:{ $in:['saldo','sandbox'] }, game:'ml' }).sort({createdAt:-1}).limit(10).toArray() : [],
      banners: !game && !q && (!tab || tab === 'beranda') ? await banners?.list() : [],
      tab: ['game','sosmed','profil'].includes(tab) ? tab : 'beranda', phone,
      challenge: Boolean(readCookie(request, 'shop_challenge')),
      profile: tab === 'profil' && phone ? await access.profile(phone) : null,
      notice: Object.hasOwn(notices, notice) ? notices[notice] : ''
    }
    const imageOrigins = [...new Set(panel.mlPackages.filter(item => item.thumbnail)
      .map(item => new URL(item.thumbnail).origin))]
    return reply.header('Cache-Control', 'no-store').header('Referrer-Policy', 'same-origin')
      .header('Content-Security-Policy', "default-src 'none'; img-src 'self'" + (imageOrigins.length ? " " + imageOrigins.join(" ") : "") + "; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
      .type('text/html').send(shopPage(game, q, panel.tab === 'beranda' && !game && !q ? await listFlashSales() : [], panel))
  })
  function post(path, handler) {
    app.post('/shop/' + path, { bodyLimit: 2048 }, async (request, reply) => {
      reply.header('Cache-Control','no-store')
      let origin
      const source = request.headers.origin
      const hasOrigin = Boolean(source && source !== 'null')
      try { origin = new URL(hasOrigin ? source : request.headers.referer).host } catch {}
      const fromPanel = origin ? origin === request.headers.host
        : !hasOrigin && request.headers['sec-fetch-site'] === 'same-origin'
      if (!fromPanel || request.headers['sec-fetch-site'] === 'cross-site') return reply.code(403).send('Buka formulir dari panel SeaBot.')
      return handler(request, reply)
    })
  }
  post('login', async (request, reply) => {
    const phone = normalizePhone(request.body?.phone)
    if (!phone) return reply.code(400).send('Periksa format nomor WhatsApp.')
    const result = await access.issue(phone, request.ip)
    if (!result.challenge) return reply.code(429).send(result.error)
    return reply.header('Set-Cookie', cookie('shop_challenge',result.challenge,300)).redirect('/shop?tab=profil&notice=sent',303)
  })
  post('verify', async (request, reply) => {
    const session = await access.verify(readCookie(request,'shop_challenge'),String(request.body?.code || ''))
    if (!session) return reply.redirect('/shop?tab=profil&notice=invalid',303)
    return reply.header('Set-Cookie',[cookie('shop_session',session,604800),cookie('shop_challenge','',0)]).redirect('/shop?tab=profil',303)
  })
  post('logout', async (request, reply) => {
    await access.logout(readCookie(request,'shop_session'))
    return reply.header('Set-Cookie',cookie('shop_session','',0)).redirect('/shop?tab=profil',303)
  })
  post('nickname', async (request, reply) => {
    const { userId, serverId, variant, packages } = request.body || {}
    if (typeof variant !== 'string' || variant.length > 160) return reply.code(400).send('Varian tidak valid.')
    const destination = variant ? '/shop?game=ml&variant=' + encodeURIComponent(variant) + (['diamond','pass'].includes(packages) ? '&packages=' + packages : '') : '/shop?tab=beranda'
    const cookieName = variant ? 'shop_nickname' : 'shop_region'
    if (!/^\d{1,20}$/.test(userId) || !/^\d{1,12}$/.test(serverId)
      || !await access.quota('nickname:'+request.ip,15,600000)) {
      return reply.header('Set-Cookie',cookie(cookieName,'',0)).redirect(destination+'&notice=ml_nickname',303)
    }
    const verified = await mlCheckout?.checkAccount(userId+' ('+serverId+')',variant).catch(() => null)
    return reply.header('Set-Cookie',cookie(cookieName,verified || '',verified ? 900 : 0))
      .redirect(destination+(verified ? '' : '&notice=ml_nickname'),303)
  })
  const receiptUrl = id => '/shop/receipt?id='+encodeURIComponent(id)
  const checkoutUrl = id => '/shop/checkout?id='+encodeURIComponent(id)
  const identity = request => access.identity(readCookie(request,'shop_session'))
  const login = reply => reply.redirect('/shop?tab=profil&notice=ml_login',303)
  const expired = reply => reply.redirect('/shop?tab=game&notice=ml_form',303)
  function render(reply,data,options) {
    return reply.header('Cache-Control','private, no-store').header('Referrer-Policy','same-origin')
      .header('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
      .type('text/html').send(checkoutPage(data,options))
  }
  app.get('/shop/receipt',async (request,reply)=>{
    const phone = await identity(request)
    if (!phone) return login(reply)
    const id = request.query.id
    const order = typeof id === 'string' && /^ml:[a-f0-9]{64}$/.test(id)
      && await access.orders.findOne({_id:id,phone,provider:'melo'})
    if (!order) return reply.code(404).send('Pesanan tidak ditemukan.')
    return render(reply,order,{receipt:true})
  })
  async function withDraft(request,reply,id,action) {
    const phone = await identity(request)
    if (!phone) return login(reply)
    if (!mlCheckout || typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id)) return expired(reply)
    const orderId = mlCheckout.orderId(phone,id)
    if (await access.orders.findOne({_id:orderId,phone})) return reply.redirect(receiptUrl(orderId),303)
    const draft = await mlCheckout.checks.findOne({_id:'checkout:'+id,phone,expires:{$gt:new Date()}})
    if (!draft || draft.sandbox !== mlCheckout.sandbox) return expired(reply)
    return action(draft,orderId)
  }
  app.get('/shop/checkout',(request,reply)=>withDraft(request,reply,request.query.id,async draft=>{
    const profile = await access.profile(draft.phone)
    return render(reply,draft,{balance:profile?.saldo ?? 0,error:Object.hasOwn(notices,request.query.notice) ? notices[request.query.notice] : ''})
  }))
  post('voucher',(request,reply)=>withDraft(request,reply,request.body?.id,async draft=>{
    const url = checkoutUrl(draft.checkoutId)
    if (!await access.quota('voucher:'+draft.phone,20,600000)) return reply.code(429).send('Coba lagi nanti.')
    const voucher = String(request.body.voucher || '').trim().toUpperCase()
    const {discount,total,error} = await mlCheckout.quote({...draft,voucher})
    if (error) return reply.redirect(url+'&notice='+error,303)
    await mlCheckout.checks.updateOne({_id:draft._id,version:draft.version},{$set:{voucher,discount,total},$inc:{version:1}})
    return reply.redirect(url,303)
  }))
  post('buy',(request,reply)=>withDraft(request,reply,request.body?.id,async (draft,id)=>{
    const url = checkoutUrl(draft.checkoutId)
    if (String(draft.version) !== request.body.version) return reply.redirect(url+'&notice=ml_changed',303)
    if (!await access.quota('buy:'+draft.phone,15,600000)) return reply.code(429).send('Coba lagi nanti.')
    const notice = await mlCheckout.pay(draft)
    if (!['ml_sandbox','ml_processing','ml_existing'].includes(notice)) return reply.redirect(url+'&notice='+notice,303)
    if (notice !== 'ml_existing') await mlCheckout.reconcileNext(id).catch(()=>app.log.warn('Melo: pesanan menunggu sinkronisasi'))
    return reply.redirect(receiptUrl(id),303)
  }))
  post('order', async (request, reply) => {
    const { game, pack, account } = request.body || {}
    const sessionPhone = await access.identity(readCookie(request,'shop_session'))
    const phone = sessionPhone || normalizePhone(request.body?.phone)
    const products = await getCatalog()
    if (game === 'ml' && !sessionPhone) return login(reply)
    if (!phone || !Object.hasOwn(products,game) || (game !== 'ml' && !products[game].packs.includes(Number(pack)))
      || typeof account !== 'string' || !/^[a-zA-Z0-9 @()#._-]{1,64}$/.test(account.trim())) {
      return reply.code(400).send('Periksa nomor, nominal, dan ID pemain.')
    }
    if (game === 'ml' && !mobileLegendsTarget(account)) return reply.code(400).send('Gunakan format ID (Server), contoh 123456 (9876).')
    if (!await access.quota('order:'+request.ip,20,600000)) return reply.code(429).send('Coba lagi nanti.')
    if (game === 'ml') {
      const variant = request.body.variant
      const verified = typeof variant === 'string'
        ? await mlCheckout?.verifiedAccount(readCookie(request,'shop_nickname'),variant) : null
      if (!verified || verified.account !== account.trim()) {
        return reply.redirect('/shop?game=ml&variant='+encodeURIComponent(String(variant || ''))+'&notice=ml_nickname',303)
      }
      const [code,quotedPrice] = String(pack).split(':')
      const draft = {phone:sessionPhone,account:verified.account,region:verified.region,nickname:verified.nickname,
        variant,pack:code,quotedPrice,checkoutId:mlCheckout.checkoutId(),sandbox:mlCheckout.sandbox,
        expires:verified.expires,version:1,voucher:''}
      const {product,total,discount,error} = await mlCheckout.quote(draft)
      if (error) return reply.redirect('/shop?game=ml&variant='+encodeURIComponent(variant)+'&notice='+error,303)
      await mlCheckout.checks.insertOne({...draft,_id:'checkout:'+draft.checkoutId,name:product.name,subtotal:product.price,total,discount})
      return reply.redirect(checkoutUrl(draft.checkoutId),303)
    }
    await access.orders.insertOne({ game, pack:Number(pack), account:account.trim(), phone, verified:Boolean(sessionPhone), createdAt:new Date(), status:'pending' })
    return reply.redirect('/shop?notice=ordered',303)
  })
}
