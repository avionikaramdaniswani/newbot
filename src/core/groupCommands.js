import { downloadContentFromMessage, jidNormalizedUser } from '@itsliaaa/baileys'

const ownerCommands = new Set(['grouplist', 'creategroup', 'join', 'leave'])
const groupCommands = new Set([
  'link', 'resetlink', 'add', 'kick', 'promote', 'demote', 'requests', 'approve',
  'setname', 'setdesc', 'setphoto', 'delphoto', 'close', 'open', 'lock', 'unlock',
  'addmode', 'timer', 'approval', 'setlabel', 'hidetag', 'warn', 'setwarn', 'delwarn'
])
const warnCommands = new Set(['warn', 'cekwarn', 'setwarn', 'delwarn'])
const memberActions = { add: 'add', kick: 'remove', promote: 'promote', demote: 'demote' }
const groupSettings = { close: 'announcement', open: 'not_announcement', lock: 'locked', unlock: 'unlocked' }
const timers = { '24h': 86400, '7d': 604800, '90d': 7776000, off: 0 }

export function parseGroupCommand(message) {
  const body = message.message
  const text = body?.conversation ?? body?.extendedTextMessage?.text ?? body?.imageMessage?.caption
  const match = text?.trim().match(/^\.([a-z]+)(?:\s+([\s\S]+))?$/i)
  if (!match) return
  const name = match[1].toLowerCase()
  if (ownerCommands.has(name) || groupCommands.has(name) || warnCommands.has(name) || name === 'inviteinfo' || name === 'menu') {
    return { name, args: match[2]?.trim() ?? '' }
  }
}

function inviteCode(value) {
  return value.match(/^(?:(?:https:\/\/)?chat\.whatsapp\.com\/)?([a-z0-9_-]{8,64})(?:\?[^\s]*)?$/i)?.[1]
}

function phoneJid(value) {
  const digits = value.replace(/^\+/, '')
  return /^[1-9]\d{7,14}$/.test(digits) ? digits + '@s.whatsapp.net' : undefined
}

function memberResult(result) {
  if (!Array.isArray(result) || !result.length) return 'WhatsApp tidak mengembalikan hasil perubahan anggota.'
  const code = String(result[0].status)
  return code === '200' ? 'Perubahan anggota berhasil.' : 'Perubahan anggota ditolak WhatsApp (kode ' + code + ').'
}

export async function handleGroupCommand({ socket, message, command, active, ownerNumber, groups }) {
  const { name, args } = command
  const chat = message.key.remoteJid
  const inGroup = chat.endsWith('@g.us')
  const body = message.message
  const context = body?.extendedTextMessage?.contextInfo ?? body?.imageMessage?.contextInfo
  const reply = text => active() && socket.sendMessage(chat, { text }, { quoted: message })
  const author = new Set((inGroup ? [message.key.participant, message.key.participantAlt] : [chat, message.key.remoteJidAlt])
    .filter(Boolean).map(jidNormalizedUser))
  if (!active()) return

  if (name === 'menu') {
    const rows = [
      '*Menu SeaBot*',
      '────────────────',
      '╭─ *Shop & Ekonomi*',
      '│ ▸ .fs → flash sale aktif',
      '│ ▸ .daily → klaim coin 12j',
      '│ ▸ .kurs → kurs coin live',
      '│ ▸ .convert <jml> → ke saldo',
      '│ ▸ .topcoin → peringkat coin',
      '│ ▸ .topsaldo → peringkat saldo',
      '╰───────────────',
      '',
      '╭─ *Hiburan*',
      '│ ▸ .app / .mution → beranda MUTION',
      '│ ▸ .anime → nonton anime',
      '│ ▸ .drama → nonton drama pendek',
      '│ ▸ .cinema → film dan serial',
      '│ ▸ .drakor → drama Korea',
      '╰───────────────',
      '',
      '╭─ *Game*',
      '│ ▸ .mart → Mution Mart',
      '│ ▸ .rpg → Mution Chronicles',
      '│ ▸ .aity → AI Tycoon',
      '│ ▸ .tebakbom → game 9 kotak',
      '│ ▸ .math 1|2|3 → kuis hitung',
      ...(inGroup ? [
        '│ ▸ .suit @tag → main suit',
        '│ ▸ .spyfail → buat lobi',
        '│ ▸ .joinspy → gabung lobi',
        '│ ▸ .startspy → mulai game',
        '│ ▸ .spyboard → papan skor'
      ] : []),
      '╰───────────────',
      '',
      '╭─ *Stiker*',
      '│ ▸ .s / .sticker → stiker',
      '│ ▸ .qc [teks] → kutipan',
      '│ ▸ .meme a | b → meme',
      '│ ▸ .brat teks → brat',
      '│ ▸ .bratvid teks → brat vid',
      '│ ▸ .wm pkg | author → wm',
      '╰───────────────',
      '',
      '╭─ *Info*',
      '│ ▸ .profile → saldo & coin',
      '│ ▸ .shop → katalog top-up game',
      '│ ▸ .inviteinfo → info link',
      ...(inGroup ? ['│ ▸ .group → status grup'] : []),
      '╰───────────────'
    ]
    if (inGroup) {
      const metadata = await socket.groupMetadata(chat).catch(() => null)
      const admin = metadata?.participants?.some(member =>
        ['admin', 'superadmin'].includes(member.admin) &&
        [member.id, member.lid, member.phoneNumber].filter(Boolean).some(id => author.has(jidNormalizedUser(id))))
      if (admin) {
        rows.push(
          '',
          '╭─ *Admin Grup*',
          '│ ▸ .vo → aktif/nonaktif VO otomatis (admin)',
          '│ ▸ .rvo → balas media sekali lihat',
          '│ ▸ .hidetag <pesan> → tag semua',
          '│ ▸ .groupstory → story grup',
          '│ ▸ .link / .resetlink',
          '│ ▸ .warn / .delwarn @anggota · .setwarn <batas>',
          '│ ▸ .add / .kick',
          '│ ▸ .promote / .demote',
          '│ ▸ .requests / .approve',
          '│ ▸ .setname / .setdesc',
          '│ ▸ .setphoto / .delphoto',
          '│ ▸ .setlabel → label grup',
          '│ ▸ .close / .open',
          '│ ▸ .lock / .unlock',
          '│ ▸ .addmode admin|all',
          '│ ▸ .approval on|off',
          '│ ▸ .timer 24h|7d|90d|off',
          '╰───────────────'
        )
      }
    }
    const owner = phoneJid(ownerNumber ?? '')
    const lid = [...author].find(id => id.endsWith('@lid'))
    const mapped = owner && lid && !author.has(owner)
      ? await socket.signalRepository?.lidMapping?.getPNForLID(lid).catch(() => undefined) : undefined
    if (owner && (author.has(owner) || jidNormalizedUser(mapped) === owner)) {
      rows.push(
        '',
        '╭─ *Owner Bot*',
        '│ ▸ .fs add/off/del/orders',
        ...(inGroup
          ? ['│ ▸ .leave → keluar grup']
          : [
              '│ ▸ .grouplist → daftar grup',
              '│ ▸ .join <kode> → masuk grup',
              '│ ▸ .creategroup <no> <nama>'
            ]),
        '╰───────────────'
      )
    }
    return reply(rows.join('\n'))
  }

  let groupMeta
  if (ownerCommands.has(name)) {
    const owner = phoneJid(ownerNumber ?? '')
    const lid = [...author].find(id => id.endsWith('@lid'))
    const mapped = owner && lid && !author.has(owner)
      ? await socket.signalRepository?.lidMapping?.getPNForLID(lid) : undefined
    if (!owner || (!author.has(owner) && jidNormalizedUser(mapped) !== owner)) return reply('Perintah ini khusus owner bot.')
    if (!inGroup && name === 'leave') return reply('Pakai .leave di grup yang ingin ditinggalkan.')
    if (inGroup && name !== 'leave') return reply('Pakai perintah owner ini di chat pribadi bot.')
  } else if (groupCommands.has(name)) {
    if (!inGroup) return reply('Pakai perintah ini di grup yang ingin dikelola.')
    groupMeta = await socket.groupMetadata(chat)
    const isAdmin = groupMeta.participants.some(member =>
      ['admin', 'superadmin'].includes(member.admin) &&
      [member.id, member.lid, member.phoneNumber].filter(Boolean).some(id => author.has(jidNormalizedUser(id)))
    )
    if (!isAdmin) {
      let isOwner = false
      if (name === 'hidetag') {
        const owner = phoneJid(ownerNumber ?? '')
        const lid = [...author].find(id => id.endsWith('@lid'))
        const mapped = owner && lid && !author.has(owner)
          ? await socket.signalRepository?.lidMapping?.getPNForLID(lid).catch(() => undefined) : undefined
        isOwner = Boolean(owner && (author.has(owner) || jidNormalizedUser(mapped) === owner))
      }
      if (!isOwner) return reply('Perintah ini khusus admin grup.')
    }
  }

  if (!active()) return
  if (warnCommands.has(name)) {
    if (!inGroup) return reply('Pakai perintah Warn di grup.')
    return handleWarn({ name, args, chat, context, author, groupMeta, groups, socket, message, active, reply })
  }
  if (name === 'hidetag') {
    const quoted = context?.quotedMessage
    const text = (
      args ||
      quoted?.conversation ||
      quoted?.extendedTextMessage?.text ||
      quoted?.imageMessage?.caption ||
      quoted?.videoMessage?.caption ||
      ''
    ).trim()
    if (!text) return reply('Pakai .hidetag <pesan> atau balas pesan dengan .hidetag.')
    const mentions = groupMeta.participants.map(p => jidNormalizedUser(p.id)).filter(Boolean)
    return socket.sendMessage(chat, { text, mentions })
  }
  if (name === 'grouplist') {
    const groups = Object.values(await socket.groupFetchAllParticipating())
    return reply(groups.length ? ['*Daftar Grup*', ...groups.slice(0, 40).map(g => g.subject + ' · ' + g.id),
      ...(groups.length > 40 ? ['Total ' + groups.length + ' grup.'] : [])].join('\n') : 'Bot belum bergabung dengan grup.')
  }
  if (name === 'join' || name === 'inviteinfo') {
    const code = inviteCode(args)
    if (!code) return reply('Format: .' + name + ' <link atau kode undangan>')
    if (name === 'join') {
      await socket.groupAcceptInvite(code)
      return reply('Bot sudah bergabung.')
    }
    const group = await socket.groupGetInviteInfo(code)
    return reply(['*Info Undangan Grup*', 'Nama · ' + group.subject, 'ID · ' + group.id,
      'Anggota · ' + (group.size ?? group.participants?.length ?? 'Belum tersedia')].join('\n'))
  }
  if (name === 'creategroup') {
    const parts = args.match(/^(\S+)\s+([\s\S]+)$/)
    const participant = parts && phoneJid(parts[1])
    if (!participant) return reply('Format: .creategroup <nomor internasional> <nama grup>')
    const group = await socket.groupCreate(parts[2], [participant])
    return reply('Grup dibuat. ID · ' + group.id)
  }
  if (name === 'leave') {
    await reply('Bot akan keluar dari grup ini.')
    if (active()) await socket.groupLeave(chat)
    return
  }
  if (name === 'link' || name === 'resetlink') {
    const code = name === 'link' ? await socket.groupInviteCode(chat) : await socket.groupRevokeInvite(chat)
    return reply(code ? 'https://chat.whatsapp.com/' + code : 'Kode undangan tidak tersedia.')
  }
  if (Object.hasOwn(memberActions, name)) {
    const target = name === 'add' ? phoneJid(args) : context?.mentionedJid?.[0]
    if (!target) return reply('Format: .' + name + (name === 'add' ? ' <nomor internasional>' : ' @anggota'))
    return reply(memberResult(await socket.groupParticipantsUpdate(chat, [target], memberActions[name])))
  }
  if (name === 'requests' || name === 'approve') {
    const requests = await socket.groupRequestParticipantsList(chat)
    if (name === 'requests') return reply(requests.length
      ? ['*Permintaan Bergabung*', ...requests.slice(0, 30).map(item => item.jid)].join('\n')
      : 'Tidak ada permintaan bergabung.')
    const phone = phoneJid(args)
    if (!phone) return reply('Format: .approve <nomor internasional>')
    const lid = await socket.signalRepository?.lidMapping?.getLIDForPN(phone)
    const pending = requests.find(item => item.jid === phone || item.jid === lid)
    if (!pending) return reply('Permintaan untuk nomor itu tidak ditemukan.')
    return reply(memberResult(await socket.groupRequestParticipantsUpdate(chat, [pending.jid], 'approve')))
  }
  if (name === 'setphoto') {
    const source = body?.imageMessage ?? context?.quotedMessage?.imageMessage
    if (!source || source.viewOnce) return reply('Balas atau lampirkan foto biasa dengan .setphoto.')
    const stream = await downloadContentFromMessage(source, 'image')
    try {
      if (!active()) return
      const chunks = []
      let length = 0
      for await (const chunk of stream) {
        length += chunk.length
        if (length > 10 * 1024 * 1024) return await reply('Ukuran foto maksimal 10 MB.')
        chunks.push(chunk)
      }
      if (active()) await socket.updateProfilePicture(chat, Buffer.concat(chunks))
    } finally {
      stream.destroy()
    }
  } else if (name === 'delphoto') {
    await socket.removeProfilePicture(chat)
  } else if (Object.hasOwn(groupSettings, name)) {
    await socket.groupSettingUpdate(chat, groupSettings[name])
  } else if (name === 'addmode') {
    if (!['admin', 'all'].includes(args)) return reply('Format: .addmode admin atau .addmode all')
    await socket.groupMemberAddMode(chat, args === 'admin' ? 'admin_add' : 'all_member_add')
  } else if (name === 'timer') {
    if (!Object.hasOwn(timers, args)) return reply('Format: .timer 24h, 7d, 90d, atau off')
    await socket.groupToggleEphemeral(chat, timers[args])
  } else if (name === 'approval') {
    if (!['on', 'off'].includes(args)) return reply('Format: .approval on atau .approval off')
    await socket.groupJoinApprovalMode(chat, args)
  } else {
    if (!args) return reply('Isi teks setelah .' + name + '.')
    if (name === 'setname') await socket.groupUpdateSubject(chat, args)
    if (name === 'setdesc') await socket.groupUpdateDescription(chat, args)
    if (name === 'setlabel') await socket.updateMemberLabel(chat, args)
  }
  return reply('Pengaturan grup diperbarui.')
}

async function handleWarn({ name, args, chat, context, author, groupMeta, groups, socket, message, active, reply }) {
  const filter = { _id: chat }
  if (name === 'setwarn') {
    if (!args) {
      const settings = await groups.findOne(filter)
      return reply('Batas warn grup · ' + (settings?.warnLimit ?? 3))
    }
    if (!/^(?:[1-9]|[1-9]\d|100)$/.test(args)) return reply('Pakai .setwarn <angka 1–100>.')
    await groups.updateOne(filter, { $set: { warnLimit: Number(args) } }, { upsert: true })
    return reply('Batas warn grup sekarang · ' + args)
  }

  const tagged = context?.mentionedJid ?? []
  const quotedAuthor = context?.stanzaId && context.participant
  if (tagged.length > 1) return reply('Pilih satu anggota saja.')
  const target = tagged[0] || quotedAuthor
  if (args && (!tagged.length || !/^@\d+$/.test(args))) return reply('Pakai .' + name + ' @anggota atau balas pesannya tanpa teks tambahan.')
  if (!target && (name !== 'cekwarn' || context?.stanzaId)) {
    return reply('Tag anggota atau balas pesannya dengan .' + name + '.')
  }
  const metadata = groupMeta ?? await socket.groupMetadata(chat)
  const addresses = target ? new Set([jidNormalizedUser(target)]) : author
  const member = metadata.participants.find(person =>
    [person.id, person.lid, person.phoneNumber].filter(Boolean)
      .some(id => addresses.has(jidNormalizedUser(id))))
  if (!member) return reply('Anggota grup tidak ditemukan.')
  if (!active()) return
  const id = jidNormalizedUser(member.lid || member.id)
  const encoded = Buffer.from(id).toString('hex')
  const path = 'warnCounts.' + encoded
  let settings
  if (name === 'warn') {
    settings = await groups.findOneAndUpdate(filter, { $inc: { [path]: 1 } }, { upsert: true, returnDocument: 'after' })
  } else if (name === 'delwarn') {
    settings = await groups.findOneAndUpdate(filter, { $unset: { [path]: '' } }, { returnDocument: 'after' })
  } else {
    settings = await groups.findOne(filter)
  }
  const count = settings?.warnCounts?.[encoded] ?? 0
  const limit = settings?.warnLimit ?? 3
  const title = { warn: 'Peringatan Grup', delwarn: 'Warn Direset', cekwarn: 'Status Warn' }[name]
  const admins = name === 'warn' && count === limit ? metadata.participants
    .filter(person => ['admin', 'superadmin'].includes(person.admin))
    .map(person => jidNormalizedUser(person.id)).filter(Boolean) : []
  const tag = jid => '@' + jid.split('@')[0]
  const text = ['*' + title + '*', '────────────────',
    '│ *Anggota* · ' + tag(id), '│ *Warn* · ' + count + '/' + limit]
  if (admins.length) text.push('', 'Batas tercapai. Mohon tinjau · ' + admins.map(tag).join(' '))
  if (active()) await socket.sendMessage(chat, { text: text.join('\n'), mentions: [...new Set([id, ...admins])] }, { quoted: message })
}
