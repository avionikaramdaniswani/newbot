# Mution Chronicles / Hero UR Chibi

## Isi

Lumi (Fighter Cahaya), Neris (Tank Air), Sylva (Archer Angin), Raigor (Mage Petir), Amara (Healer Cahaya). Tiap folder berisi sembilan animasi, portrait, dan sprite sumber transparan. Pada Amara, `attack_1` = heal, `attack_2` = blessing, `attack_3` = ward. Penyembuhan, proyektil nyata, hitbox, dan stat tetap dibaca dari logika game; efek di sheet hanya visual.

## Sprite sheet
`Lumi/sprite-source.png` adalah salinan persis acuan transparan Lumi yang disebut di Style Lock.

- Sel **256 × 256**, **4 kolom**, baca kiri ke kanan lalu turun. Jangan gunakan loader 160 px dari paket lama.
- Origin normal **(117, 219)** dalam satu sel. Run, hop, dan knockback sengaja bisa bergerak relatif terhadap garis pijak itu.
- Lihat `animations.json` untuk jumlah frame, fps, repeat, dan indeks waktu aksi. Indeks frame mulai dari 0. Nilai `actionFrame` adalah penanda usulan visual, bukan aturan damage.
- Idle 24 frame / 15 fps, run 20 / 24, attack 1 20 / 24, attack 2–3 24 / 24, ultimate 32 / 24, hit 16 / 24, death 24 / 20, victory 24 / 20. Hanya idle, run, victory yang loop.
- Portrait 640 × 640. Sprite sumber hanya untuk referensi atau revisi, bukan atlas.

Contoh loader untuk satu animasi:
```js
const path = 'assets/Lumi/idle.png';
this.load.spritesheet('lumi-idle', path, { frameWidth: 256, frameHeight: 256 });
// Di create(), setelah sheet selesai dimuat:
this.anims.create({
  key: 'lumi.idle',
  frames: this.anims.generateFrameNumbers('lumi-idle', { start: 0, end: 23 }),
  frameRate: 15,
  repeat: -1,
});
const lumi = this.add.sprite(120, 300, 'lumi-idle').setOrigin(117/256, 219/256);
lumi.play('lumi.idle');
```
Pakai sampling linear untuk chibi non-pixel (`pixelArt: false` pada konfigurasi yang relevan). Sesuaikan posisi dan skala dengan kamera game. Paket belum dipasang di project.
