export const shopItems = {
  detektif: { kind: 'title', name: 'Detektif', price: 40 },
  juara: { kind: 'title', name: 'Juara Suit', price: 60 },
  stiker: { kind: 'title', name: 'Raja Stiker', price: 80 },
  senja: { kind: 'quote', name: 'Senja Peach', price: 45, bubble: '#ffe1c8', ink: '#382117', accent: '#934218' },
  langit: { kind: 'quote', name: 'Langit Pagi', price: 45, bubble: '#e3efff', ink: '#223047', accent: '#284f96' },
  malam: { kind: 'quote', name: 'Midnight', price: 60, bubble: '#27273d', ink: '#fff7ef', accent: '#ffc18f' }
}

export function createShop({ getPublicUrl }) {
  return {
    async open(socket, message, active, blindBox = false) {
      const chat = message.key.remoteJid
      const reply = text => active() && socket.sendMessage(chat, { text }, { quoted: message })
      const base = URL.canParse(getPublicUrl()) ? new URL(getPublicUrl()) : null
      if (base?.protocol !== 'https:') return reply('Alamat web SeaBot belum diatur oleh admin SeaBot.')
      const url = new URL(blindBox ? '/blindbox?v=toko8-2' : '/shop', base)
      if (!active()) return
      const text = blindBox ? '*Tunas Kecil* · Buka blind box tanaman.' : '*SeaBot Shop* · Lihat katalog top-up game.'
      try {
        await socket.sendMessage(chat, { text, footer: blindBox ? 'SeaBot Arcade' : 'SeaBot Shop', nativeFlow: [
          { text: blindBox ? 'Buka Tunas Kecil' : 'Buka Shop', url: url.href, useWebview: true }
        ] }, { quoted: message })
      } catch {
        await reply(text + '\n' + url.href)
      }
    }
  }
}
