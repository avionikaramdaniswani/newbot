export const shopItems = {
  detektif: { kind: 'title', name: 'Detektif', price: 40 },
  juara: { kind: 'title', name: 'Juara Suit', price: 60 },
  stiker: { kind: 'title', name: 'Raja Stiker', price: 80 },
  senja: { kind: 'quote', name: 'Senja Peach', price: 45, bubble: '#ffe1c8', ink: '#382117', accent: '#934218' },
  langit: { kind: 'quote', name: 'Langit Pagi', price: 45, bubble: '#e3efff', ink: '#223047', accent: '#284f96' },
  malam: { kind: 'quote', name: 'Midnight', price: 60, bubble: '#27273d', ink: '#fff7ef', accent: '#ffc18f' }
}

export function createShop({ getPublicUrl, issueMart, issueRpg, issueTycoon, issueAnime, issueDrama, issueCinema, issueDrakor }) {
  return {
    async openAnime(socket, message, active, scope='anime') {
      if (!active()) return
      const send = body => socket.sendMessage(message.key.remoteJid, body, {quoted:message})
      const base = getPublicUrl()
      if (!URL.canParse(base) || new URL(base).protocol !== 'https:') {
        return send({text:'Alamat HTTPS SeaBot belum diatur.'})
      }
      const [appName,issue]={
        app:['MUTION',issueAnime],anime:['Mutionime',issueAnime],
        drama:['MuDrama',issueDrama],cinema:['Mutionema',issueCinema],drakor:['MutionK',issueDrakor]
      }[scope]
      const link = new URL('/'+scope, base)
      const jid = message.key.remoteJid
      if (issue && /@(s\.whatsapp\.net|lid)$/.test(jid)) {
        const alt = message.key.remoteJidAlt
        link.hash = 'login=' + await issue(alt?.endsWith('@s.whatsapp.net') ? alt : jid)
      }
      if (!active()) return
      const url = link.href
      const caption = '*'+appName+'*\n'+(link.hash?'Profil tersinkron. Tautan pribadi berlaku 24 jam, jangan dibagikan.':
        scope==='app'?'Anime, drama pendek, film, dan serial.':'Buka Profil → Mution ID → Tautkan WhatsApp.')
      try {
        await send({text:caption, nativeFlow:[
          {text:'Buka '+appName,url,useWebview:true}
        ]})
      } catch {
        if (active()) await send({text:caption+'\n'+url})
      }
    },
    async open(socket, message, active, blindBox = false, tycoon = false, rpg = false, mart = false) {
      const chat = message.key.remoteJid
      const reply = text => active() && socket.sendMessage(chat, { text }, { quoted: message })
      const base = URL.canParse(getPublicUrl()) ? new URL(getPublicUrl()) : null
      if (base?.protocol !== 'https:') return reply('Alamat web SeaBot belum diatur oleh admin SeaBot.')
      if (tycoon || rpg || mart) {
        const name = mart ? 'Mution Mart' : rpg ? 'Mution Chronicles' : 'AI Tycoon'
        const command = mart ? '.mart' : rpg ? '.rpg' : '.aity'
        const group = chat.endsWith('@g.us')
        const primary = group ? message.key.participant : chat
        const alternate = group ? message.key.participantAlt : message.key.remoteJidAlt
        const recipient = alternate?.endsWith('@s.whatsapp.net') ? alternate : primary
        if (!recipient || !/@(lid|s\.whatsapp\.net)$/.test(recipient)) return reply('Kirim '+command+' lewat chat pribadi.')
        const link = new URL(mart ? '/mart' : rpg ? '/rpg' : '/aitycoon', base)
        link.hash = await (mart ? issueMart : rpg ? issueRpg : issueTycoon)(recipient)
        if (!active()) return
        const text = '*'+name+'* · Tautan pribadi berlaku 24 jam.'
        try {
          await socket.sendMessage(recipient, { text, nativeFlow: [
            {text:'Main '+name,url:link.href,useWebview:true}
          ] })
        } catch {
          try {
            await socket.sendMessage(recipient, {text:text+'\n'+link.href})
          } catch {
            return reply('Tautan gagal dikirim. Coba '+command+' di chat pribadi.')
          }
        }
        if (group) await reply('Tombol '+name+' sudah dikirim ke chat pribadi.')
        return
      }
      const url = new URL(blindBox ? '/blindbox?v=toko8-4' : '/shop', base)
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
