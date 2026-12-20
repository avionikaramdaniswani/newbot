# Mution Chronicles · Roster Chibi HD

Paket ini berisi **15 hero baru**, tanpa 23 hero dari paket terdahulu. Format mengikuti paket Chibi HD: 9 animasi per hero, 135 klip, 3.120 frame, Detail 768 px, dan portrait 1024 px.

- `Battle/<Hero>/<animasi>/`: JSON multiatlas dan halaman PNG transparan. Frame logis 512 × 512, halaman maksimal 2048 px. Origin (234/512, 438/512).
- `Detail/<Hero>/hero-768.png` dan `portrait-1024.png`: gambar statis untuk layar Detail atau kartu.
- `Source/<Hero>.png`: desain transparan sumber. Gunakan ini bila perlu revisi visual.
- `animations.json`: nama, tier, role, elemen, senjata, metadata banner UR, path atlas, FPS, repeat dan frame aksi. Efek visual tidak mengatur damage/heal atau kelayakan banner. Nama banner Tsukiyo: Frozen Moonlight, Aureon: Crown of Heaven; Valen masuk Standard.

Gunakan Phaser 3 `load.multiatlas`, bukan grid spritesheet. Taruh PNG atlas di direktori yang sama dengan JSON. Untuk setiap clip, buat urutan dari `framePrefix` dan `zeroPad` sampai `count - 1`. Set origin dan skala sesuai kanvas logis 512 seperti paket sebelumnya. Muat atlas tim aktif saat Battle dan asset Detail terpisah saat halaman Hero dibuka. GIF/MP4 preview bukan pengganti PNG atlas. Belum dipasang atau diuji dalam game pengguna.
