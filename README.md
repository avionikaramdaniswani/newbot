# Bot WhatsApp di Heroku

Fase 1 menjalankan satu proses web untuk satu nomor WhatsApp. Gunakan satu web dyno yang tetap aktif. Koneksi kedua dengan sesi yang sama bisa saling memutus.

## Konfigurasi

Di Heroku, pilih buildpack Node.js dan isi Config Vars berikut sebelum deploy.

- `MONGODB_URI` — URI cluster MongoDB yang dapat dijangkau dyno. Berikan akun aplikasi izin baca/tulis hanya pada database bot. Koleksi `wa_session_android_test` menyimpan kunci perangkat Android tertaut yang dipakai saat startup.
- `MONGODB_DB` — nama database, default `bot_wa`.
- `OWNER_NUMBER` — nomor WhatsApp owner bot dalam format internasional, misalnya `628123456789`. Diperlukan untuk `.grouplist`, `.creategroup`, `.join`, dan `.leave`. Tiga perintah pertama dijalankan di chat pribadi bot, sedangkan `.leave` dijalankan di grup tujuan.
- `ADMIN_TOKEN` — rahasia acak minimal 32 karakter untuk halaman koneksi. Buat dengan perintah di bawah.
- `PAIRING_PHONE` — opsional, nomor internasional berupa angka termasuk kode negara. Kosongkan untuk login dengan QR.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Deploy repo ke aplikasi Heroku, aktifkan satu proses `web`, lalu buka alamat HTTPS aplikasi. Login dengan nama `admin` dan password dari `ADMIN_TOKEN`. Dari menu Perangkat tertaut di WhatsApp, pindai QR atau pilih tautkan dengan nomor telepon lalu masukkan kode. Halaman memuat ulang otomatis.

Untuk mencoba lokal, gunakan Node.js 24, simpan konfigurasi yang sama dalam `.env`, jalankan `npm install` lalu `node --env-file=.env src/index.js`. Buka http://127.0.0.1:3000. Setelah terhubung, kirim pesan dari nomor lain dan lihat log proses. Restart proses untuk memeriksa bahwa sesi terbaca kembali.

