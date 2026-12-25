import { messageEntry } from './messageEntry.js'
import { replyWithProfile } from './profile.js'
import { handleRvo } from './rvo.js'
import { attachAntiDelete } from './antiDelete.js'
import { handleGroupStory } from './groupStory.js'
import { createSpyfail } from './spyfail.js'
import { createSuit } from './suit.js'
import { showSpyStats } from './spyStats.js'
import { handleGroupCommand, parseGroupCommand } from './groupCommands.js'
import { handleSticker } from './sticker.js'
import { handleStickerExtra } from './stickerExtras.js'
import { handleQuoteSticker, rememberQuoteAuthor, rememberQuoteContacts } from './quoteSticker.js'
import { createLeaderboard } from './leaderboard.js'
import { createMathGame } from './mathGame.js'

export function attachBotHandlers({
  sock,
  active,
  log,
  seen,
  events,
  onMessageCount,
  collections: { groups, profiles, aliases, spyResults, quoteAuthors },
  modules: { flashSale, coinMarket, tebakBom, daily, shop },
  getOwnerNumber
}) {
  const spyfail = createSpyfail(sock, active, log, { profiles, aliases, results: spyResults })
  const suit = createSuit(sock, active, { profiles, aliases })
  const leaderboard = createLeaderboard({ profiles, aliases })
  const mathGame = createMathGame({ profiles, aliases })
  const rvoQueue = new Map()
  const recentVo = new Map()
  let profileQueue = Promise.resolve()
  let pendingProfiles = 0

  function markSeen(id) {
    if (seen.has(id)) return false
    seen.add(id)
    if (seen.size > 5000) seen.delete(seen.values().next().value)
    return true
  }

  attachAntiDelete({ sock, groups, active, log, markSeen })
  sock.ev.on('contacts.upsert', list => rememberQuoteContacts(list, quoteAuthors))
  sock.ev.on('contacts.update', list => rememberQuoteContacts(list, quoteAuthors))

  sock.ev.on('messages.upsert', ({ type, messages }) => {
    if (!active()) return

    for (const message of messages) {
      if (type === 'notify') suit(message).catch(() => log.warn('Gagal memproses suit'))
      if (type === 'notify' || message.message?.pollUpdateMessage) {
        spyfail(message).catch(() => log.warn('Gagal memproses pesan Spyfail'))
      }
      rememberQuoteAuthor(message, quoteAuthors)

      if (message.key?.remoteJid?.endsWith('@g.us')) {
        log.info({
          type,
          fromMe: Boolean(message.key.fromMe),
          fields: Object.keys(message.message ?? {}),
          stub: message.messageStubType
        }, 'Event grup WhatsApp')
      }
    }

    let count = 0
    if (type === 'notify') {
      for (const message of messages) {
        const key = message.key
        if (!key?.id || !key.remoteJid || key.fromMe) continue

        const command = parseGroupCommand(message)
        if (command) {
          if (!markSeen('group:' + JSON.stringify([key.remoteJid, key.id]))) continue
          handleGroupCommand({ socket: sock, message, command, active, ownerNumber: getOwnerNumber(), groups })
            .catch(async () => {
              log.warn({ command: command.name }, 'Perintah manajemen grup gagal')
              if (active()) await sock.sendMessage(key.remoteJid, { text: 'Perintah gagal. Periksa izin bot dan pengaturan grup.' }, { quoted: message })
            }).catch(() => log.warn('Gagal mengirim balasan manajemen grup'))
          continue
        }

        if (markSeen('fs:' + JSON.stringify([key.remoteJid, key.id]))) {
          flashSale.handleFlashSale({ socket: sock, message, active }).catch(() => log.warn('Gagal memproses perintah .fs'))
          coinMarket.handleCoinMarket({ socket: sock, message, active }).catch(() => log.warn('Gagal memproses perintah kurs/convert'))
          tebakBom({ socket: sock, message, active }).catch(() => log.warn('Gagal memproses perintah .tebakbom'))
          daily({ socket: sock, message, active }).catch(() => log.warn('Gagal memproses perintah .daily'))
          leaderboard({ socket: sock, message, active }).catch(() => log.warn('Gagal memproses perintah leaderboard'))
          mathGame({ socket: sock, message, active }).catch(() => log.warn('Gagal memproses perintah .math'))
        }

        const body = message.message
        const text = body?.imageMessage?.caption ?? body?.videoMessage?.caption ?? body?.conversation ?? body?.extendedTextMessage?.text
        if (['.app','.mution','.anime','.drama','.cinema','.drakor'].includes(text?.trim().toLowerCase())) {
          const command=text.trim().toLowerCase().slice(1)
          const scope=command==='mution'?'app':command
          if (markSeen(scope+':' + JSON.stringify([key.remoteJid,key.id]))) {
            shop.openAnime(sock,message,active,scope).catch(() => log.warn('Gagal membuka '+scope))
          }
          continue
        }
        if (['.mart','.supermarket','.rpg','.shop','.blindbox','.aity','.aitycoon'].includes(text?.trim().toLowerCase())) {
          if (markSeen('shop:' + JSON.stringify([key.remoteJid, key.id]))) {
            shop.open(sock, message, active, text.trim().toLowerCase() === '.blindbox', ['.aity','.aitycoon'].includes(text.trim().toLowerCase()), text.trim().toLowerCase() === '.rpg', ['.mart','.supermarket'].includes(text.trim().toLowerCase())).catch(() => log.warn('Gagal membuka Shop'))
          }
          continue
        }
        const statsCommand = text?.trim().toLowerCase()
        if (statsCommand === '.spyboard' || statsCommand === '.spystats') {
          if (!markSeen('spystats:' + JSON.stringify([key.remoteJid, key.id]))) continue
          showSpyStats({ results: spyResults, aliases, socket: sock, message, active, command: statsCommand })
            .catch(async () => {
              log.warn('Gagal membaca statistik Spyfail')
              if (active()) await sock.sendMessage(key.remoteJid, { text: 'Statistik Spyfail belum bisa dibaca. Coba lagi sebentar.' })
            }).catch(() => {})
          continue
        }

        const stickerCommand = text?.trim().toLowerCase()
        const quoteCommand = /^\.qc(?:\s|$)/.test(stickerCommand ?? '')
        const extra = text?.trim().match(/^\.(meme|brat|bratvid|wm)(?:\s+([\s\S]+))?$/i)
        if (['.sticker', '.s'].includes(stickerCommand) || quoteCommand || extra) {
          if (!markSeen('sticker:' + JSON.stringify([key.remoteJid, key.id]))) continue
          const handler = extra ? handleStickerExtra : quoteCommand ? handleQuoteSticker : handleSticker
          handler({ socket: sock, message, command: extra, profiles, aliases, quoteAuthors, active })
            .catch(() => log.warn('Gagal membalas perintah stiker'))
          continue
        }

        if (/^\.groupstory(?:\s|$)/i.test(text?.trim() ?? '')) {
          if (!markSeen('story:' + JSON.stringify([key.remoteJid, key.id]))) continue
          handleGroupStory({ socket: sock, message, active }).catch(() => log.error('Gagal memproses .groupstory'))
        }
      }

      for (const message of messages) {
        const entry = messageEntry(message)
        if (!entry || !markSeen(entry.id)) continue
        events.unshift({ ...entry, time: Date.now() })
        if (events.length > 30) events.pop()
        count++
        if (entry.preview.toLowerCase() === '.profile' && pendingProfiles < 25) {
          pendingProfiles++
          profileQueue = profileQueue.then(async () => {
            if (active()) await replyWithProfile({ socket: sock, message, profiles, aliases, active })
            await new Promise(resolve => setTimeout(resolve, 750))
          }).catch(() => log.error('Gagal memproses perintah .profile'))
            .finally(() => { pendingProfiles-- })
        }
      }
    }

    if (type === 'notify' || type === 'append') {
      for (const message of messages) {
        const jid = message.key?.remoteJid
        if (!jid?.endsWith('@g.us') || message.key.fromMe || !message.key.id || !message.message) continue
        if (type === 'append') {
          const age = Date.now() - Number(message.messageTimestamp) * 1000
          if (!(age >= -30000 && age <= 120000)) continue
        }
        if (!markSeen('rvo:' + JSON.stringify([jid, message.key.id]))) continue
        const task = (rvoQueue.get(jid) ?? Promise.resolve())
          .then(() => handleRvo({ socket: sock, message, groups, active, log, recentVo, allowToggle: type === 'notify' }))
          .catch(() => log.error('Gagal memproses RVO'))
          .finally(() => { if (rvoQueue.get(jid) === task) rvoQueue.delete(jid) })
        rvoQueue.set(jid, task)
      }
    }

    if (type === 'notify' && count) {
      onMessageCount(count)
    }
  })
}
