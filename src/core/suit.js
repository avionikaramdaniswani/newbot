import { randomUUID } from 'node:crypto'
import { jidNormalizedUser, normalizeMessageContent } from '@itsliaaa/baileys'

const options = ['gunting', 'batu', 'kertas']
const WIN_COIN = 20
const TAX_RATE = 0.05
const WIN_TAX = Math.round(WIN_COIN * TAX_RATE)
const WIN_NET = WIN_COIN - WIN_TAX
const LOSE_COIN = 8
const addresses = (...ids) => ids.filter(Boolean).map(jidNormalizedUser)

export function createSuit(socket, active, { profiles, aliases } = {}) {
  const games = new Map()
  const send = (jid, content) => active() && socket.sendMessage(jid, content)
  const tag = id => '@' + id.split('@')[0]

  async function resolveLid(ids) {
    const direct = ids.find(id => id.endsWith('@lid'))
    if (direct) return direct
    const pn = ids.find(id => id.endsWith('@s.whatsapp.net'))
    if (!pn) return
    const fromAlias = aliases ? (await aliases.findOne({ _id: pn }).catch(() => null))?.lid : undefined
    const mapped = fromAlias || await socket.signalRepository?.lidMapping?.getLIDForPN(pn).catch(() => undefined)
    return mapped ? jidNormalizedUser(mapped) : undefined
  }

  async function adjustCoin(ids, delta) {
    if (!profiles) return
    const lid = await resolveLid(ids)
    if (!lid) return
    await profiles.findOneAndUpdate(
      { _id: lid },
      [{
        $set: {
          createdAt: { $ifNull: ['$createdAt', '$$NOW'] },
          name: { $ifNull: ['$name', 'Pengguna WhatsApp'] },
          saldo: { $ifNull: ['$saldo', 0] },
          coin: { $add: [{ $ifNull: ['$coin', 0] }, delta] }
        }
      }],
      { upsert: true }
    ).catch(() => {})
  }
  function close(game) {
    clearTimeout(game.timer)
    games.delete(game.chat)
  }
  function expire(game) {
    clearTimeout(game.timer)
    game.timer = setTimeout(() => {
      close(game)
      Promise.resolve(send(game.chat, { text: 'Waktu suit habis.' })).catch(() => {})
    }, 60000).unref()
  }

  return async function suit(message) {
    const key = message.key
    const chat = key?.remoteJid
    if (!chat || key.fromMe || !active()) return
    const group = chat.endsWith('@g.us')
    const body = normalizeMessageContent(message.message)
    const text = (body?.conversation ?? body?.extendedTextMessage?.text ?? '').trim().toLowerCase()
    const context = body?.extendedTextMessage?.contextInfo
    const sender = group ? addresses(key.participant, key.participantAlt) : addresses(chat, key.remoteJidAlt)
    const playerIndex = game => game.players.findIndex(ids => ids.some(id => sender.includes(id)))
    let game = group ? games.get(chat) : [...games.values()].find(item => item.phase === 'choosing' && playerIndex(item) >= 0)
    if (group && /^\.suit(?:\s|$)/.test(text)) {
      if (game) return send(chat, { text: 'Masih ada permainan suit di grup ini.' })
      const mentioned = addresses(...(context?.mentionedJid ?? []))
      if (mentioned.length !== 1 || !sender.length) return send(chat, { text: 'Pakai .suit @anggota untuk menantang satu pemain.' })
      const metadata = await socket.groupMetadata(chat)
      const member = metadata.participants.find(person =>
        addresses(person.id, person.lid, person.phoneNumber).includes(mentioned[0]))
      const target = addresses(mentioned[0], member?.id, member?.lid, member?.phoneNumber)
      const bot = addresses(socket.user?.id, socket.user?.lid)
      if (!member || target.some(id => sender.includes(id) || bot.includes(id))) {
        return send(chat, { text: 'Pilih anggota grup lain untuk bermain suit.' })
      }
      if (!active()) return
      if (games.has(chat) || [...games.values()].some(item =>
        item.players.flat().some(id => sender.includes(id) || target.includes(id)))) {
        return send(chat, { text: 'Salah satu pemain masih punya tantangan suit.' })
      }
      game = { chat, players: [sender, target], phase: 'waiting', token: randomUUID(), picks: [] }
      games.set(chat, game)
      expire(game)
      try {
        const sent = await send(chat, {
          text: tag(target[0]) + ', kamu ditantang suit oleh ' + tag(sender[0]) +
            '. Balas pesan ini dengan *y* untuk terima atau *t* untuk tolak. Waktu 60 detik.',
          mentions: [target[0], sender[0]]
        })
        game.prompt = sent?.key?.id
      } catch (error) {
        close(game)
        throw error
      }
      return
    }
    if (!game) return
    const index = playerIndex(game)
    if (group) {
      if (game.phase !== 'waiting' || index !== 1 || !game.prompt || context?.stanzaId !== game.prompt || !['y', 't'].includes(text)) return
      if (text === 't') {
        close(game)
        return send(chat, { text: '*Tantangan ditolak.* Suit selesai.' })
      }
      game.phase = 'choosing'
      expire(game)
      try {
        await Promise.all(game.players.map(async ids => {
          const jid = ids.find(id => id.endsWith('@s.whatsapp.net')) ?? ids[0]
          const prompt = ['*Suit · Pilihan rahasia*', '────────────────',
            'Pilih satu dalam *60 detik*.', '',
            'Tombol tidak muncul? Ketik salah satu:',
            '│ .suit gunting', '│ .suit batu', '│ .suit kertas'].join('\n')
          try {
            await send(jid, { text: prompt, buttons: options.map(option => ({
              text: option[0].toUpperCase() + option.slice(1), id: 'suit:' + game.token + ':' + option
            })) })
          } catch {
            await send(jid, { text: prompt })
          }
        }))
      } catch {
        if (games.get(chat) === game) {
          close(game)
          return send(chat, { text: 'Suit dibatalkan karena pilihan gagal dikirim ke chat pribadi.' })
        }
        return
      }
      if (games.get(chat) === game) {
        return send(chat, { text: '*Tantangan diterima.* Pilihan sudah dikirim ke chat pribadi kedua pemain.' })
      }
      return
    }
    let button = body?.buttonsResponseMessage?.selectedButtonId ?? body?.templateButtonReplyMessage?.selectedId
    if (!button && body?.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson) {
      try { button = JSON.parse(body.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson).id } catch {}
    }
    const prefix = 'suit:' + game.token + ':'
    const pick = typeof button === 'string' && button.startsWith(prefix)
      ? button.slice(prefix.length) : text.match(/^\.suit (gunting|batu|kertas)$/)?.[1]
    if (!options.includes(pick)) return
    if (game.picks[index]) return send(chat, { text: 'Pilihanmu sudah terkunci.' })
    game.picks[index] = pick
    const [first, second] = game.picks
    if (!first || !second) return send(chat, { text: '*Pilihan terkunci*\nKamu memilih *' + pick + '*. Menunggu lawan.' })
    close(game)
    const [a, b] = game.players.map(ids => ids[0])
    if (first === second) {
      return send(game.chat, {
        text: ['*Hasil Suit*', '────────────────', tag(a) + ' · ' + first, tag(b) + ' · ' + second, '*Seri!* (0 coin)'].join('\n'),
        mentions: [a, b]
      })
    }
    const aWins = options[(options.indexOf(first) + 2) % 3] === second
    const winner = aWins ? a : b
    const loser = aWins ? b : a
    const winnerIds = aWins ? game.players[0] : game.players[1]
    const loserIds = aWins ? game.players[1] : game.players[0]
    await Promise.all([adjustCoin(winnerIds, WIN_NET), adjustCoin(loserIds, -LOSE_COIN)])
    return send(game.chat, {
      text: [
        '*Hasil Suit*',
        '────────────────',
        tag(a) + ' · ' + first,
        tag(b) + ' · ' + second,
        `*Pemenang* · ${tag(winner)} (+${WIN_NET} coin, tax 5%)`,
        `*Kalah* · ${tag(loser)} (-${LOSE_COIN} coin)`
      ].join('\n'),
      mentions: [a, b]
    })
  }
}
