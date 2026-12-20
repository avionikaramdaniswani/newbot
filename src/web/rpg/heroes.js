// The first five positions match the saved party. The rest are gallery entries.
export const tiers={N:'#c5c8ce',R:'#74bcff',SR:'#ca98ff',SSR:'#ffd464',UR:'#ff726b',EX:'#a6fff4'}
const entries=[
  ['Bram','R','Tank','Tanah','Benteng Besi','Bram masih membawa perisai penyok yang menyelamatkan satu peleton di Jembatan Utara.'],
  ['Kael','SR','Fighter','Api','Pedang Merah','Syal merah peninggalan gurunya menghangat setiap kali Kael menghunus pedang.'],
  ['Lyra','SR','Archer','Angin','Pemburu Rimba','Lyra membaca gerak dedaunan untuk membidik mangsa di balik kabut.'],
  ['Veya','SSR','Mage','Kegelapan','Penjaga Gerhana','Di ujung tongkat sabitnya, Veya menyimpan cahaya bulan terakhir dari kota yang hilang.'],
  ['Eira','SSR','Healer','Cahaya','Doa Fajar','Eira berjalan dari tenda ke tenda, menyalakan kembali lentera para tabib yang kelelahan.'],

  ['Finn','N','Tank','Bumi','Penjaga Desa','Finn selalu mengambil giliran jaga malam agar adiknya bisa tidur tenang.'],
  ['Mara','N','Tank','Bumi','Pemikul Perisai','Mara mengangkat pintu lumbung sebagai perisai saat kawanan serigala datang.'],
  ['Tor','N','Fighter','Api','Penebang Pinus','Tor mengenali pohon yang dihuni roh dari gema kapaknya.'],
  ['Sena','N','Fighter','Angin','Murid Perguruan','Pedang kayu Sena sudah patah tiga kali. Besok ia akan kembali berlatih.'],
  ['Oren','N','Archer','Angin','Pemburu Bukit','Setiap pulang berburu, Oren menyisakan satu anak panah untuk perjalanan berikutnya.'],
  ['Nell','N','Mage','Cahaya','Penyalin Mantra','Nell menemukan mantra pertamanya di catatan kaki buku resep.'],
  ['Alma','N','Healer','Air','Peramu Obat','Alma menukar obat demam dengan bibit tanaman dari negeri jauh.'],
  ['Pax','N','Assassin','Kegelapan','Jari Senyap','Pax pernah mencuri kunci penjara untuk membebaskan ayahnya.'],

  ['Garran','R','Tank','Es','Penjaga Celah','Garran satu-satunya prajurit yang masih mengingat jalan menembus Celah Putih.'],
  ['Zuri','R','Fighter','Api','Panglima Bara','Zuri melelehkan rantai tawanan untuk menempa bilahnya.'],
  ['Ivo','R','Archer','Es','Pemanah Salju','Ivo menandai jalur pulang rombongannya dengan bulu anak panah biru.'],
  ['Elio','R','Mage','Petir','Pembaca Badai','Elio memetakan petir dari menara lonceng tua di pesisir.'],
  ['Mina','R','Healer','Cahaya','Lonceng Fajar','Alunan lonceng Mina menuntun pengelana pulang saat berkabut.'],
  ['Corvin','R','Assassin','Kegelapan','Pisau Gagak','Corvin mengirim pesan lewat gagak yang hanya mengenal suara siulan.'],
  ['Sahar','R','Healer','Angin','Selubung Gurun','Sahar menuntun kafilah yang terluka ke mata air di balik bukit pasir.'],

  ['Rurik','SR','Tank','Bumi','Tanduk Perunggu','Tanduk zirah Rurik berdentang seperti lonceng ketika bahaya mendekat.'],
  ['Ren','SR','Fighter','Api','Ronin Senja','Ren mengembara mencari pandai besi yang mengukir namanya di pedang musuh.'],
  ['Yuna','SR','Archer','Es','Busur Embun','Yuna memetik senar busurnya untuk mendengar retakan di bawah es.'],
  ['Silas','SR','Mage','Kegelapan','Arsiparis Ungu','Setiap malam Silas menulis ulang satu halaman yang hilang dari sejarah kerajaan.'],
  ['Kiro','SR','Assassin','Angin','Bayu Kembar','Dua pisau Kiro bersiul dengan nada berbeda saat membelah udara.'],

  ['Aurelia','SSR','Tank','Cahaya','Perisai Surya','Aurelia menyimpan cahaya matahari terakhir dari kota yang kini terkubur.'],
  ['Dagan','SSR','Fighter','Api','Tinju Kaldera','Dagan bersumpah menahan aliran lava sebelum mencapai desa di kaki gunung.'],
  ['Isolde','SSR','Mage','Es','Ratu Musim Dingin','Isolde membekukan istananya demi menghentikan waktu di kamar sang pangeran.'],
  ['Vesper','SSR','Assassin','Kegelapan','Topeng Bulan Darah','Vesper mengenakan topeng milik orang terakhir yang pernah melihat wajahnya.'],

  ['Lumi','UR','Fighter','Cahaya','Pedang Surya','Saat fajar, Lumi mengangkat pedangnya untuk menangkap sinar pertama. Bilahnya tetap menyala hingga malam.'],
  ['Sylva','UR','Archer','Angin','Sayap Angin','Sayap di kedua ujung busur Sylva mengepak sesaat sebelum anak panahnya melesat.'],
  ['Raigor','UR','Mage','Petir','Penguasa Guntur','Raigor membelah kilat ungu menjadi cabang-cabang kecil yang menyambar barisan lawan.'],
  ['Amara','UR','Healer','Cahaya','Teratai Fajar','Kitab yang melayang di sisi Amara membuka halamannya sendiri saat seorang kawan terluka. Dari tiap halaman tumbuh teratai cahaya.'],
  ['Neris','UR','Tank','Air','Penjaga Pasang','Neris menyimpan gemuruh laut di balik perisai kerangnya. Sekali hentak, gelombang besar menyapu medan perang.'],

  ['Seraphina','EX','Mage','Divine','Dewi Keabadian','Seraphina menyimpan setiap kemungkinan masa depan dalam lingkaran bintang di belakang kepalanya.'],
  ['Veyr','EX','Assassin','Void','Pemangsa Dunia','Di antara dua detak waktu, Veyr melangkah melalui retakan ruang untuk menelan dunia yang sekarat.'],
  ['Rin','SR','Assassin','Kegelapan','Belati Senja','Rin menyembunyikan dua belati di balik syal ungunya.'],
  ['Garet','SR','Tank','Api','Palu Bara','Garet menempa palunya di jantung gunung api.'],
  ['Faye','SR','Healer','Angin','Peri Musim Semi','Bunga di tongkat Faye mekar ketika mendengar suara kawannya.'],
  ['Kaizen','SSR','Fighter','Petir','Kilat Putih','Kaizen menghunus katana secepat kilat di puncak badai.'],
  ['Elowen','SSR','Mage','Es','Mahkota Embun','Kristal di atas telapak Elowen membekukan udara sekelilingnya.'],
  ['Darius','SSR','Archer','Tanah','Pemburu Bukit','Darius merakit busur silang dari peninggalan para penambang.'],
  ['Pip','R','Mage','Air','Sahabat Ombak','Seekor slime air selalu bersembunyi di balik topi Pip.'],
  ['Renzo','SR','Fighter','Angin','Angin Kembar','Renzo belajar menari di antara bambu dengan dua pedang.'],
  ['Kira','SR','Archer','Api','Panah Pijar','Kira menyalakan api unggun dari ujung panahnya.'],
  ['Oryn','SR','Tank','Es','Penjaga Salju','Oryn berjaga di celah gletser dengan perisai es.'],
  ['Selene','SSR','Assassin','Kegelapan','Sabit Bulan','Selene menjaga perbatasan Haven ketika bulan terbit.'],
  ['Atlas','SSR','Tank','Tanah','Tinju Rune','Rune kuno pada sarung tangan Atlas berpendar saat tanah bergetar.'],
  ['Elysia','UR','Mage','Cahaya','Astral Reverie','Elysia memanggil rasi bintang dengan satu ayunan tongkatnya.'],
  ['Niko','R','Assassin','Angin','Windrunner','Syal hijaunya tertinggal sesaat setelah kunai melesat.'],
  ['Tessa','R','Fighter','Tanah','Palu Bukit','Tessa membelah batu dengan kapak kecil warisan ayahnya.'],
  ['Lio','R','Archer','Petir','Volt Sling','Lio menangkap petir di antara kedua ujung ketapelnya.'],
  ['Akari','SR','Assassin','Api','Tarian Rubah','Akari menyembunyikan api rubah di lipatan kipas.'],
  ['Baldur','SR','Tank','Kegelapan','Benteng Kelam','Perisai tengkoraknya menjaga gerbang kota yang telah lama hilang.'],
  ['Noelle','SR','Healer','Es','Salju Pertama','Noelle merawat para pendaki yang tersesat di badai salju.'],
  ['Zephyr','SR','Mage','Angin','Pustakawan Angin','Setiap halaman kitabnya menyimpan satu arah angin.'],
  ['Ragnar','SSR','Fighter','Es','Kapak Utara','Ragnar menempa kapaknya di jantung gletser.'],
  ['Marina','SSR','Archer','Air','Kapten Pasang','Marina mengisi pistolnya dengan air laut saat bulan naik.'],
  ['Yoru','SSR','Assassin','Petir','Topeng Guntur','Di balik topeng oni, Yoru menghitung detik sebelum guntur.'],
  ['Celia','SSR','Healer','Tanah','Harpa Bumi','Petikan harpanya membangunkan akar di bawah tanah.'],
  ['Ignis','SSR','Mage','Api','Jantung Bara','Ignis membawa bara terakhir dari gunung yang telah padam.'],
  ['Valen','UR','Fighter','Kegelapan','Fallen King','Valen melebur mahkotanya menjadi pedang untuk merebut kembali takhta.'],
  ['Tsukiyo','UR','Assassin','Es','Frozen Moonlight','Dua katana Tsukiyo memantulkan bulan di danau beku.'],
  ['Aureon','UR','Archer','Cahaya','Crown of Heaven','Aureon membidik dengan busur yang talinya terbuat dari cahaya fajar.']
]
// Keep the original atlas coordinates when swapping party and gallery slots.
export const heroes=entries.map(([name,tier,role,element,title,lore],i)=>({
  name,tier,role,element,title,lore,
  pack:tier==='UR'||['Bram','Veya','Zuri','Ivo','Rin','Garet','Faye','Kaizen','Elowen','Darius','Pip','Mina','Renzo','Kira','Oryn','Selene','Atlas','Elysia',
    'Niko','Tessa','Lio','Akari','Baldur','Noelle','Zephyr','Ragnar','Marina','Yoru','Celia','Ignis'].includes(name)?name:null,
  originalSlot:i,
  sheet:i<5?'heroes':'atlas'+Math.floor((i-5)/8),
  tile:i<5?i:(i-5)%8
}))

for(const [slot,name] of [[1,'Zuri'],[2,'Ivo'],[4,'Amara']]){
  const index=heroes.findIndex(hero=>hero.name===name)
  const previous=heroes[slot]
  heroes[slot]=heroes[index]
  heroes[index]=previous
}

export function galleryIds(owned,{index=false,tier='',role='',descending=false}={}){
  const rank=['R','SR','SSR','UR']
  return heroes.map((_,i)=>i).filter(i=>{
    const h=heroes[i]
    return h.pack&&(index?(!tier||tier===h.tier)&&(!role||role===h.role):!!owned[h.name])
  }).sort((a,b)=>{
    const x=heroes[a],y=heroes[b]
    const delta=rank.indexOf(x.tier)-rank.indexOf(y.tier)
    return (index&&!descending?delta:-delta)||(!index&&owned[y.name].level-owned[x.name].level)||x.name.localeCompare(y.name)
  })
}

// Single-pose UR artwork uses game-driven motion instead of the legacy atlases.
export const paintedHeroes=new Set(['Lumi','Amara','Raigor','Neris','Sylva'])
