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


### MUTION

Open /app from a browser or send .app or .mution in WhatsApp. Private launch links sign in once across all services. Group links contain no login token.

### MutionK

Open /drakor or send .drakor. DrakorID and Filmbox use the existing INDOCAST_API_KEY. The Korean catalog includes Filmbox picks alongside DrakorID trends. When DrakorID has no episodes, the detail page links to a title search in Mutionema.

### Mutionema

Use `.cinema` in a group or private chat, or open `/cinema`. Set `INDOCAST_API_KEY` on the server for Filmbox.
Mution ID is shared across all four apps. Home is cached for one hour. Trending and search results are cached for six hours and details for a day in MongoDB. Previously loaded data may be served for seven days on provider failure. Video links stay in memory for 90 seconds. Playback requires an accessible HTTPS source, with CORS support for HLS and subtitle requests.

### MuDrama

Set `APISHORT_API_KEY` in the server environment and restart to use Melolo for
`.drama`. Never include this value in a browser bundle or a public URL.
With explicit provider approval, set optional `APISHORT_API_KEY_2` and
`APISHORT_API_KEY_3` for a maximum of three distinct keys. Only HTTP 429
triggers fallback. Each process skips limited keys until Retry-After or,
if unspecified, midnight UTC (07:00 WIB). Restarting clears that state.
MuDrama only serves Melolo. Legacy DramaBox entries are removed on server startup and browser load. Numeric
bookmarks are retired. Melolo titles use the `ml-` prefix. Topic filters use
Indonesian keyword searches.

Run one web process or enable sticky sessions. Temporary media tickets and a
64 MiB playback cache are local to each process. The server prepares up to two
unlocked tracks concurrently using FFmpeg, with a 32 MiB limit per track.

### Mution ID accounts

All four apps share a secure, HTTP-only session on the same HTTPS host. Private
WhatsApp links use their remaining 24-hour lifetime. Verification by WhatsApp
code creates a seven-day session isolated from the shop. The group links are
public and carry no account credentials. No new environment variable is needed.

Watch time and leaderboard totals use `watch_accounts`. The initial import
credits stored viewing time once per source. Claiming guest time uses a MongoDB
transaction and requires a replica set or sharded cluster (including Atlas).
Only server-recorded time counts. Guest library import requires confirmation
and keeps the two catalogs separate. Profile edits apply to both apps. Public
profile links and visibility settings remain specific to each app.
