# Mution Chronicles · UR Chibi HD

Versi HD lima hero: Lumi, Neris, Sylva, Raigor, Amara. Gaya, jumlah frame, timing, dan arah animasi dari paket chibi sebelumnya dipertahankan. Gambar dirender ulang dari PNG sumber di resolusi lebih tinggi, bukan dengan memperbesar frame 256.

## Struktur

- `Battle/<Hero>/<animasi>/`: PNG halaman atlas dan JSON untuk Phaser 3. Sembilan animasi per hero: idle, run, attack_1–3, ultimate, hit, death, victory.
- `Detail/<Hero>/hero-768.png`: pose utuh, 768 × 768 transparan, untuk layar Detail Hero. Statis.
- `Detail/<Hero>/portrait-1024.png`: kartu, 1024 × 1024, dibingkai dari desain asli hero. Statis.
- `animations.json`: daftar aset, jumlah frame, FPS, repeat, dan penanda aksi nol-based. Penanda aksi bukan logika damage.
- `Mution-Chronicles-CHIBI-STYLE-LOCK.md`: acuan desain yang tetap berlaku. Bagian grid 256 empat kolom di dokumen tersebut adalah format paket lama, bukan loader paket HD.

## Battle di Phaser 3

Setiap frame punya kanvas logis 512 × 512. Atlas memangkas area transparan, lalu metadata mengembalikan posisi sprite pada kanvas logisnya. Setiap PNG atlas paling besar 2048 px per sisi. Origin tetap `(234/512, 438/512)`. **Jika sebelumnya memakai setScale, gunakan separuh skala lama** supaya hero tidak tiba-tiba jadi dua kali besar. Jangan pakai `load.spritesheet` atau memberi ukuran fixed frame 512 pada PNG halaman atlas.

```js
// preload: contoh satu animasi
const base = 'assets/ur-hd/Battle/Lumi/idle/';
this.load.multiatlas('lumi-idle-hd', base + 'idle.json', base);

// create: setelah atlas selesai dimuat
const anim = this.anims.create({
  key: 'lumi.idle.hd',
  frames: this.anims.generateFrameNames('lumi-idle-hd', {
    prefix: 'idle_', start: 0, end: 23, zeroPad: 2,
  }),
  frameRate: 15,
  repeat: -1,
});
const hero = this.add.sprite(120, 300, 'lumi-idle-hd', 'idle_00')
  .setOrigin(234 / 512, 438 / 512)
  .setScale(0.5); // contoh jika skala aset 256 sebelumnya adalah 1
hero.play(anim.key);
```

Untuk rilis: preload atlas tim aktif, bukan kelima hero sekaligus. Jangan minta PNG `Detail` saat masuk Battle; preload detil saat membuka halaman Hero. Ketika menghapus texture dari cache, pastikan tidak lagi dipakai sprite atau animasi. Gunakan `pixelArt: false` dan filter linear untuk chibi. Jika PNG bersih tapi canvas masih blur di HP, bandingkan ukuran buffer canvas dengan ukuran CSS × devicePixelRatio dan coba pada perangkat sasaran sebelum menaikkan resolusi lagi. Tidak ada perubahan file project atau pengujian di runtime game pengguna.

Rujukan API: https://docs.phaser.io/api-documentation/3.90.0/class/loader-loaderplugin#multiatlas
