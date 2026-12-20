# Mution Chronicles: 14 hero baru · Chibi HD

Paket ini hanya berisi Rin, Garet, Faye, Kaizen, Elowen, Darius, Pip, Mina, Renzo, Kira, Oryn, Selene, Atlas, dan Elysia. Sembilan hero yang sudah punya paket animasi tidak disertakan.

- `Battle/<Hero>/<animasi>/`: atlas PNG transparan dan JSON Phaser 3. Tiap hero punya idle, run, attack_1, attack_2, attack_3, ultimate, hit, death, dan victory: 208 frame per hero, 2.912 total.
- `Detail/<Hero>/hero-768.png`: pose utuh transparan untuk halaman Detail.
- `Detail/<Hero>/portrait-1024.png`: kartu statis, diambil dari desain hero yang sama.
- `Source/<Hero>.png`: PNG chibi asli tanpa perubahan, termasuk slime pendamping Pip.
- `animations.json`: path, FPS, pengulangan, jumlah frame, dan penanda aksi (indeks mulai dari nol). Slot serang healer berupa animasi support; hubungkan dengan skill sesuai kebutuhan game. Project game tidak diubah.

## Loader Phaser 3

Battle memakai frame logis **512 × 512**, origin **(234/512, 438/512)**, dengan halaman atlas maksimum 2048 px. JSON menyimpan posisi tiap gambar yang dipangkas (trimmed). Gunakan **multiatlas**, jangan irisan grid. Pakai dokumen Style Lock untuk gaya gambar dan gerak; grid empat kolom di sana hanya berlaku untuk sheet lama.

```js
// preload(), setelah manifest dibaca atau diimpor
const def = manifest.heroes.Pip.battle.idle;
const root = 'assets/hero-baru/';
const pageDir = root + def.asset.slice(0, def.asset.lastIndexOf('/') + 1);
this.load.multiatlas('pip-idle-atlas', root + def.asset, pageDir);

// create()
this.anims.create({
  key: 'pip.idle',
  frames: this.anims.generateFrameNames('pip-idle-atlas', {
    prefix: def.framePrefix, start: 0, end: def.count - 1, zeroPad: def.zeroPad,
  }),
  frameRate: def.fps,
  repeat: def.repeat,
});
this.add.sprite(120, 300, 'pip-idle-atlas', 'idle_00')
  .setOrigin(234 / 512, 438 / 512)
  .setScale(0.5).play('pip.idle'); // contoh bila skala aset 256 dulu adalah 1
```

Mulai tes dengan satu hero di ukuran battle. Pertahankan filter linear untuk chibi dan sesuaikan skala relative ke ukuran tampil, bukan ukuran trim atlas. Jangan preload 14 hero sekaligus pada perangkat mobile; muat tim aktif saja dan pisahkan gambar Detail. Jika aset tajam tapi game terlihat blur pada WebView, cek resolusi buffer canvas relatif ke ukuran CSS dan DPR perangkat sebelum memperbesar tekstur.
