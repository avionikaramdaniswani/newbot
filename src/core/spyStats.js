import { profileIdentity } from './profile.js'

const rate = (wins, games) => games ? Math.round(100 * wins / games) + '%' : '—'

export async function showSpyStats({ results, aliases, socket, message, active, command }) {
  const chat = message.key.remoteJid
  const board = command === '.spyboard'
  const reply = text => active() && socket.sendMessage(chat, { text }, { quoted: message })
  if (board && !chat.endsWith('@g.us')) return reply('Pakai .spyboard di grup untuk melihat peringkatnya.')
  const lid = board ? undefined : await profileIdentity(message.key, socket.signalRepository?.lidMapping, aliases)
  if (!board && !lid) return reply('Identitas WhatsApp belum bisa dicocokkan. Coba lagi setelah memakai .profile.')
  const rows = await results.aggregate([
    { $match: board ? { group: chat } : { 'players.lid': lid } },
    { $sort: { endedAt: -1, _id: -1 } },
    { $unwind: '$players' },
    ...(board ? [] : [{ $match: { 'players.lid': lid } }]),
    { $group: {
      _id: '$players.lid', name: { $first: '$players.name' },
      games: { $sum: 1 }, wins: { $sum: { $cond: ['$players.won', 1, 0] } },
      spyGames: { $sum: { $cond: ['$players.spy', 1, 0] } },
      spyWins: { $sum: { $cond: [{ $and: ['$players.spy', '$players.won'] }, 1, 0] } }
    } },
    { $set: { ratio: { $divide: ['$wins', '$games'] } } },
    { $sort: { wins: -1, ratio: -1, _id: 1 } },
    { $limit: board ? 10 : 1 }
  ]).toArray()
  if (!rows.length) return reply('Belum ada hasil Spyfail yang tercatat.')
  const clean = name => name.replace(/[\r\n*_~`]/g, ' ').trim() || 'Pemain'
  if (board) return reply(['*Peringkat Spyfail*', '────────────────',
    ...rows.map((row, i) => (i + 1) + '. *' + clean(row.name) + '* · ' + row.wins + ' menang / ' + row.games + ' game · *' + rate(row.wins, row.games) + '*'),
    '────────────────', 'Ketik .spystats untuk lihat statistikmu.'
  ].join('\n'))
  const { name, wins, games, spyWins, spyGames } = rows[0]
  return reply([
    '*Statistik Spyfail · ' + clean(name) + '*', '────────────────',
    '│ Main · ' + games + ' game', '│ Menang · ' + wins, '│ Kalah · ' + (games - wins),
    '│ Win rate · ' + rate(wins, games), '────────────────',
    'Pemain biasa · ' + (wins - spyWins) + ' menang / ' + (games - spyGames) + ' game · ' + rate(wins - spyWins, games - spyGames),
    'Impostor · ' + spyWins + ' menang / ' + spyGames + ' game · ' + rate(spyWins, spyGames)
  ].join('\n'))
}
