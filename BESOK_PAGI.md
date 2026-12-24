# Besok Pagi: Panduan Lanjut BagiStruk

Ringkasnya: Phase 1 sampai 4 selesai dalam 8 PR, semuanya di-merge dengan `gh pr merge --merge --delete-branch` setelah CI hijau. `npm run lint`, `npm run typecheck`, `npm test`, dan `npm run build` lulus dengan `.env` kosong. Alur lengkap sudah diuji end-to-end di browser terhadap Postgres sungguhan (PGlite), tetapi **belum pernah menyentuh Neon, R2, dan Sumopod asli** karena kredensialnya belum ada. Bagian 5 adalah daftar yang perlu dicek pertama kali.

## 1. Variabel `.env` yang perlu diisi

Salin dulu: `Copy-Item .env.example .env` (PowerShell) atau `cp .env.example .env`.

| Variabel | Wajib | Ambil dari | Catatan |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | Ya | Neon > Connect > connection string **pooled** | Dipakai aplikasi lewat HTTP driver. |
| `DATABASE_URL_UNPOOLED` | Tidak | Neon > Connect, matikan "Connection pooling" | Hanya untuk `db:migrate` / `db:push` / `db:studio`. Kosong = memakai `DATABASE_URL`. |
| `R2_ACCOUNT_ID` | Ya | Cloudflare dashboard > R2 > Account ID | |
| `R2_ACCESS_KEY_ID` | Ya | R2 > Manage API tokens > Create token | Izin **Object Read & Write**, batasi ke bucket di bawah. |
| `R2_SECRET_ACCESS_KEY` | Ya | Token yang sama | Hanya tampil sekali saat token dibuat. |
| `R2_BUCKET_NAME` | Ya | Nama bucket | Default di contoh: `bagistruk-receipts`. |
| `SUMOPOD_API_KEY` | Ya | Dashboard Sumopod | |
| `SUMOPOD_BASE_URL` | Tidak | | Default `https://ai.sumopod.com/v1`. |
| `SUMOPOD_VISION_MODEL` | Tidak | Daftar model Sumopod | Default `gemini-2.5-flash`. Pastikan nama model ini ada di akunmu. |
| `PUBLIC_APP_URL` | Tidak | | Biarkan kosong untuk lokal. Isi URL produksi (`https://...`) hanya kalau domain di belakang proxy. |

Variabel yang kosong tidak membuat build gagal. Fitur terkait menampilkan pesan, misalnya "Database Neon belum dikonfigurasi di server. Isi DATABASE_URL di file .env lalu jalankan ulang server."

## 2. Perintah (copy-paste)

Butuh **Node.js 22+**, karena `drizzle-kit migrate` memakai WebSocket bawaan Node 22.

```powershell
npm install
npm run db:migrate
npm run dev
```

- `npm run db:migrate` menerapkan `drizzle/0000_init.sql` dan mencatatnya di tabel `__drizzle_migrations`. Ini pilihan yang disarankan.
- Alternatif cepat tanpa riwayat migrasi: `npm run db:push`. Pilih salah satu untuk satu database, jangan dicampur.
- Cek isi tabel: `npm run db:studio`.
- Jalankan Worker lokal di `workerd` (lebih mirip produksi): buat `.dev.vars` berisi variabel yang sama, lalu `npm run preview`.

## 3. Setup Cloudflare R2 (sekali saja)

1. Buat bucket `bagistruk-receipts`. Biarkan **privat**: jangan aktifkan public access atau r2.dev. Gambar dilihat lewat presigned URL yang berlaku 6 jam.
2. **CORS** (bucket > Settings > CORS policy). Tanpa ini, upload dari browser gagal dengan pesan "Gagal mengunggah gambar":

   ```json
   [
     {
       "AllowedOrigins": ["http://localhost:3000", "https://DOMAIN-PRODUKSIMU"],
       "AllowedMethods": ["PUT", "GET"],
       "AllowedHeaders": ["content-type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

3. **Object lifecycle rule**: hapus objek **30 hari** setelah dibuat (wajib menurut PRD). Tagihan juga kedaluwarsa setelah 30 hari, jadi link yang masih aktif tidak pernah menunjuk gambar yang sudah terhapus. Teks di layar upload ("dihapus otomatis setelah 30 hari") baru benar setelah aturan ini dipasang.

## 4. Deploy ke Cloudflare (opsional)

OpenNext membundel semua file `.env*` ke dalam Worker saat build. Jadi isi secret lewat Wrangler, dan sebaiknya deploy dari salinan repo tanpa `.env` (atau terima bahwa isinya ikut ke bundle Worker di akunmu).

```powershell
npx wrangler login
npx wrangler secret put DATABASE_URL
npx wrangler secret put R2_ACCOUNT_ID
npx wrangler secret put R2_ACCESS_KEY_ID
npx wrangler secret put R2_SECRET_ACCESS_KEY
npx wrangler secret put SUMOPOD_API_KEY
npm run deploy
```

Lalu isi `R2_BUCKET_NAME` sebagai variabel biasa di dashboard Worker, dan tambahkan domain Worker ke `AllowedOrigins` CORS R2. Nilai di Worker selalu menang atas nilai `.env` yang terbundel.

Rate limit ikut terpasang otomatis saat deploy dari bagian `ratelimits` di `wrangler.jsonc`, tanpa langkah di dashboard. Kalau akun Cloudflare-mu sudah memakai `namespace_id` `1001` atau `1002` untuk Worker lain, ganti angkanya. Worker yang memakai `namespace_id` yang sama berbagi hitungan.

## 5. Checklist tes manual

Cek dulu tiga integrasi yang belum pernah tersentuh:

- [ ] **R2 upload**: pilih foto struk di `/`. Kalau gagal, buka DevTools > Network dan lihat request `PUT` ke `*.r2.cloudflarestorage.com`. Error CORS berarti langkah 3.2. Status 403 `SignatureDoesNotMatch` berarti presigned URL perlu disesuaikan (URL menandatangani `content-type` dan `content-length`); kabari saya beserta isi respons XML-nya.
- [ ] **Sumopod**: struk terbaca jadi daftar menu. "Kunci API Sumopod ditolak" berarti `SUMOPOD_API_KEY` salah. "Kuota pemindai struk sedang penuh" berarti kena batas 429. "Layanan pemindai struk sedang bermasalah (status 400/404)" biasanya berarti nama model salah, jadi cek `SUMOPOD_VISION_MODEL`. Isi respons Sumopod tercatat di log terminal `npm run dev`.
- [ ] **Neon**: menerbitkan tagihan berhasil dan membuka halaman kelola.

Lalu alur lengkap:

- [ ] **Long screenshot**: upload screenshot GoFood/GrabFood yang sangat panjang (tinggi di atas 5000 px). Di "Lihat struk asli", teks bawah tetap tajam saat di-zoom. Di Network, ukuran `PUT` biasanya di bawah 1 MB; lebar hanya dikecilkan kalau melebihi 1200 px.
- [ ] **Hasil parsing**: harga coret diabaikan, ongkir/biaya layanan masuk ke biaya, voucher masuk ke diskon, baris meragukan disorot kuning sampai ditekan "Sudah benar".
- [ ] **Mismatch**: ubah satu harga di layar koreksi. Banner amber "Selisih RpX" muncul. Kembalikan, banner hilang.
- [ ] **Assign sharing**: satu menu dipilih untuk 3 orang, muncul badge `÷3`. Total semua orang sama persis dengan total tagihan.
- [ ] **Menu belum dipilih**: tombol terbitkan menolak dan menyebut nama menunya.
- [ ] **QRIS Host**: unggah QRIS statis milikmu, muncul "QRIS terbaca: NAMA MERCHANT". QRIS dinamis (yang sudah ada nominalnya) ditolak.
- [ ] **Halaman kelola**: setelah terbit, `#t=...` hilang dari address bar. Tekan "Salin tautan kelola" dan simpan di catatan pribadi.
- [ ] **`/b/[slug]` lewat WhatsApp**: kirim link ke chat lain, preview menampilkan judul dan total. WhatsApp tidak bisa mengambil preview dari `localhost`, jadi tes ini butuh URL publik: hasil deploy, atau tunnel sementara seperti `cloudflared tunnel --url http://localhost:3000`.
- [ ] **Salin**: "Salin No. Rek" menyalin angka tanpa spasi/strip; "Salin Nominal" menyalin angka bulat tanpa "Rp".
- [ ] **QRIS bernominal**: dari HP lain, scan QR di kartu teman dengan aplikasi bank/e-wallet. Nominal terisi dan nama merchant benar. **Batalkan sebelum konfirmasi bayar** kalau hanya tes. Kalau aplikasi menolak, "Tampilkan QRIS Asli" harus menampilkan gambar QRIS asli.
- [ ] **Saya Sudah Bayar**: lampirkan foto bukti, status jadi MENUNGGU dan tetap setelah reload. Di halaman kelola, "Lihat bukti" menampilkan foto. "Tandai Lunas" membuat teman melihat LUNAS setelah reload; "Belum masuk" mengembalikan ke BELUM BAYAR.
- [ ] **Ingatkan via WA**: ganti nada Formal/Santai/Bercanda. Tombol membuka WhatsApp dengan nominal tepat dan link tagihan. "Salin Ringkasan Grup" menyalin rekap semua orang.
- [ ] **Rate limit**: scan struk 6 kali dalam satu menit. Scan ke-6 menampilkan "Terlalu banyak pemindaian struk dari jaringanmu..." dan Sumopod tidak dipanggil. Setelah 1 menit, scan jalan lagi. Di `npm run dev` hitungannya disimpan di memori proses, jadi restart server juga mengosongkannya.

## 6. Ringkasan PR

| PR | Branch | Isi |
| :--- | :--- | :--- |
| #1 | `feat/nextjs-cloudflare-setup` | Next.js 16 + Tailwind v4, font Plus Jakarta Sans + JetBrains Mono, OpenNext Cloudflare (`wrangler.jsonc`, `open-next.config.ts`), ESLint, CI GitHub Actions. |
| #2 | `feat/drizzle-neon-setup` | Klien Neon HTTP + Drizzle yang lazy, migrasi `0000_init.sql` dibuat offline, pembaca env lazy dengan pesan error per fitur. |
| #3 | `feat/split-calculator-tests` | 18 test Vitest untuk kalkulator (Rp10.000 ÷ 3, diskon besar, item tanpa pemilik) dan **perbaikan bug**: diskon EQUAL yang lebih besar dari bagian seseorang sebelumnya membuat rincian kartu tidak konsisten. Kelebihannya kini dialihkan ke peserta lain. |
| #4 | `feat/r2-and-sumopod-api` | Presigned upload R2, `POST /api/receipts/parse` (timeout 45 detik, error terklasifikasi), API tagihan: buat, baca, kelola (Bearer token), klaim, ubah status. |
| #5 | `feat/ui-scan-and-review` | Komponen UI modular, Layar 1 (scan dengan kompresi lebar-saja, upload ∥ parse, retry, jalur manual) dan Layar 2 (koreksi, low confidence, banner selisih, lihat struk asli). |
| #6 | `feat/ui-assign-and-payment` | Layar 3: chip peserta sticky, tap-to-assign dengan `÷N`, aturan terbit, form tujuan transfer, baca QRIS dengan `jsqr` + validasi CRC di server. |
| #7 | `feat/public-bill-and-host-manage` | Layar 4A `/b/[slug]` + Open Graph dinamis, QRIS statis ke dinamis + "Tampilkan QRIS Asli", klaim bayar dengan bukti; Layar 4B `/b/[slug]/manage` dengan status, bukti, pengingat WA tiga nada, ringkasan grup. |
| #8 | `chore/qa-polish-and-docs` | Audit mobile 375 sampai 430 px dan anti-slop, umur tagihan diselaraskan ke 30 hari, perbaikan target sentuh header, README, dokumen ini. |

Tidak ada PR yang perlu di-merge lokal; `gh` sudah login dan semua merge lewat GitHub.

## 7. Catatan, keputusan, dan isu terbuka

**Cara verifikasi tanpa kredensial.** Selain unit test, alur lengkap (scan, koreksi, bagi, terbit, teman bayar, Host konfirmasi) dijalankan dengan Playwright di 375, 390, 414, dan 430 px terhadap `next start`. Database diganti server lokal yang meniru protokol HTTP Neon di atas PGlite, dengan migrasi asli diterapkan. R2 dicegat di browser, dan Sumopod dibalas dengan struk contoh. Hasilnya: overflow horizontal 0 px, tidak ada target sentuh di bawah 44 px, tidak ada error konsol, total 4 orang pas Rp162.500, dan QR bernominal ter-decode dengan tag `54` serta CRC yang benar. Worker hasil build juga dicoba di `workerd` (`npm run preview`): semua halaman dan gambar Open Graph jalan, dan API membalas 503 `ENV_MISSING`. Skrip uji ini ada di folder sementara, bukan di repo.

**Keputusan yang berbeda dari PRD atau perlu kamu tahu:**

- `browser-image-compression` tidak dipakai. Opsinya `maxWidthOrHeight` membatasi sisi terpanjang, sehingga long screenshot akan mengecil. Penggantinya kompresi canvas sendiri yang hanya membatasi lebar (`src/lib/client/image-compression.ts`).
- `R2_PUBLIC_BASE_URL` dihapus dari `.env.example`. Bucket privat, gambar tampil lewat presigned GET.
- Tagihan kedaluwarsa **30 hari** setelah dibuat, mengikuti lifecycle R2. Setelah itu rincian tetap bisa dibuka, tetapi klaim bayar dikunci dan gambar tidak ditampilkan.
- Link `wa.me` tidak berisi nomor HP karena skema tidak menyimpan nomor peserta. WhatsApp akan meminta Host memilih chat.
- Setelah terbit, Host diarahkan dengan navigasi penuh, supaya token `#t=` pasti terbaca. Token baru disimpan di browser setelah server menerimanya.
- **Rate limit per IP**: `/api/receipts/parse` 5 kali per menit, `/api/uploads` 20 kali per menit. Batas upload sengaja longgar karena satu meja di Wi-Fi restoran yang sama bisa mengunggah bukti transfer bersamaan. Lewat batas, API membalas 429 `RATE_LIMITED` dengan `Retry-After: 60`, dan layar menampilkan pesannya beserta tombol coba lagi atau isi manual. Di Cloudflare hitungannya memakai binding Workers Rate Limiting. Di `next dev`, `next start`, dan test, hitungannya memakai penghitung di memori proses dengan angka yang sama. Angka ada di `src/server/rate-limit.ts`, dan test akan gagal kalau `wrangler.jsonc` tidak sama. Alamat IPv6 dihitung per blok /64, karena satu perangkat biasanya memegang satu blok penuh dan bisa berganti alamat di dalamnya.

**Isu terbuka (belum dikerjakan):**

- **Rate limit hanya per IP dan tidak presisi.** Cloudflare menghitung terpisah di tiap lokasi data center dan hitungannya bisa sedikit telat, jadi jumlah yang lolos bisa melebihi batas. Pengguna operator seluler yang berbagi satu IP (CGNAT) juga berbagi jatah. Batas ini menghentikan spam dari satu sumber, bukan serangan dari banyak IP. Untuk melindungi tagihan Sumopod, pasang juga batas pemakaian di akun Sumopod kalau tersedia, atau tambahkan Turnstile di tombol scan.
- Siapa pun yang memegang link tagihan bisa menandai peserta mana pun sebagai MENUNGGU. Ini sesuai desain tanpa login; status LUNAS hanya bisa diberikan Host.
- Gambar Open Graph memakai font bawaan `next/og` (tanpa huruf tebal). Bisa dipercantik dengan membundel file font.
- **Windows**: Vitest kadang gagal acak ("Cannot read properties of undefined (reading 'config')" atau "no tests") bila dijalankan dari Git Bash, yang membuka folder sebagai `d:\` huruf kecil. Jalankan `npm test` dari PowerShell atau terminal VS Code (`D:\`). CI Linux selalu hijau.
- npm 11 memakai `allowScripts` di `package.json` untuk `esbuild` dan `workerd`. Kalau npm meminta persetujuan script saat install, itu dua paket ini.
