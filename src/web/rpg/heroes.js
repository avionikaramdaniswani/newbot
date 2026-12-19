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
  ['Mina','R','Healer','Air','Tabib Pelabuhan','Ramuan terakhir Mina selalu disimpan untuk kapal yang terlambat berlabuh.'],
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
  ['Veyr','EX','Assassin','Void','Pemangsa Dunia','Di antara dua detak waktu, Veyr melangkah melalui retakan ruang untuk menelan dunia yang sekarat.']
]
// Keep the original atlas coordinates when swapping party and gallery slots.
export const heroes=entries.map(([name,tier,role,element,title,lore],i)=>({
  name,tier,role,element,title,lore,
  pack:tier==='UR'?'chibi/'+name.toLowerCase():['Bram','Veya','Zuri','Ivo'].includes(name)?name.toLowerCase():null,
  originalSlot:i,
  sheet:i<5?'heroes':'atlas'+Math.floor((i-5)/8),
  tile:i<5?i:(i-5)%8
}))

for(const [slot,name] of [[1,'Zuri'],[2,'Ivo']]){
  const index=heroes.findIndex(hero=>hero.name===name)
  const previous=heroes[slot]
  heroes[slot]=heroes[index]
  heroes[index]=previous
}
