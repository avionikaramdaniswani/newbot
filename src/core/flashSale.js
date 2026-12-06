import { randomBytes } from 'node:crypto'
import { jidNormalizedUser, normalizeMessageContent } from '@itsliaaa/baileys'
import { profileIdentity } from './profile.js'

const rupiah = new Intl.NumberFormat('id-ID')
const formatPrice = value => 'Rp' + rupiah.format(value)
const CLAIM_TTL_MS = 5 * 60_000
const getMaxPerUser = item => (Number.isInteger(item?.maxPerUser) && item.maxPerUser > 0 ? item.maxPerUser : 1)
const activeEndsFilter = now => ({ $or: [{ endsAt: null }, { endsAt: { $gt: now } }] })

function phoneJid(value) {
  const digits = (value ?? '').replace(/^\+/, '')
  return /^[1-9]\d{7,14}$/.test(digits) ? digits + '@s.whatsapp.net' : undefined
}

function formatRemaining(endsAt, now = Date.now()) {
  if (endsAt == null) return 'Unlimited'
  const ms = endsAt - now
  if (ms <= 0) return 'Berakhir'
  const totalMinutes = Math.ceil(ms / 60000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours > 0 && minutes > 0) return `${hours} jam ${minutes} menit`
  if (hours > 0) return `${hours} jam`
  return `${minutes} menit`
}

async function isBotOwner(socket, message, ownerNumber) {
  const owner = phoneJid(ownerNumber)
  if (!owner) return false
  const chat = message.key.remoteJid
  const inGroup = chat.endsWith('@g.us')
  const author = new Set(
    (inGroup ? [message.key.participant, message.key.participantAlt] : [chat, message.key.remoteJidAlt])
      .filter(Boolean)
      .map(jidNormalizedUser)
  )
  if (author.has(owner)) return true
  const lid = [...author].find(id => id.endsWith('@lid'))
  if (!lid) return false
  const mapped = await socket.signalRepository?.lidMapping?.getPNForLID(lid).catch(() => undefined)
  return Boolean(mapped && jidNormalizedUser(mapped) === owner)
}

function extractTextAndAction(message) {
  const body = normalizeMessageContent(message.message)
  const text = (
    body?.conversation ??
    body?.extendedTextMessage?.text ??
    body?.imageMessage?.caption ??
    body?.videoMessage?.caption ??
    ''
  ).trim()

  let buttonId =
    body?.buttonsResponseMessage?.selectedButtonId ??
    body?.templateButtonReplyMessage?.selectedId ??
    body?.listResponseMessage?.singleSelectReply?.selectedRowId

  if (!buttonId && body?.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson) {
    try {
      buttonId = JSON.parse(body.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson).id
    } catch {}
  }

  return { text, buttonId: typeof buttonId === 'string' ? buttonId.trim() : '' }
}

function senderJid(message) {
  const key = message.key
  const chat = key.remoteJid
  const raw = chat.endsWith('@g.us')
    ? key.participantAlt || key.participant || chat
    : key.remoteJidAlt || chat
  return jidNormalizedUser(raw)
}

function getFormFields(item) {
  if (Array.isArray(item?.formFields)) return item.formFields
  return ['User ID', 'Server']
}

function parseFormReply(text, fields) {
  if (!fields.length) return []
  const trimmed = text.trim()
  if (!trimmed) return null
  if (fields.length === 1) return [trimmed]
  const byPipeOrLine = trimmed.split(/\s*(?:\||\r?\n)\s*/).map(s => s.trim()).filter(Boolean)
  if (byPipeOrLine.length >= fields.length) return byPipeOrLine.slice(0, fields.length)
  if (fields.length === 2) {
    const paren = trimmed.match(/^(.+?)\s*\(\s*([^)]+)\s*\)$/)
    if (paren) return [paren[1].trim(), paren[2].trim()]
    const bySpace = trimmed.split(/[\s,;]+/).map(s => s.trim()).filter(Boolean)
    if (bySpace.length >= 2) return [bySpace[0], bySpace.slice(1).join(' ')]
  }
  return null
}

function formatOrderFields(order) {
  const entries = Array.isArray(order?.formData) && order.formData.length
    ? order.formData
    : (order?.userId ? [{ label: 'User ID', value: order.userId }, { label: 'Server', value: order.server || '-' }] : [])
  return entries.map(f => `${f.label}: \`${f.value}\``)
}

export function createFlashSale({ flashSales, flashSaleOrders, profiles, aliases, getOwnerNumber, getPublicUrl }) {
  const resolveOwner = () => (typeof getOwnerNumber === 'function' ? getOwnerNumber() : getOwnerNumber)
  const resolvePublicUrl = () => (typeof getPublicUrl === 'function' ? getPublicUrl() : getPublicUrl || '').replace(/\/+$/, '')

  const pendingClaims = new Map()
  const byUserKey = new Map()

  function removeClaim(token) {
    const claim = pendingClaims.get(token)
    if (!claim) return
    pendingClaims.delete(token)
    if (byUserKey.get(claim.userKey) === token) byUserKey.delete(claim.userKey)
  }

  function getValidClaim(token) {
    const claim = pendingClaims.get(token)
    if (!claim) return null
    if (claim.expiresAt <= Date.now()) {
      removeClaim(token)
      return null
    }
    return claim
  }

  async function getClaim(token) {
    const claim = getValidClaim(token)
    if (!claim) return null
    const now = Date.now()
    const item = await flashSales.findOne({ code: claim.code, active: true, stock: { $gt: 0 }, ...activeEndsFilter(now) })
    if (!item) return null
    return { claim, item }
  }

  async function completeClaim({ token, formValues = [], socket, active, quoted }) {
    const claim = getValidClaim(token)
    if (!claim) return { error: 'Sesi klaim sudah berakhir. Ulangi dengan `.fs beli <kode>`.' }

    const fields = Array.isArray(claim.fields) ? claim.fields : []
    const cleanValues = fields.map((_, i) => String(formValues[i] ?? '').trim())
    if (fields.length && cleanValues.some(v => !v)) {
      return { error: `Semua kolom wajib diisi (${fields.join(', ')}).` }
    }

    const now = Date.now()
    const currentItem = await flashSales.findOne({ code: claim.code, active: true, stock: { $gt: 0 }, ...activeEndsFilter(now) })
    if (!currentItem) {
      removeClaim(token)
      return { error: `Flash sale \`${claim.code}\` sudah habis atau berakhir.` }
    }
    const maxPerUser = getMaxPerUser(currentItem)
    const usedCount = await flashSaleOrders.countDocuments({
      code: claim.code,
      status: { $in: ['pending', 'paid', 'done'] },
      $or: [{ buyerLid: claim.lid }, { buyerJid: claim.buyer }]
    })
    if (usedCount >= maxPerUser) {
      removeClaim(token)
      return { error: `Batas klaim kamu untuk \`${claim.code}\` sudah tercapai (maksimal ${maxPerUser}x per user).` }
    }

    const updated = await flashSales.findOneAndUpdate(
      { code: claim.code, active: true, stock: { $gt: 0 }, ...activeEndsFilter(now) },
      { $inc: { stock: -1 } },
      { returnDocument: 'after' }
    )
    if (!updated) {
      removeClaim(token)
      return { error: `Flash sale \`${claim.code}\` sudah habis atau berakhir.` }
    }

    const paidProfile = await profiles.findOneAndUpdate(
      { _id: claim.lid, saldo: { $gte: updated.salePrice } },
      { $inc: { saldo: -updated.salePrice } },
      { returnDocument: 'after' }
    )
    if (!paidProfile) {
      await flashSales.updateOne({ code: claim.code }, { $inc: { stock: 1 } }).catch(() => {})
      removeClaim(token)
      return { error: `Saldo tidak mencukupi. Dibutuhkan *${formatPrice(updated.salePrice)}*.` }
    }

    const formData = fields.map((label, i) => ({ label, value: cleanValues[i] }))
    const orderId = 'FS-' + randomBytes(3).toString('hex').toUpperCase()
    const order = {
      orderId,
      code: updated.code,
      itemName: updated.name,
      price: updated.salePrice,
      formData,
      buyerJid: claim.buyer,
      buyerPhone: claim.buyerPhone,
      buyerLid: claim.lid,
      chat: claim.originChat,
      status: 'pending',
      createdAt: now
    }

    try {
      await flashSaleOrders.insertOne(order)
    } catch (error) {
      await flashSales.updateOne({ code: claim.code }, { $inc: { stock: 1 } }).catch(() => {})
      await profiles.updateOne({ _id: claim.lid }, { $inc: { saldo: updated.salePrice } }).catch(() => {})
      throw error
    }

    removeClaim(token)

    if (active() && socket) {
      await socket.sendMessage(
        claim.buyer,
        {
          text: [
            '*Klaim Flash Sale Berhasil!*',
            '────────────────',
            `ID Order: \`${order.orderId}\``,
            `Item: *${order.itemName}*`,
            `Harga: *${formatPrice(order.price)}*`,
            ...formatOrderFields(order),
            `Sisa Saldo: *${formatPrice(paidProfile.saldo)}*`,
            `Sisa Stok: ${updated.stock}`,
            '',
            'Simpan ID Order ini dan tunggu konfirmasi dari admin.'
          ].join('\n')
        },
        quoted && claim.originChat === claim.buyer ? { quoted } : undefined
      ).catch(() => {})

      if (claim.originChat !== claim.buyer) {
        await socket.sendMessage(claim.originChat, {
          text: `*Flash Sale!* @${claim.buyer.split('@')[0]} berhasil klaim *${order.itemName}* (Sisa stok: ${updated.stock}).`,
          mentions: [claim.buyer]
        }).catch(() => {})
      }

      const ownerJid = phoneJid(resolveOwner())
      if (ownerJid) {
        const ownerText = [
          '*Notifikasi Order Flash Sale*',
          '────────────────',
          `ID Order: \`${order.orderId}\``,
          `Item: *${order.itemName}* (\`${order.code}\`)`,
          `Harga: *${formatPrice(order.price)}*`,
          ...formatOrderFields(order),
          `Pembeli: @${claim.buyer.split('@')[0]} (+${order.buyerPhone})`,
          `Sisa Stok: ${updated.stock}`,
          '',
          `Balas \`.fs selesai ${order.orderId}\` atau \`.fs batal ${order.orderId}\``
        ].join('\n')
        try {
          await socket.sendMessage(ownerJid, {
            text: ownerText,
            footer: 'Kelola status pesanan',
            mentions: [claim.buyer],
            buttons: [
              { text: 'Selesai', id: `fs:done:${order.orderId}` },
              { text: 'Batal & Refund', id: `fs:cancel_order:${order.orderId}` }
            ]
          })
        } catch {
          await socket.sendMessage(ownerJid, {
            text: ownerText,
            mentions: [claim.buyer]
          }).catch(() => {})
        }
      }
    }

    return { order, stock: updated.stock }
  }

  async function updateOrderStatus({ orderId, nextStatus, socket, active }) {
    if (!orderId || !['done', 'cancelled'].includes(nextStatus)) {
      return { error: 'Status atau ID Order tidak valid.' }
    }
    const order = await flashSaleOrders.findOneAndUpdate(
      { orderId, status: { $in: ['pending', 'paid'] } },
      { $set: { status: nextStatus, updatedAt: Date.now() } },
      { returnDocument: 'after' }
    )
    if (!order) {
      return { error: `Order \`${orderId}\` tidak ditemukan atau sudah berstatus final.` }
    }

    if (nextStatus === 'cancelled') {
      if (order.buyerLid && order.price > 0) {
        await profiles.updateOne({ _id: order.buyerLid }, { $inc: { saldo: order.price } }).catch(() => {})
      }
      await flashSales.updateOne({ code: order.code }, { $inc: { stock: 1 } }).catch(() => {})
    }

    if (active() && socket && order.buyerJid) {
      const buyerText = nextStatus === 'done'
        ? [
            '*Pesanan Flash Sale Selesai!*',
            '────────────────',
            `ID Order: \`${order.orderId}\``,
            `Item: *${order.itemName}*`,
            ...formatOrderFields(order),
            '',
            'Pesanan kamu sudah selesai dan masuk, silakan dicek ya!'
          ].join('\n')
        : [
            '*Pesanan Flash Sale Dibatalkan*',
            '────────────────',
            `ID Order: \`${order.orderId}\``,
            `Item: *${order.itemName}*`,
            `Refund Saldo: *+${formatPrice(order.price)}*`,
            '',
            'Pembelian dibatalkan oleh admin dan saldo kamu sudah dikembalikan.'
          ].join('\n')
      await socket.sendMessage(order.buyerJid, { text: buyerText }).catch(() => {})
    }

    return { order }
  }

  async function startClaim({ code, chat, socket, message, active, reply }) {
    const now = Date.now()
    const item = await flashSales.findOne({ code, active: true, stock: { $gt: 0 }, ...activeEndsFilter(now) })
    if (!item) {
      return reply({ text: `Flash sale \`${code}\` sudah habis, berakhir, atau tidak ditemukan.` })
    }

    const lid = await profileIdentity(message.key, socket.signalRepository?.lidMapping, aliases)
    if (!lid) {
      return reply({ text: 'Identitas WhatsApp belum terpetakan. Ketik `.profile` terlebih dahulu lalu coba lagi.' })
    }
    const buyer = senderJid(message)
    const maxPerUser = getMaxPerUser(item)
    const usedCount = await flashSaleOrders.countDocuments({
      code: item.code,
      status: { $in: ['pending', 'paid', 'done'] },
      $or: [{ buyerLid: lid }, { buyerJid: buyer }]
    })
    if (usedCount >= maxPerUser) {
      return reply({ text: `Batas klaim kamu untuk \`${item.code}\` sudah tercapai (maksimal ${maxPerUser}x per user).` })
    }
    const profile = await profiles.findOne({ _id: lid })
    const balance = profile?.saldo ?? 0
    if (balance < item.salePrice) {
      return reply({
        text: [
          'Saldo tidak mencukupi untuk klaim item ini.',
          `Saldo kamu: *${formatPrice(balance)}*`,
          `Dibutuhkan: *${formatPrice(item.salePrice)}*`
        ].join('\n')
      })
    }

    const buyerPhone = buyer.replace(/@s\.whatsapp\.net$/, '')
    const inGroup = chat.endsWith('@g.us')
    const userKey = buyer
    const oldToken = byUserKey.get(userKey)
    if (oldToken) removeClaim(oldToken)

    const fields = getFormFields(item)
    const token = randomBytes(12).toString('hex')
    pendingClaims.set(token, {
      token,
      code: item.code,
      originChat: chat,
      buyer,
      buyerPhone,
      lid,
      fields,
      userKey,
      expiresAt: now + CLAIM_TTL_MS
    })

    if (!fields.length) {
      const result = await completeClaim({ token, formValues: [], socket, active, quoted: message })
      if (result.error) return reply({ text: result.error })
      if (inGroup) {
        return reply({ text: `@${buyer.split('@')[0]} klaim *${item.name}* berhasil! Bukti order dikirim ke DM.`, mentions: [buyer] })
      }
      return
    }

    byUserKey.set(userKey, token)

    const publicUrl = resolvePublicUrl()
    const formUrl = /^https?:\/\//i.test(publicUrl) ? `${publicUrl}/fs-claim?token=${token}` : ''
    const fieldLabels = fields.map(f => `*${f}*`).join(' dan ')
    const exampleText = fields.length === 1 ? '`contoh_isian`' : '`' + fields.map((_, i) => `data${i + 1}`).join(' | ') + '`'
    const promptLines = [
      '*Form Klaim*',
      '────────────────',
      `Item: *${item.name}*`,
      `Harga: *${formatPrice(item.salePrice)}*`,
      `Stok: ${item.stock}`,
      '',
      formUrl
        ? `Klik tombol *Isi Form & Klaim* di bawah, atau langsung balas chat ini dengan ${fieldLabels}.`
        : `Balas pesan ini dengan ${fieldLabels} kamu (berlaku 5 menit).`,
      'Contoh format chat:',
      exampleText
    ]
    const promptText = promptLines.join('\n')

    const sendDm = content => active() && socket.sendMessage(buyer, content, inGroup ? undefined : { quoted: message })
    try {
      if (formUrl) {
        await sendDm({
          text: promptText,
          footer: 'Isi via WebView atau balas chat',
          nativeFlow: [
            { text: 'Isi Form & Klaim', url: formUrl, useWebview: true },
            { text: 'Batal', id: 'fs:cancel' }
          ]
        })
      } else {
        await sendDm({
          text: promptText,
          footer: 'Ketik .fs batal untuk membatalkan',
          buttons: [{ text: 'Batal', id: 'fs:cancel' }]
        })
      }
    } catch {
      try {
        await sendDm({ text: promptText })
      } catch {
        removeClaim(token)
        if (inGroup) {
          return reply({ text: `@${buyer.split('@')[0]} gagal mengirim form ke chat pribadi. Chat bot secara pribadi dulu lalu ketik \`.fs beli ${item.code}\`.`, mentions: [buyer] })
        }
        return
      }
    }

    if (inGroup) {
      return reply({
        text: `@${buyer.split('@')[0]} form klaim *${item.name}* sudah dikirim ke chat pribadi (DM) kamu.`,
        mentions: [buyer]
      })
    }
  }

  async function handleFlashSale({ socket, message, active }) {
    if (!active()) return
    const chat = message.key?.remoteJid
    if (!chat) return

    const { text, buttonId } = extractTextAndAction(message)
    const reply = content => active() && socket.sendMessage(chat, content, { quoted: message })

    const buyer = senderJid(message)
    const userKey = buyer

    if (buttonId === 'fs:cancel') {
      const token = byUserKey.get(userKey)
      if (!token) return
      removeClaim(token)
      return reply({ text: 'Klaim flash sale dibatalkan.' })
    }

    if (buttonId.startsWith('fs:')) {
      const [, action, rawCode] = buttonId.split(':')
      if (action === 'done' || action === 'cancel_order') {
        const owner = await isBotOwner(socket, message, resolveOwner())
        if (!owner) return reply({ text: 'Aksi ini hanya untuk owner bot.' })
        const nextStatus = action === 'done' ? 'done' : 'cancelled'
        const res = await updateOrderStatus({ orderId: rawCode, nextStatus, socket, active })
        if (res.error) return reply({ text: res.error })
        return reply({
          text: nextStatus === 'done'
            ? `Order \`${res.order.orderId}\` ditandai *selesai* dan pembeli sudah diberi tahu.`
            : `Order \`${res.order.orderId}\` *dibatalkan*, saldo *${formatPrice(res.order.price)}* dikembalikan, dan pembeli sudah diberi tahu.`
        })
      }
      const code = rawCode?.toLowerCase()
      if (!code) return
      if (action === 'buy') return startClaim({ code, chat, socket, message, active, reply })
      if (action === 'detail') return showDetail({ code, flashSales, reply })
      return
    }

    const isCommand = /^\.fs(?:\s|$)/i.test(text)
    if (!isCommand) {
      if (!text || text.startsWith('.')) return
      const pendingToken = byUserKey.get(userKey)
      const activeClaim = pendingToken && getValidClaim(pendingToken)
      if (!activeClaim) return
      const fields = Array.isArray(activeClaim.fields) ? activeClaim.fields : []
      const parsed = parseFormReply(text, fields)
      if (!parsed) {
        const example = fields.length === 1 ? '`contoh_isian`' : '`' + fields.map((_, i) => `data${i + 1}`).join(' | ') + '`'
        return reply({ text: `Format belum terbaca. Kirim ${fields.map(f => `*${f}*`).join(' | ')}, contoh: ${example} (atau ketik \`.fs batal\`).` })
      }
      const result = await completeClaim({
        token: pendingToken,
        formValues: parsed,
        socket,
        active,
        quoted: message
      })
      if (result.error) return reply({ text: result.error })
      return
    }

    const argsText = text.replace(/^\.fs\s*/i, '').trim()
    if (!argsText) {
      return showActiveList({ flashSales, reply })
    }

    const [subRaw, ...rest] = argsText.split(/\s+/)
    const sub = subRaw.toLowerCase()
    const restText = rest.join(' ').trim()

    if (sub === 'help' || sub === 'bantuan') {
      const owner = await isBotOwner(socket, message, resolveOwner())
      const lines = [
        '*Panduan Flash Sale (.fs)*',
        '────────────────',
        '.fs · lihat daftar flash sale aktif',
        '.fs beli <kode> · klaim item flash sale',
        '.fs detail <kode> · lihat detail item',
        '.fs batal · batalkan pengisian form klaim'
      ]
      if (owner) {
        lines.push(
          '',
          '*Perintah Owner*',
          '.fs add <kode> | <nama> | <harga_normal> | <harga_fs> | <stok> | <durasi_menit> [| <maks_user>] [| <deskripsi>]',
          '.fs off <kode> · nonaktifkan item',
          '.fs del <kode> · hapus item',
          '.fs orders [kode] · lihat daftar klaim terbaru',
          '.fs selesai <orderId> · tandai order selesai',
          '.fs batal <orderId> · batalkan & refund order'
        )
      }
      return reply({ text: lines.join('\n') })
    }

    if (sub === 'selesai') {
      const owner = await isBotOwner(socket, message, resolveOwner())
      if (!owner) return reply({ text: 'Perintah ini hanya untuk owner bot.' })
      const orderId = rest[0]?.toUpperCase()
      if (!orderId) return reply({ text: 'Contoh: `.fs selesai FS-123ABC`' })
      const res = await updateOrderStatus({ orderId, nextStatus: 'done', socket, active })
      if (res.error) return reply({ text: res.error })
      return reply({ text: `Order \`${res.order.orderId}\` ditandai *selesai* dan pembeli sudah diberi tahu.` })
    }

    if (sub === 'batal' || sub === 'cancel') {
      const orderId = rest[0]?.toUpperCase()
      if (orderId && /^FS-/i.test(orderId)) {
        const owner = await isBotOwner(socket, message, resolveOwner())
        if (!owner) return reply({ text: 'Perintah ini hanya untuk owner bot.' })
        const res = await updateOrderStatus({ orderId, nextStatus: 'cancelled', socket, active })
        if (res.error) return reply({ text: res.error })
        return reply({ text: `Order \`${res.order.orderId}\` *dibatalkan*, saldo *${formatPrice(res.order.price)}* dikembalikan, dan pembeli sudah diberi tahu.` })
      }
      const token = byUserKey.get(userKey)
      if (!token) return reply({ text: 'Tidak ada proses klaim yang aktif.' })
      removeClaim(token)
      return reply({ text: 'Klaim flash sale dibatalkan.' })
    }

    if (sub === 'beli' || sub === 'buy' || sub === 'klaim') {
      const code = rest[0]?.toLowerCase()
      if (!code) return reply({ text: 'Contoh: `.fs beli <kode>`' })
      return startClaim({ code, chat, socket, message, active, reply })
    }

    if (sub === 'detail' || sub === 'info') {
      const code = rest[0]?.toLowerCase()
      if (!code) return reply({ text: 'Contoh: `.fs detail <kode>`' })
      return showDetail({ code, flashSales, reply })
    }

    if (['add', 'tambah', 'off', 'stop', 'del', 'hapus', 'orders', 'order'].includes(sub)) {
      const owner = await isBotOwner(socket, message, resolveOwner())
      if (!owner) return reply({ text: 'Perintah ini hanya untuk owner bot.' })

      if (sub === 'add' || sub === 'tambah') {
        const parts = restText.split('|').map(part => part.trim())
        if (parts.length < 6) {
          return reply({
            text: [
              'Format salah.',
              'Gunakan: `.fs add <kode> | <nama> | <harga_normal> | <harga_fs> | <stok> | <durasi_menit> [| <maks_user>] [| <deskripsi>]`',
              'Contoh: `.fs add nitro | Nitro 1 Bulan | 150000 | 75000 | 5 | 60 | 1 | Garansi 30 hari`'
            ].join('\n')
          })
        }

        const [rawCode, name, normalStr, saleStr, stockStr, durationStr, ...extraParts] = parts
        const code = rawCode.toLowerCase()
        if (!/^[a-z0-9_-]{2,24}$/.test(code)) {
          return reply({ text: 'Kode item harus 2-24 karakter (huruf, angka, `-`, atau `_`).' })
        }

        const normalPrice = Number(normalStr.replace(/\D/g, ''))
        const salePrice = Number(saleStr.replace(/\D/g, ''))
        const stock = Number.parseInt(stockStr, 10)
        const durationMinutes = Number.parseInt(durationStr, 10)
        let maxPerUser = 1
        let descList = extraParts
        if (extraParts.length && /^[1-9]\d*$/.test(extraParts[0])) {
          maxPerUser = Number.parseInt(extraParts[0], 10)
          descList = extraParts.slice(1)
        }
        const description = descList.join(' | ').trim()

        if (!name || !Number.isFinite(normalPrice) || normalPrice <= 0 || !Number.isFinite(salePrice) || salePrice <= 0) {
          return reply({ text: 'Nama, harga normal, dan harga flash sale harus valid.' })
        }
        if (!Number.isInteger(stock) || stock <= 0) {
          return reply({ text: 'Stok harus berupa angka bulat lebih dari 0.' })
        }
        if (!Number.isInteger(durationMinutes) || durationMinutes < 0) {
          return reply({ text: 'Durasi (menit) harus berupa angka bulat 0 atau lebih (0 = Unlimited).' })
        }

        const now = Date.now()
        const endsAt = durationMinutes === 0 ? null : now + durationMinutes * 60_000
        await flashSales.updateOne(
          { code },
          {
            $set: {
              code,
              name,
              normalPrice,
              salePrice,
              stock,
              initialStock: stock,
              maxPerUser,
              description,
              active: true,
              createdAt: now,
              endsAt
            }
          },
          { upsert: true }
        )

        return reply({
          text: [
            '*Flash Sale Ditambahkan*',
            '────────────────',
            `Kode: \`${code}\``,
            `Produk: *${name}*`,
            `Harga: ~${formatPrice(normalPrice)}~ → *${formatPrice(salePrice)}*`,
            `Stok: ${stock}`,
            `Maks/User: ${maxPerUser}x`,
            `Durasi: ${durationMinutes === 0 ? 'Unlimited' : `${durationMinutes} menit`}`,
            ...(description ? [`Info: ${description}`] : [])
          ].join('\n')
        })
      }

      if (sub === 'off' || sub === 'stop') {
        const code = rest[0]?.toLowerCase()
        if (!code) return reply({ text: 'Contoh: `.fs off <kode>`' })
        const res = await flashSales.updateOne({ code }, { $set: { active: false } })
        if (!res.matchedCount) return reply({ text: `Kode \`${code}\` tidak ditemukan.` })
        return reply({ text: `Flash sale \`${code}\` dinonaktifkan.` })
      }

      if (sub === 'del' || sub === 'hapus') {
        const code = rest[0]?.toLowerCase()
        if (!code) return reply({ text: 'Contoh: `.fs del <kode>`' })
        const res = await flashSales.deleteOne({ code })
        if (!res.deletedCount) return reply({ text: `Kode \`${code}\` tidak ditemukan.` })
        return reply({ text: `Flash sale \`${code}\` dihapus.` })
      }

      if (sub === 'orders' || sub === 'order') {
        const code = rest[0]?.toLowerCase()
        const filter = code ? { code } : {}
        const orders = await flashSaleOrders.find(filter).sort({ createdAt: -1 }).limit(15).toArray()
        if (!orders.length) {
          return reply({ text: code ? `Belum ada klaim untuk \`${code}\`.` : 'Belum ada klaim flash sale.' })
        }
        const lines = [
          `*Daftar Klaim Flash Sale${code ? ` (${code})` : ''}*`,
          '────────────────',
          ...orders.flatMap((o, i) => [
            `*${i + 1}. \`${o.orderId}\`* [${o.status}]`,
            `Item: ${o.itemName} (${formatPrice(o.price)})`,
            ...formatOrderFields(o),
            `Pembeli: ${o.buyerPhone}`,
            ''
          ])
        ]
        return reply({ text: lines.join('\n') })
      }
    }

    return reply({ text: 'Perintah tidak dikenali. Ketik `.fs help` untuk melihat panduan.' })
  }

  const listShopItems = () => flashSales.find({
    active: true, stock: { $gt: 0 }, ...activeEndsFilter(Date.now())
  }).sort({ createdAt: -1 }).toArray()
  return { handleFlashSale, getClaim, completeClaim, updateOrderStatus, listShopItems }
}

async function showActiveList({ flashSales, reply }) {
  const now = Date.now()
  const items = await flashSales
    .find({ active: true, stock: { $gt: 0 }, ...activeEndsFilter(now) })
    .sort({ endsAt: 1 })
    .limit(10)
    .toArray()

  if (!items.length) {
    return reply({ text: 'Belum ada *Flash Sale* yang aktif saat ini.' })
  }

  const lines = [
    '*FLASH SALE AKTIF*',
    '────────────────',
    ...items.flatMap((item, index) => [
      `*${index + 1}. ${item.name}* (\`${item.code}\`)`,
      `Harga Normal: ~${formatPrice(item.normalPrice)}~`,
      `Harga Flash Sale: *${formatPrice(item.salePrice)}*`,
      `Stok: ${item.stock}`,
      `Batas: ${getMaxPerUser(item)}x / user`,
      `Sisa Waktu: ${formatRemaining(item.endsAt, now)}`,
      ...(item.description ? [`Info: _${item.description}_`] : []),
      ''
    ]),
    '────────────────',
    'Ketik `.fs beli <kode>` untuk klaim.'
  ]

  const bodyText = lines.join('\n')

  try {
    await reply({
      text: bodyText,
      footer: 'Flash Sale · Stok terbatas',
      nativeFlow: [
        {
          text: 'Pilih Item Flash Sale',
          sections: [
            {
              title: 'Promo Aktif',
              rows: items.map(item => ({
                title: `${item.name} · ${formatPrice(item.salePrice)}`,
                description: `Stok ${item.stock} · ${formatRemaining(item.endsAt, now)}`,
                id: `fs:buy:${item.code}`
              }))
            }
          ]
        }
      ]
    })
  } catch {
    await reply({ text: bodyText })
  }
}

async function showDetail({ code, flashSales, reply }) {
  const now = Date.now()
  const item = await flashSales.findOne({ code })
  if (!item) return reply({ text: `Item flash sale \`${code}\` tidak ditemukan.` })

  const available = item.active && item.stock > 0 && (item.endsAt == null || item.endsAt > now)
  const text = [
    `*${item.name}* (\`${item.code}\`)`,
    '────────────────',
    `Harga Normal: ~${formatPrice(item.normalPrice)}~`,
    `Harga Flash Sale: *${formatPrice(item.salePrice)}*`,
    `Stok Tersisa: ${item.stock}`,
    `Status: ${available ? `Aktif (${formatRemaining(item.endsAt, now)})` : 'Tidak aktif / habis'}`,
    ...(item.description ? ['', item.description] : []),
    ...(available ? ['', `Ketik \`.fs beli ${item.code}\` untuk klaim.`] : [])
  ].join('\n')

  if (!available) return reply({ text })

  try {
    await reply({
      text,
      footer: 'Klik tombol di bawah untuk klaim',
      buttons: [{ text: `Beli ${formatPrice(item.salePrice)}`, id: `fs:buy:${item.code}` }]
    })
  } catch {
    await reply({ text })
  }
}
