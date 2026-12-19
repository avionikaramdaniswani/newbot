# Mution Chronicles · Chibi 2D Style Lock

**Status: disetujui.** Acuan utama: Lumi chibi non-pixel, disetujui 19 Desember 2026. Acuan ini menggantikan arah pixel art untuk batch UR yang dirework; tidak mengubah paket lama yang sudah dikirim.

## Referensi wajib

- `Lumi-Desain-Transparan.png`: acuan bentuk, garis, proporsi, ekspresi dan warna. Ini yang perlu dilampirkan saat mendesain hero baru.
- `Lumi-Tes-Gerak.mp4`: acuan napas, kedipan, gerakan susulan kain, dan cara mendarat. Pakai sebagai contoh karakter bergerak, bukan sebagai file sprite.

## Desain yang dikunci

| Aspek | Aturan |
| --- | --- |
| Bentuk | Chibi 2D non-pixel, kira-kira 2–2,5 kepala. Kepala bulat, pipi berisi, tubuh pendek, sarung tangan dan sepatu bulat. |
| Wajah | Mata besar terbaca, ekspresi khas pertokoh, bukan satu wajah yang dipakai untuk semua hero. |
| Garis | Garis halus, bersih dan anti-aliased, warna gelap hangat, tanpa piksel kotak atau gerigi. |
| Warna | Blok warna matte dengan bayangan cel-shading. Pilih satu aksen utama, hindari tekstur logam ramai dan kilau menyeluruh. Lumi: madu, biru kabut, gading. |
| Sudut | Tiga perempat menghadap kanan, satu garis pijak, karakter utuh. Wajah, senjata, dan peran tetap terbaca saat diperkecil. |
| UR | Keunikan lewat satu benda ikonik, siluet yang berbeda, dan efek ultimate yang sesuai elemen. Jangan menambah aksesori sampai menutupi ekspresi. |
| Kontinuitas | Desain dan warna wajah, rambut, perlengkapan, dan pakaian tetap sama di seluruh frame. Portrait masih karakter yang sama. |

**Hindari:** pixel art yang diperbesar pakai nearest-neighbor, armor emas generik, wajah berganti di tiap frame, efek yang menutupi muka atau sejauh keluar sel, dan pose yang cuma digeser, diputar, atau dibesarkan utuh.

## Gerak yang dikunci

- Pakai satu desain konsisten; gerakkan torso, kepala, tangan/prop, kaki, dan aksesori dengan kontrol terpisah. Frame antara pose harus benar-benar berubah, bukan duplikasi untuk menaikkan fps.
- Idle: pijakan stabil, napas ringan, kedipan singkat, rambut/kain merespons sedikit terlambat.
- Run: kedua kaki bergantian, ada kontak–angkat–lewat; bahu dan aksesori tidak bergerak seirama sepenuhnya.
- Serangan: siap → ancang-ancang → aksi cepat atau rilis → gerak susulan → kembali siap. Healer memakai recovery, buff, atau ward di slot action.
- Hit/death/victory: tunjukkan perubahan tumpuan dan reaksi, bukan sekadar kedip atau efek tambahan.
- Gelar review pada ukuran tampilan game dan kecepatan asli. Tolak bila kaki meluncur saat idle, muka bergetar, alat terlepas tanpa sengaja, frame pertama/terakhir loop melompat, atau siluet terpotong.

## Format game

PNG RGBA transparan. Susun sel sama besar, 4 kolom, kiri ke kanan lalu baris berikutnya. Baseline/pivot sama di semua animasi satu hero. Frame rate, jumlah frame, dan penanda aksi disimpan di manifest paket; jangan mengasumsikan layout 4 frame dari paket pixel lama. Buat preview sebelum mengganti aset yang sudah dipakai game.
