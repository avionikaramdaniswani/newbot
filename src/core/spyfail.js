import { createHash, randomInt } from 'node:crypto'
import { decryptPollVote, jidNormalizedUser } from '@itsliaaa/baileys'
import { profileIdentity } from './profile.js'
import { spyfailWords } from './spyfailWords.js'

const ids = key => [key.participant, key.participantAlt].filter(Boolean).map(jidNormalizedUser)
const matches = (player, addresses) => player.ids.some(id => addresses.includes(id))
const hash = value => createHash('sha256').update(value).digest('hex')
const normalizeClue = value => value.normalize('NFKC').toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export function createSpyfail(socket, active, log, { profiles, aliases, results } = {}) {
  const games = new Map()
  const send = (jid, content) => active() && socket.sendMessage(jid, content)
  function later(game, ms, action) {
    return setTimeout(() => {
      if (active() && games.get(game.jid) === game) action().catch(() => fail(game))
    }, ms)
  }
  function finish(game) {
    clearTimeout(game.timer)
    clearTimeout(game.warning)
    games.delete(game.jid)
  }
  async function fail(game) {
    if (games.get(game.jid) !== game) return
    finish(game)
    log.warn('Sesi Spyfail gagal')
    await send(game.jid, { text: 'Spyfail dihentikan karena pengiriman pesan gagal. Buat lobi baru dengan .spyfail.' }).catch(() => {})
  }
  async function poll(game, candidates, runoff = false) {
    game.phase = 'poll'
    game.ballot = null
    const labels = candidates.map(i => (i + 1) + '. ' + game.players[i].name)
    const sent = await send(game.jid, { poll: {
      name: runoff ? 'Spyfail · voting ulang (20 detik)' : 'Spyfail · siapa yang mendapat kata berbeda? (40 detik)',
      values: labels, selectableCount: 1
    } })
    const secret = sent?.message?.messageContextInfo?.messageSecret
    if (!sent?.key?.id || !secret) throw new Error('Metadata polling tidak tersedia')
    const ballot = {
      id: sent.key.id, secret, votes: new Map(),
      options: new Map(labels.map((label, i) => [hash(label), candidates[i]]))
    }
    game.ballot = ballot
    if (game.test) {
      for (const [i, player] of game.players.entries()) {
        if (!player.simulated || !game.remaining.includes(i)) continue
        const choices = candidates.filter(candidate => candidate !== i)
        if (choices.length) ballot.votes.set(i, { choice: choices[randomInt(choices.length)], timestamp: 0 })
      }
    }
    game.timer = later(game, runoff ? 20000 : 40000, async () => {
      game.ballot = null
      const scores = new Map(candidates.map(i => [i, 0]))
      for (const { choice } of ballot.votes.values()) {
        if (scores.has(choice)) scores.set(choice, scores.get(choice) + 1)
      }
      const highest = Math.max(...scores.values())
      const tied = candidates.filter(i => scores.get(i) === highest)
      if (highest && tied.length > 1 && !runoff) return poll(game, tied, true)
      const caught = highest > 0 && tied.length === 1 && tied[0] === game.spy
      if (highest > 0 && tied.length === 1) {
        const eliminated = tied[0]
        game.remaining = game.remaining.filter(i => i !== eliminated)
        await send(game.jid, { text: '*' + game.players[eliminated].name + '* tereliminasi · ' + highest + ' suara.' })
      } else {
        await send(game.jid, { text: highest ? 'Suara masih seri. Ronde berakhir tanpa eliminasi.' : 'Tidak ada suara. Ronde berakhir tanpa eliminasi.' })
      }
      if (!caught && game.remaining.length > 2) return beginRound(game)
      const player = game.players[game.spy]
      const spy = player.ids[0]
      finish(game)
      let reward = 'Mode tes · tanpa hadiah coin.'
      let statsNotice
      if (!game.test) {
        try {
          await results.updateOne({ _id: game.jid + ':' + ballot.id }, { $setOnInsert: {
            group: game.jid, endedAt: new Date(),
            players: game.players.map((entrant, index) => ({
              lid: entrant.lid, name: entrant.name, spy: index === game.spy,
              won: caught ? index !== game.spy : index === game.spy
            }))
          } }, { upsert: true })
        } catch {
          log.warn('Statistik Spyfail gagal disimpan')
          statsNotice = 'Statistik ronde ini belum bisa dikonfirmasi.'
        }
        const winners = caught ? game.remaining.map(i => game.players[i]) : [player]
        const amount = caught ? 20 : 30
        try {
          await profiles.bulkWrite(winners.map(winner => ({
            updateOne: {
              filter: { _id: winner.lid },
              update: { $inc: { coin: amount }, $setOnInsert: { name: winner.name, createdAt: new Date() } },
              upsert: true
            }
          })), { ordered: false })
          reward = 'Hadiah · ' + amount + ' coin per pemenang. Cek saldo lewat .profile.'
        } catch {
          log.warn('Penyimpanan hadiah Spyfail gagal')
          reward = 'Penyimpanan hadiah belum bisa dikonfirmasi. Cek saldo lewat .profile.'
        }
      }
      await send(game.jid, { text: [
        '*Hasil Spyfail*', caught ? 'Pemain berhasil menemukan penyusup.' : 'Penyusup menang.',
        'Penyusup · ' + (spy ? '@' + spy.split('@')[0] : player.name), 'Kata mayoritas · ' + game.words[0],
        'Kata penyusup · ' + game.words[1], reward, statsNotice
      ].filter(Boolean).join('\n'), mentions: spy ? [spy] : [] })
    })
  }
  async function beginRound(game) {
    game.phase = 'break'
    game.round++
    game.step = 0
    await send(game.jid, {
      text: '*Spyfail · Ronde ' + game.round + '*\n' + game.remaining.length +
        ' pemain masih bertahan. Siapkan satu petunjuk. Giliran pertama dimulai dalam 5 detik.'
    })
    game.timer = later(game, 5000, async () => {
      game.phase = 'clues'
      await turn(game)
    })
  }
  async function turn(game) {
    clearTimeout(game.timer)
    clearTimeout(game.warning)
    game.prompt = null
    const count = game.remaining.length
    if (game.step >= count) return poll(game, game.remaining)
    const player = game.players[game.remaining[(game.step + game.round - 1) % count]]
    game.current = player
    if (player.simulated) {
      const clues = ['Biasanya dipakai atau dinikmati sehari-hari.', 'Banyak orang sudah mengenalnya.']
      await send(game.jid, { text: '*Ronde ' + game.round + ' · ' + player.name + '*\n' + clues[(game.round - 1 + Number(player === game.players[2])) % clues.length] })
      game.timer = later(game, 1200, async () => {
        game.step++
        await turn(game)
      })
      return
    }
    const id = player.ids[0]
    const sent = await send(game.jid, {
      text: '*Spyfail · Ronde ' + game.round + '*\nGiliran @' + id.split('@')[0] + '. Balas pesan ini dengan satu petunjuk dalam 30 detik.',
      mentions: [id]
    })
    if (!sent?.key?.id) throw new Error('Pesan giliran tidak tersedia')
    game.prompt = sent.key.id
    game.deadline = Date.now() + 30000
    game.warning = later(game, 25000, async () => {
      await send(game.jid, { text: 'Sisa 5 detik untuk giliran ini.' })
    })
    game.timer = later(game, 30000, async () => {
      game.step++
      await turn(game)
    })
  }
  function readVote(game, message, update, addresses) {
    const ballot = game.ballot
    if (!ballot || update.pollCreationMessageKey?.id !== ballot.id || !update.vote) return
    const index = game.players.findIndex(player => matches(player, addresses))
    if (!game.remaining.includes(index)) return
    const creators = [update.pollCreationMessageKey.participant, socket.user?.id, socket.user?.lid]
      .filter(Boolean).map(jidNormalizedUser)
    for (const creator of new Set(creators)) {
      for (const voter of addresses) {
        let decoded
        try {
          decoded = decryptPollVote(update.vote, { pollCreatorJid: creator, voterJid: voter, pollMsgId: ballot.id, pollEncKey: ballot.secret })
        } catch { continue }
        const options = decoded.selectedOptions ?? []
        const choice = options.length === 1 ? ballot.options.get(Buffer.from(options[0]).toString('hex')) : undefined
        if (options.length && choice === undefined) return
        const timestamp = Number(update.senderTimestampMs || 0)
        if (timestamp >= (ballot.votes.get(index)?.timestamp ?? 0)) ballot.votes.set(index, { choice, timestamp })
        return
      }
    }
    log.warn('Vote Spyfail gagal didekripsi')
  }
  return async message => {
    const jid = message.key?.remoteJid
    if (!active() || !jid?.endsWith('@g.us') || message.key.fromMe) return
    const addresses = ids(message.key)
    if (!addresses.length) return
    const content = message.message
    const text = (content?.conversation ?? content?.extendedTextMessage?.text)?.trim() ?? ''
    const command = text.toLowerCase()
    let game = games.get(jid)
    try {
      if (command === '.spyfail' || command === '.spytest') {
        if (game) return await send(jid, { text: 'Sudah ada sesi Spyfail di grup ini.' })
        game = { jid, phase: 'lobby', players: [], host: addresses }
        games.set(jid, game)
        game.players.push({ ids: addresses, name: message.pushName?.trim().slice(0, 38) || 'Pemain 1' })
        if (command === '.spytest') {
          game.test = true
          game.players.push(
            { ids: [], name: 'Simulasi A', simulated: true },
            { ids: [], name: 'Simulasi B', simulated: true }
          )
          await send(jid, { text: '*Spyfail · Tes Solo*\nDua pemain simulasi ikut memberi petunjuk dan memberikan suara. Cek kata di chat pribadi bot.' })
          return await start(game)
        }
        game.timer = later(game, 300000, async () => {
          finish(game)
          await send(jid, { text: 'Lobi Spyfail kedaluwarsa.' })
        })
        return await send(jid, { text: '*Lobi Spyfail*\nPembuat lobi sudah masuk. Pakai .joinspy untuk bergabung dan .startspy untuk mulai (3–12 pemain). Lobi berlaku 5 menit.' })
      }
      if (!game) {
        if (command === '.joinspy' || command === '.startspy') await send(jid, { text: 'Buat lobi dulu dengan .spyfail.' })
        return
      }
      if (command === '.joinspy') {
        if (game.phase !== 'lobby') return await send(jid, { text: 'Game sudah dimulai.' })
        if (game.players.some(player => matches(player, addresses))) return await send(jid, { text: 'Kamu sudah masuk lobi.' })
        if (game.players.length >= 12) return await send(jid, { text: 'Lobi sudah penuh.' })
        game.players.push({ ids: addresses, name: message.pushName?.trim().slice(0, 38) || 'Pemain ' + (game.players.length + 1) })
        return await send(jid, { text: 'Pemain bergabung · ' + game.players.length + '/12.' })
      }
      if (command === '.startspy') {
        if (game.phase !== 'lobby') return
        if (!addresses.some(id => game.host.includes(id))) return await send(jid, { text: 'Pembuat lobi yang bisa mulai.' })
        if (game.players.length < 3) return await send(jid, { text: 'Minimal 3 pemain untuk mulai.' })
        return await start(game)
      }
      if (content?.pollUpdateMessage) return readVote(game, message, content.pollUpdateMessage, addresses)
      if (game.phase === 'clues' && game.prompt && Date.now() <= game.deadline && text && !text.startsWith('.') &&
          matches(game.current, addresses) && content?.extendedTextMessage?.contextInfo?.stanzaId === game.prompt) {
        const clue = normalizeClue(text)
        if (!clue) return
        const secret = normalizeClue(game.words[Number(game.current === game.players[game.spy])])
        const history = game.current.clues ??= new Set()
        if (history.has(clue) || (' ' + clue + ' ').includes(' ' + secret + ' ')) {
          await send(jid, { text: 'Petunjuk tidak valid. Balas pesan giliran dengan petunjuk baru sebelum waktu habis.' })
          return
        }
        history.add(clue)
        game.step++
        await turn(game)
      }
    } catch {
      if (game) await fail(game)
    }
  }

  async function start(game) {
        game.phase = 'dealing'
        if (!game.test) {
          for (const player of game.players) {
            player.lid = await profileIdentity({
              remoteJid: game.jid, participant: player.ids[0], participantAlt: player.ids[1]
            }, socket.signalRepository?.lidMapping, aliases)
          }
          const lids = game.players.map(player => player.lid)
          if (lids.some(lid => !lid) || new Set(lids).size !== lids.length) {
            finish(game)
            await send(game.jid, { text: 'Identitas pemain belum bisa diverifikasi untuk hadiah. Coba .profile, lalu buat lobi baru.' })
            return
          }
        }
        clearTimeout(game.timer)
        game.spy = randomInt(game.players.length)
        const pair = spyfailWords[randomInt(spyfailWords.length)]
        game.words = randomInt(2) ? [...pair].reverse() : pair
        for (const [i, player] of game.players.entries()) {
          if (player.simulated) continue
          const dm = player.ids.find(id => id.endsWith('@s.whatsapp.net')) ?? player.ids[0]
          if (!await send(dm, { text: '*Spyfail*\nKata kamu · *' + game.words[Number(i === game.spy)] + '*\nBeri petunjuk saat giliranmu di grup.' })) {
            throw new Error('Kata gagal dikirim')
          }
        }
        game.remaining = game.players.map((_, i) => i)
        game.round = 0
        await beginRound(game)
  }
}
