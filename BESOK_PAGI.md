# Besok Pagi: Panduan Lanjut BagiStruk

Ringkasnya: MVP (Phase 1 sampai 4) selesai dalam 8 PR, rate limit di PR #9, lalu v2 dalam 4 PR (#10 sampai #13): landing page, login Better Auth, dashboard riwayat struk, rekening & QRIS tersimpan, grup teman, serta pengaturan & kuota. PR #14 menambahkan Cloudflare Turnstile di form link masuk, PR #15 membuat alur scan serta halaman tagihan responsif (dua kolom di desktop), PR #16 menambah section landing: demo bagi struk tanpa daftar, tampilan dari sisi teman, contoh pengingat WhatsApp, serta "cocok untuk siapa" dengan CTA penutup, PR #17 menambah halaman Kebijakan Privasi serta Ketentuan Layanan dan mengganti model Sumopod bawaan ke yang tersedia, PR #18 menengahkan ikon tab, PR #19 mengganti Resend dengan SMTP Sumopod untuk email link masuk, PR #20 merapikan editor menu serta cara memilih siapa pesan apa, PR #21 menandai Host sebagai yang bayar (migrasi `0002`), PR #22 mengganti `<datalist>` bank dengan combobox bergaya sendiri, PR #23 menambah cek format nomor rekening serta konfirmasi sebelum terbit, PR #24 mengganti semua spinner dengan skeleton serta animasi struk dipindai, PR #25 memindahkan toast ke atas dengan latar putih, menambah logo di samping wordmark, serta tautan kembali ke dashboard dari halaman kelola, PR #26 menganimasikan kartu struk di hero landing serta mengganti tombol Masuk/Mulai gratis dengan Dashboard bagi yang sudah login, PR #27 menambah mode gelap (Otomatis/Terang/Gelap) serta judul hero baru, PR #28 menghapus lagi mode gelap atas keputusan pemilik, dan PR #29 memasang judul hero final ("Foto struk, bagi pesanan, kirim link tagihan."), efek tekan saat hover pada tombol berbayangan, serta nama contoh Faqih, Rika, dan Maryam, dan PR #31 merapikan judul hero menjadi satu label "struk" dengan garis bawah oranye, PR #32 membuat hero memenuhi layar pertama di laptop/desktop, dan PR #33 memecah judul hero jadi tiga baris serta menyisakan hanya tombol Dashboard di header bagi yang sudah login, dan PR #34 mengganti teks kecil hero serta membuat struk hero tinggi dengan animasi cerita (cetak, scan, bagi, kirim link, status berubah), dan PR #35 memindahkan inisial pemesan ke samping nama menu serta menambah animasi muncul saat di-scroll di semua section landing, dan PR #36 membuat animasi struk hero berulang (tanpa tombol putar ulang), dan PR #37 menyiapkan konfigurasi deploy ke `bagistruk.my.id` (custom domain, `vars` produksi, secret lewat `wrangler secret bulk`), dan PR #38 menambah gambar share (Open Graph) untuk landing, memakai font merek di gambar tagihan, serta merapikan tampilan email link masuk, dan PR #39 menambah petunjuk folder Spam beserta alamat pengirim di halaman login setelah link terkirim, dan PR #40 menambah kredit "Dibuat oleh Faqih Nur Fahmi" (ke faqih.id) di footer landing, dan PR #41 merapikan warning class Tailwind serta mengganti kasus "Nongkrong dan ulang tahun" menjadi "Nongkrong dan ngopi", dan PR #42 menambah aturan kerja dan deploy di `AGENTS.md` serta memindahkan tes browser ke `e2e/`. Semua PR di-merge dengan `gh pr merge --merge --delete-branch` setelah CI hijau. `npm run lint`, `npm run typecheck`, `npm test`, dan `npm run build` lulus dengan `.env` kosong. Alur lengkap sudah diuji end-to-end di browser terhadap Postgres sungguhan (PGlite), Sejak 1 Januari 2027 `.env` lokal mulai diisi: migrasi sudah diterapkan ke Neon, upload/baca/hapus R2 dan CORS-nya lolos uji, dan Sumopod membaca dua struk uji dengan benar. Login Google, SMTP Sumopod, dan Turnstile belum diuji dengan kredensial asli. Bagian 6 adalah daftar yang perlu dicek pertama kali.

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
| `SUMOPOD_VISION_MODEL` | Tidak | Daftar model Sumopod | Default `gemini/gemini-3.5-flash-lite` (tercepat dan termurah yang membaca struk uji dengan benar). Nama model memakai awalan `gemini/`. Kalau foto struk asli sering salah baca, coba `gemini/gemini-3.5-flash`. |
| `PUBLIC_APP_URL` | Tidak | | Biarkan kosong untuk lokal. Nilai produksi sudah ada di `vars` pada `wrangler.jsonc`. |
| `BETTER_AUTH_SECRET` | Ya | Buat sendiri: `openssl rand -base64 32` | Minimal 32 karakter. Mengganti nilainya membuat semua sesi login keluar. |
| `BETTER_AUTH_URL` | Produksi | URL publik aplikasi, `https://bagistruk.my.id` | Kosong untuk lokal (origin diambil dari request). Nilai produksi sudah ada di `vars` pada `wrangler.jsonc`; tanpa ini Better Auth mencetak peringatan "Base URL is not set" dan callback Google bisa salah alamat. |
| `GOOGLE_CLIENT_ID` | Tidak | Google Cloud Console, lihat bagian 4 | Isi berpasangan dengan secret. Keduanya kosong = tombol Google disembunyikan. |
| `GOOGLE_CLIENT_SECRET` | Tidak | Client OAuth yang sama | |
| `SMTP_HOST` | Produksi | Dashboard Sumopod > SMTP | Untuk email link masuk. Keempat variabel SMTP + `EMAIL_FROM` kosong saat `npm run dev` = link dicetak di terminal; di `next start` atau produksi login email dimatikan dengan pesan yang jelas. |
| `SMTP_PORT` | Tidak | Dashboard Sumopod > SMTP | Bawaan `465` (TLS langsung), dan hanya port TLS langsung yang didukung. `587` (STARTTLS) ditolak dengan pesan jelas karena `node:tls` di Workers tidak bisa meng-upgrade koneksi yang sudah terbuka (lolos di lokal, gagal setelah deploy). Port 25 diblokir Workers. |
| `SMTP_USERNAME` | Produksi | Dashboard Sumopod > SMTP | |
| `SMTP_PASSWORD` | Produksi | Dashboard Sumopod > SMTP | Rahasia: di produksi lewat `wrangler secret put`. |
| `EMAIL_FROM` | Produksi | Alamat di domain pengirim yang sudah diverifikasi di Sumopod | Format `BagiStruk <login@bagistruk.my.id>`. |
| `TURNSTILE_SITE_KEY` | Disarankan di produksi | Cloudflare dashboard > Turnstile, lihat bagian 4 | Kunci publik, dikirim ke browser lewat halaman login. Keduanya kosong = form email tanpa captcha. |
| `TURNSTILE_SECRET_KEY` | Disarankan di produksi | Widget Turnstile yang sama | Isi berpasangan dengan site key. Kalau hanya satu yang terisi, login tidak bisa dipakai dan halaman menyebut variabel yang kurang. |

Variabel yang kosong tidak membuat build gagal. Fitur terkait menampilkan pesan, misalnya "Database Neon belum dikonfigurasi di server. Isi DATABASE_URL di file .env lalu jalankan ulang server." Kalau hanya sebagian variabel Google atau SMTP yang diisi, halaman login menyebut variabel mana yang kurang.

Login butuh minimal satu cara masuk: Google, atau email lewat SMTP Sumopod (atau terminal saat `npm run dev`).

Untuk lokal, Turnstile boleh kosong, atau isi kunci uji Cloudflare yang selalu lolos: `TURNSTILE_SITE_KEY="1x00000000000000000000AA"` dan `TURNSTILE_SECRET_KEY="1x0000000000000000000000000000000AA"`. Widget lalu menampilkan tulisan merah "Hanya untuk pengujian"; itu normal untuk kunci uji.

## 2. Perintah (copy-paste)

Butuh **Node.js 22+**, karena `drizzle-kit migrate` memakai WebSocket bawaan Node 22.

```powershell
npm install
npm run db:migrate
npm run dev
```

- `npm run db:migrate` menerapkan `drizzle/0000_init.sql`, `drizzle/0001_v2_auth_dashboard.sql` (tabel Better Auth, `bills.user_id`, rekening tersimpan, grup, catatan scan), dan `drizzle/0002_participant_host.sql` (`participants.is_host` untuk yang bayar) lalu mencatatnya di tabel `__drizzle_migrations`. Ini pilihan yang disarankan. Database lama cukup menjalankan perintah yang sama; hanya migrasi yang belum tercatat yang diterapkan, dan tagihan lama tetap ada (tanpa pemilik, tanpa penanda yang bayar).
- Alternatif cepat tanpa riwayat migrasi: `npm run db:push`. Pilih salah satu untuk satu database, jangan dicampur.
- Cek isi tabel: `npm run db:studio`.
- Jalankan Worker lokal di `workerd` (lebih mirip produksi): buat `.dev.vars` berisi variabel yang sama, lalu `npm run preview`.
- Tanpa SMTP, link masuk muncul di terminal `npm run dev` sebagai baris `[auth] Link masuk untuk ...`. Buka link itu di browser yang sama.
- Tes dari HP lewat Wi-Fi (`http://192.168.x.x:3000`) jalan dengan `npm run dev`. Dengan `npm run start` lewat http biasa, cookie login ditandai `Secure` sehingga HP tidak menyimpannya dan login terlihat gagal; pakai https (mis. tunnel) untuk tes seperti itu.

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

## 4. Setup Google OAuth, SMTP Sumopod, dan Turnstile (sekali saja)

**Google** (opsional, bisa menyusul):

1. Google Cloud Console > Google Auth Platform > Get started: isi nama aplikasi, email dukungan, audience **External**. Scope bawaan (`openid`, `email`, `profile`) cukup.
2. Audience > **Publish app**. Selama masih berstatus "Testing", hanya akun yang didaftarkan sebagai test user yang bisa masuk.
3. Clients > Create client > **Web application**.
4. Authorized JavaScript origins: `http://localhost:3000` dan `https://bagistruk.my.id`.
5. Authorized redirect URIs: `http://localhost:3000/api/auth/callback/google` dan `https://bagistruk.my.id/api/auth/callback/google`.
6. Salin Client ID dan Client secret ke `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET`.

**Jangan unggah logo di Branding sebelum deploy.** Begitu ada logo, Google mewajibkan verifikasi aplikasi. Tanpa logo, login tetap jalan. Setelah `bagistruk.my.id` online:

1. Verifikasi domain di Google Search Console (record TXT di DNS Cloudflare).
2. Branding: logo `docs/brand/bagistruk-logo-120.png`, home page `https://bagistruk.my.id`, privacy policy `https://bagistruk.my.id/privasi`, terms `https://bagistruk.my.id/ketentuan`, authorized domain `bagistruk.my.id`.
3. Verification Center > ajukan verifikasi, lalu tunggu review Google (biasanya beberapa hari kerja).

**Email kontak `halo@bagistruk.my.id`** dicantumkan di `/privasi`, `/ketentuan`, dan footer landing. Setelah domain aktif di Cloudflare: Email > Email Routing > aktifkan, lalu buat aturan `halo@bagistruk.my.id` diteruskan ke email pribadimu. Email Routing hanya menerima. Untuk membalas dari alamat itu, pakai fitur "Send mail as" di Gmail dengan akun SMTP Sumopod.

**SMTP Sumopod** (wajib di produksi kalau login email dipakai):

1. Dashboard Sumopod > SMTP: tambahkan domain pengirim `bagistruk.my.id` dan pasang record DNS (SPF/DKIM) yang diminta di Cloudflare DNS, dengan mode **DNS only**. Tambahkan juga DMARC: TXT `_dmarc` berisi `v=DMARC1; p=none;`.
2. Salin host, port, username, dan password SMTP ke `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, lalu isi `EMAIL_FROM` dengan alamat di domain itu.
3. Setiap link masuk memakai satu kredit email. Akun baru mendapat 100 kredit gratis; setelah itu top up saldo. Link masuk berlaku 10 menit dan hanya bisa dipakai sekali.

Pengirim SMTP ada di `src/server/email/` dan memakai `node:tls`, yang jalan di `next dev` maupun Cloudflare Workers (`nodejs_compat`). Kalau pengiriman gagal, pesan di form login menyebut tahapnya (login SMTP, alamat pengirim, alamat tujuan, atau koneksi), dan balasan lengkap server tercatat di log.

**Turnstile** (disarankan di produksi, melindungi kredit SMTP dan mencegah form dipakai untuk membanjiri email orang lain):

1. Cloudflare dashboard > Turnstile > Add widget. Mode **Managed**.
2. Hostnames: `bagistruk.my.id`. Untuk lokal lebih mudah memakai kunci uji di bagian 1.
3. Salin Site Key ke `TURNSTILE_SITE_KEY` dan Secret Key ke `TURNSTILE_SECRET_KEY`.

Captcha hanya dipasang di permintaan link masuk lewat email. Tombol Google tidak memakai captcha karena tidak mengirim email dan Google punya pemeriksaan sendiri.

## 5. Deploy ke Cloudflare

Worker hanya melayani `https://bagistruk.my.id`: custom domain di `routes` pada `wrangler.jsonc`, dengan `workers.dev` dan preview URL dimatikan. Jadi login Better Auth dan link share selalu punya satu origin.

- **Variabel biasa** ada di `vars` pada `wrangler.jsonc`: `BETTER_AUTH_URL`, `PUBLIC_APP_URL`, dan `R2_BUCKET_NAME`. Jangan isi variabel di dashboard Worker, karena `wrangler deploy` menggantinya dengan isi `vars`.
- **Secret** untuk semua variabel lain. Repo ini publik, jadi `GOOGLE_CLIENT_ID`, `SMTP_HOST`, `SMTP_USERNAME`, `EMAIL_FROM`, dan `TURNSTILE_SITE_KEY` juga disimpan sebagai secret, bukan di `vars`. Unggah sekaligus dengan `npx wrangler secret bulk secrets.json`, lalu hapus file JSON itu. Kunci Turnstile harus kunci asli, bukan kunci uji.
- **`.env` lokal**: biarkan `BETTER_AUTH_URL` dan `PUBLIC_APP_URL` kosong supaya `npm run dev` memakai origin localhost. OpenNext membundel semua file `.env*` ke dalam Worker saat build (nilai di Worker tetap menang), jadi pindahkan `.env` sementara selama `npm run deploy` agar secret lokal tidak ikut ke bundle.

Sebelum deploy pertama:

1. Google Cloud Console > Credentials > OAuth client: tambahkan Authorized JavaScript origin `https://bagistruk.my.id` dan redirect URI `https://bagistruk.my.id/api/auth/callback/google`.
2. R2 > bucket > Settings > CORS: tambahkan `https://bagistruk.my.id` ke `AllowedOrigins`.
3. Turnstile: buat widget dengan hostname `bagistruk.my.id`.
4. Jalankan `npm run db:migrate` ke database produksi.

```bash
npx wrangler login
npx wrangler secret bulk secrets.json
npm run deploy
```

**Ukuran Worker**: build terakhir 11.474 KiB, gzip 2.709 KiB. Batas paket Workers Free adalah 3 MiB setelah gzip (paket berbayar 10 MiB). Sisa ruang sekitar 360 KiB; kalau deploy ditolak karena ukuran, pindah ke paket berbayar atau kurangi dependensi.

Rate limit ikut terpasang otomatis saat deploy dari bagian `ratelimits` di `wrangler.jsonc`, tanpa langkah di dashboard. Kalau akun Cloudflare-mu sudah memakai `namespace_id` `1001` atau `1002` untuk Worker lain, ganti angkanya. Worker yang memakai `namespace_id` yang sama berbagi hitungan.

## 6. Checklist tes manual

Cek dulu tiga integrasi yang belum pernah tersentuh:

- [ ] **R2 upload**: masuk, lalu pilih foto struk di `/dashboard/new`. Kalau gagal, buka DevTools > Network dan lihat request `PUT` ke `*.r2.cloudflarestorage.com`. Error CORS berarti langkah 3.2. Status 403 `SignatureDoesNotMatch` berarti presigned URL perlu disesuaikan (URL menandatangani `content-type` dan `content-length`); kabari saya beserta isi respons XML-nya.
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
- [ ] **Rate limit**: scan struk 6 kali dalam satu menit dengan akun yang sama. Scan ke-6 menampilkan "Terlalu banyak pemindaian struk dalam satu menit..." dan Sumopod tidak dipanggil. Setelah 1 menit, scan jalan lagi. Di `npm run dev` hitungannya disimpan di memori proses, jadi restart server juga mengosongkannya.

Fitur v2:

- [ ] **Landing** (`/`): rapi di HP dan desktop; "Mulai gratis" membawa ke login lalu ke `/dashboard/new`.
- [ ] **Demo landing** (`/#coba`): ketuk nama lalu menu, bagian tiap orang berubah dan jumlahnya tetap sama dengan total struk; "Ulangi contoh" mengembalikan pembagian awal.
- [ ] **Desktop**: di laptop, alur scan tampil di dalam dashboard (navbar atas). Langkah 2 menampilkan foto struk di samping daftar menu, langkah 3 menampilkan bagian tiap orang dan tujuan transfer di kolom kanan. Halaman tagihan dan halaman kelola terbagi dua kolom. Di HP semuanya tetap satu kolom, dan bar menu bawah disembunyikan selama scan.
- [ ] **Login email**: link dari email (atau terminal) membuka dashboard. Link yang sama dipakai lagi menampilkan "Link masuk tidak berlaku".
- [ ] **Login Google**: tombol hanya muncul kalau kedua variabel Google terisi. Setelah memilih akun, kembali ke halaman yang dituju. Di Pengaturan muncul "Google terhubung".
- [ ] **Halaman teman tetap tanpa login**: buka `/b/[slug]` di jendela private. Rincian, salin, QRIS, dan "Saya Sudah Bayar" jalan tanpa masuk.
- [ ] **Riwayat struk** (`/dashboard`): tagihan yang baru diterbitkan muncul dengan progres lunas. Statistik "Belum kembali" tidak menghitung tagihan kedaluwarsa. Filter, pencarian, dan "Salin link" jalan.
- [ ] **Kelola tanpa tautan pribadi**: dari dashboard tekan "Kelola". Halaman kelola terbuka lewat akunmu walau browser tidak punya token. Akun lain yang membuka halaman kelola tagihanmu mendapat "Tagihan ini dibuat dari akun lain".
- [ ] **Hapus struk**: konfirmasi, lalu link tagihan jadi 404. Di R2, foto struk, QRIS, dan bukti transfer tagihan itu ikut hilang.
- [ ] **Rekening & QRIS**: rekening pertama otomatis jadi UTAMA. "Jadikan utama" memindahkan label. Menghapus yang utama menjadikan rekening tertua sebagai utama. QRIS dinamis ditolak.
- [ ] **Isi otomatis di langkah 3**: buat tagihan baru, form tujuan transfer sudah terisi rekening utama. Tombol "Pakai yang tersimpan" mengganti isinya; QRIS tersimpan mengisi bagian QRIS.
- [ ] **Grup teman**: buat grup dari nama dipisah koma, tambah dan keluarkan anggota. Di langkah 3, "+ Nama grup" menambahkan anggota yang belum ada (nama yang sama tidak dobel, huruf besar-kecil diabaikan).
- [ ] **Nada pengingat bawaan**: ganti di Pengaturan, lalu buka halaman kelola tagihan. Nada yang sama sudah terpilih.
- [ ] **Kuota scan**: Pengaturan menampilkan "X / 20 scan" dan tanggal reset (tanggal 1, WIB). Scan yang gagal tidak mengurangi kuota. Saat habis, layar scan menyembunyikan tombol foto dan mengarahkan ke isi manual.
- [ ] **Keluar**: tombol "Keluar dari akun" di Pengaturan, lalu `/dashboard` kembali meminta login.
- [ ] **Turnstile**: di `/login`, kotak Cloudflare muncul di atas tombol "Kirim link masuk" dan menampilkan "Berhasil!". Kirim link berhasil. Nyalakan pemblokir iklan yang memblokir `challenges.cloudflare.com`: muncul "Verifikasi keamanan belum berhasil" dengan tombol "Coba lagi", dan tidak ada email terkirim. Di Turnstile analytics Cloudflare, permintaan tercatat.

## 7. Ringkasan PR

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
| #9 | `feat/rate-limit-api` | Rate limit `/api/receipts/parse` dan `/api/uploads` lewat binding Workers Rate Limiting, dengan cadangan di memori untuk lokal. |
| #10 | `feat/auth-and-schema` | Perubahan `layout.tsx` darimu, referensi mockup v2, skema v2 + migrasi `0001` (offline), env Better Auth/Google/Resend yang lazy, Better Auth dengan adapter Drizzle (Google + magic link). |
| #11 | `feat/landing-and-login` | Landing page responsif, halaman login, `/dashboard/new` wajib login, tagihan tercatat atas nama akun, scan dan upload struk wajib login (bukti transfer teman tetap tanpa login). |
| #12 | `feat/dashboard-history` | Dashboard riwayat struk (statistik, filter, cari, hapus beserta gambar R2), shell dashboard, akses halaman kelola lewat akun pemilik. |
| #13 | `feat/payments-groups-settings` | Rekening & QRIS tersimpan, grup teman, pengaturan (profil, kuota 20 scan/bulan, nada WA bawaan, keluar), isi otomatis dan preset grup di langkah 3, FAQ kuota. |
| #14 | `feat/turnstile-login` | Cloudflare Turnstile di form link masuk (plugin captcha Better Auth), pesan error captcha dalam bahasa Indonesia, penanganan koneksi putus di tombol login. |
| #15 | `feat/responsive-flows` | Alur scan masuk ke shell dashboard, `MobileFrame` 440 px diganti layout responsif: dua kolom mulai 1024 px untuk langkah 1–3, halaman tagihan, dan halaman kelola; sheet jadi dialog di tengah mulai 768 px; tautan petunjuk di langkah 3 dibuat 44 px. |
| #16 | `feat/landing-sections` | Section baru di landing: demo bagi struk interaktif memakai `split-calculator` dan komponen langkah 3, pratinjau halaman teman, contoh pesan pengingat WA per nada, "cocok untuk siapa", dan CTA penutup. Data contoh hanya ada di `components/landing/`. |
| #17 | `feat/legal-pages` | Halaman `/privasi` dan `/ketentuan` (isi sesuai data yang benar-benar disimpan), tautan di footer landing dan catatan persetujuan di halaman login, logo PNG di `docs/brand/` untuk Google, serta model Sumopod bawaan menjadi `gemini/gemini-3.5-flash-lite` karena `gemini-2.5-flash` tidak ada di Sumopod. |
| #18 | `fix/favicon-centered` | Ikon tab ditengahkan: `viewBox` mulai di `-3 -3` karena kotak dan bayangannya hanya menempati 0–58 dari kanvas 64. |
| #19 | `feat/smtp-email` | Email link masuk lewat SMTP Sumopod, menggantikan Resend. Klien SMTP kecil di `src/server/email/` memakai `node:tls` dengan TLS langsung di port 465, dicek jalan di `next dev` dan `workerd`. STARTTLS (587) sengaja tidak didukung karena gagal di `workerd`. Variabel baru `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`; `RESEND_API_KEY` dihapus. |
| #20 | `feat/ux-editor-assign` | Warna aktif menu, tab, dan langkah kini biru (`bg-active`), bukan hitam. Qty memakai tombol − dan + serta boleh dikosongkan saat mengetik. Harga satuan dan total saling terhubung (total = satuan × qty). Siapa pesan apa dipilih per menu: ketuk menu, centang nama atau "Semua orang". Demo di landing ikut alur baru. |
| #21 | `feat/host-payer` | Nama akun otomatis masuk sebagai peserta "yang bayar", atau centang "Ini saya (yang bayar)" saat menambah nama. Kolom baru `participants.is_host` (migrasi `0002_participant_host`, sudah diterapkan ke Neon). Bagian Host langsung lunas, tidak bisa diklaim atau diubah statusnya (409), dan tidak dihitung di progres, ringkasan grup, maupun riwayat. |
| #22 | `feat/bank-combobox` | Saran bank/e-wallet memakai `ComboboxField` (pola ARIA combobox: panah, Enter, Escape, klik) menggantikan `<datalist>` yang popup-nya digambar browser dan tidak bisa diberi gaya. Form rekening di dashboard hanya menyarankan bank untuk jenis Bank dan e-wallet untuk jenis E-wallet. Nama di luar daftar tetap bisa diketik. |
| #23 | `feat/account-check` | Peringatan lembut bila panjang nomor tidak cocok dengan bank (BCA/BNI 10, BRI 15, Mandiri 13, BSI 10 atau 16, CIMB Niaga 12 atau 13 digit) atau nomor e-wallet bukan 08xx; bank lain tidak diberi peringatan. Tidak ada layanan luar: cek nama pemilik sungguhan menunggu akses Midtrans Iris. Tombol terbit membuka sheet "Cek tujuan transfer" karena tujuan transfer tidak bisa diubah setelah link terbit. |
| #24 | `feat/skeleton-loading` | Kursor pointer untuk tab (label pembungkus input) dan opsi combobox. Semua loading memakai skeleton (halaman teman, kelola, dashboard, langkah foto, QRIS, QR) lewat `loading.tsx` per rute; tombol loading menampilkan label berdenyut. Saat AI membaca struk, garis pindai menyapu foto struk. Komponen `Spinner` dihapus. |
| #25 | `feat/toast-brand-nav` | Toast biasa berlatar putih dengan titik oranye, toast error tetap merah dengan ikon; posisinya di atas layar. `BrandMark` (gambar yang sama dengan ikon tab) tampil di samping wordmark di semua header, footer, dan kartu login. Halaman kelola punya tautan "Kembali ke dashboard". |
| #26 | `feat/landing-hero-auth` | Intro kartu struk di hero: garis pindai sekali, baris muncul bergantian, status Rina berganti ke MENUNGGU; selesai di bawah 5 detik dan langsung tampil selesai dengan `prefers-reduced-motion`. Landing (`/`) kini dirender per permintaan: yang sudah login melihat Dashboard dan Scan struk (Scan struk disembunyikan di HP), CTA penutup menjadi Scan struk baru dan Buka dashboard. |
| #27 | `feat/dark-mode` | Mode gelap lewat `data-theme` di `<html>`: palet gelap menimpa token yang sama, jadi komponen tanpa kelas `dark:`. Bawaannya mengikuti sistem; Pengaturan > Tampilan menyimpan pilihan per perangkat (localStorage). Token baru `on-accent`, `danger`, `success`, `scrim`. Kontras dicek axe di 12 layar pada 375 dan 1280. Hero: badge kuning dihapus, judul "Foto struk, tagihan langsung terbagi per menu." tanpa nama merek. |
| #28 | `chore/remove-dark-mode` | Mode gelap dihapus: pilihan Tampilan, skrip tema di `<head>`, dan palet gelap. Token `on-accent`, `danger`, `success`, `scrim` tetap (nilainya sama dengan warna terang sebelumnya). Judul hero dari PR #27 belum final, menunggu pilihan pemilik. |
| #29 | `feat/hero-copy-hover` | Judul hero final dengan sorotan pada struk, pesanan, dan link tagihan. Tombol berbayangan turun 3px tanpa bayangan saat hover/ditekan (hanya perangkat ber-mouse, tombol nonaktif diam). Nama contoh landing jadi Faqih, Rika, Maryam. `catch` sesi di `/` kini meneruskan sinyal Next lewat `unstable_rethrow`. |
| #31 | `feat/hero-underline` | Judul hero: hanya "struk" yang berlabel, "pesanan" dan "link tagihan" bergaris bawah oranye. Jarak antarbaris dirapatkan, ukuran desktop 44px (2 baris di desktop, 3 baris di HP). |
| #32 | `feat/hero-fill-viewport` | Hero setinggi layar (dikurangi header) di layar mendatar mulai `md`, konten di tengah, supaya Cara kerjanya tidak mengintip di bawah tombol. Tablet tegak dan HP tetap tinggi alami. |
| #33 | `feat/hero-three-lines` | Judul hero tiga baris ("Foto struk," / "bagi pesanan," / "kirim link tagihan."), 36px di HP sempit sampai 60px di `lg`. Tinggi hero di layar mendatar dibatasi maksimal 44rem. Header untuk yang sudah login cukup tombol Dashboard (oranye). |
| #34 | `feat/hero-receipt` | Teks kecil hero versi "adil dan praktis", baris bawah tombol tanpa pengulangan "tanpa daftar". Struk hero jadi kertas ramping bertepi sobek dengan animasi sekitar 7 detik: cetak, scan per baris, inisial pemesan per menu, bagian masing-masing (dari `calculateSplit`), link terkirim, status berubah. Ada tombol Putar ulang contoh. |
| #35 | `feat/landing-scroll-reveal` | Inisial pemesan di struk hero kini di samping nama menu (struk 577 ke 506px). Komponen `Reveal` (IntersectionObserver): section landing naik dan memudar masuk sekali saat di-scroll, kartu bergantian 90ms. Tidak menyembunyikan apa pun tanpa JS, dengan reduced motion, atau saat dibuka lewat `#section`. |
| #36 | `feat/hero-receipt-loop` | Tombol Putar ulang contoh dihapus. Struk hero berulang: cerita sekitar 7 detik, tahan sampai 10,5 detik, struk terangkat 350ms, lalu struk baru tercetak. Perulangan menunggu saat struk tidak terlihat, tab tersembunyi, atau kursor di atas struk. Reduced motion tetap diam di keadaan akhir. |
| #37 | `chore/deploy-config` | `wrangler.jsonc`: custom domain `bagistruk.my.id`, `workers.dev` dan preview URL mati, `vars` publik (`BETTER_AUTH_URL`, `PUBLIC_APP_URL`, `R2_BUCKET_NAME`). Variabel lain jadi secret karena repo publik. Panduan deploy di README dan bagian 5 ditulis ulang: jangan isi variabel di dashboard (ditimpa `wrangler deploy`), pindahkan `.env` selama build. |
| #38 | `feat/email-og` | Gambar Open Graph landing (judul hero dan struk contoh dari `calculateSplit`), `metadataBase` dan kartu Twitter di root layout. Gambar tagihan kini memakai Plus Jakarta Sans dan nominal JetBrains Mono (font di `public/fonts`, dimuat lewat binding `ASSETS`). PNG `/apple-icon`. Email link masuk ditata ulang: logo, kartu, tombol oranye, link cadangan, dan footer. |
| #39 | `feat/login-spam-hint` | Setelah link masuk terkirim, baris terpisah: "**Tidak ada di kotak masuk?** Cek folder Spam, atau cari email dari **login@bagistruk.my.id**." Alamat diambil dari `EMAIL_FROM` lewat `getLoginMethods().emailSender`, tidak ditulis di kode. |
| #40 | `feat/footer-credit` | Footer landing: "Dibuat oleh **Faqih Nur Fahmi**" di bawah tagline, link ke `https://faqih.id` (`AUTHOR_URL` di `src/lib/site.ts`), area sentuh 44px. |
| #41 | `fix/tailwind-canonical-ngopi` | 7 warning `suggestCanonicalClasses` di `field.tsx`, `assign-item-list.tsx`, `landing-page.tsx`, dan `receipt-illustration.tsx` diganti ke bentuk bakunya (nilai CSS sama). Kasus pemakaian "Nongkrong dan ulang tahun" jadi "Nongkrong dan ngopi" dengan ikon `Coffee`. |
| #42 | `docs/agents-e2e` | `AGENTS.md` bagian 4 (cara kerja: bahasa, alur git dan PR, verifikasi, aturan kode, rahasia) dan 5 (deploy: cek akun Cloudflare, `.env` dipindah selama build, `vars` vs secret). Tes browser pindah ke `e2e/`: `run.mjs` menyalakan PGlite, Sumopod tiruan, SMTP tiruan, dan `next start` dengan env palsu, lalu menjalankan 16 suite (325 cek). Setiap halaman uji memakai IP palsu sendiri untuk `/api/auth`, supaya rate limit Better Auth tidak terpicu. Suite yang usang diperbarui, dan 6 skrip laporan lama yang sudah rusak tidak dibawa. |

Tidak ada PR yang perlu di-merge lokal; `gh` sudah login dan semua merge lewat GitHub.

## 8. Catatan, keputusan, dan isu terbuka

**Cara verifikasi tanpa kredensial.** Selain unit test, alur lengkap (scan, koreksi, bagi, terbit, teman bayar, Host konfirmasi) dijalankan dengan Playwright di 375, 390, 414, dan 430 px terhadap `next start`. Database diganti server lokal yang meniru protokol HTTP Neon di atas PGlite, dengan migrasi asli diterapkan. R2 dicegat di browser, dan Sumopod dibalas dengan struk contoh. Hasilnya: overflow horizontal 0 px, tidak ada target sentuh di bawah 44 px, tidak ada error konsol, total 4 orang pas Rp162.500, dan QR bernominal ter-decode dengan tag `54` serta CRC yang benar. Worker hasil build juga dicoba di `workerd` (`npm run preview`): semua halaman dan gambar Open Graph jalan, dan API membalas 503 `ENV_MISSING`. Skrip alur lengkap itu tidak dipertahankan karena UI sudah banyak berubah. Sejak PR #42, suite browser yang masih dirawat ada di `e2e/` (lihat `e2e/README.md`): `cd e2e && node run.mjs --build` menjalankan semuanya.

**Keputusan yang berbeda dari PRD atau perlu kamu tahu:**

- `browser-image-compression` tidak dipakai. Opsinya `maxWidthOrHeight` membatasi sisi terpanjang, sehingga long screenshot akan mengecil. Penggantinya kompresi canvas sendiri yang hanya membatasi lebar (`src/lib/client/image-compression.ts`).
- `R2_PUBLIC_BASE_URL` dihapus dari `.env.example`. Bucket privat, gambar tampil lewat presigned GET.
- Tagihan kedaluwarsa **30 hari** setelah dibuat, mengikuti lifecycle R2. Setelah itu rincian tetap bisa dibuka, tetapi klaim bayar dikunci dan gambar tidak ditampilkan.
- Link `wa.me` tidak berisi nomor HP karena skema tidak menyimpan nomor peserta. WhatsApp akan meminta Host memilih chat.
- Setelah terbit, Host diarahkan dengan navigasi penuh, supaya token `#t=` pasti terbaca. Token baru disimpan di browser setelah server menerimanya.
- **Host wajib login sejak v2.** `/` sekarang landing page, alur scan pindah ke `/dashboard/new`, dan `POST /api/bills`, `/api/receipts/parse`, serta upload struk/QRIS butuh sesi. Teman yang ditagih tetap tidak perlu login, termasuk saat mengunggah bukti transfer.
- **Tagihan lama (sebelum v2)** tidak punya pemilik, jadi tidak muncul di dashboard dan hanya bisa dikelola lewat tautan kelola pribadinya. Hapus juga hanya untuk tagihan milik akun.
- **Akses halaman kelola**: token di tautan pribadi tetap berlaku. Kalau token tidak ada atau salah, akun pemilik yang sedang login juga diterima. Akun lain mendapat 403, supaya halaman tidak menyuruh login ulang.
- **Kuota scan AI**: 20 per akun per bulan kalender WIB, dihitung dari tabel `receipt_scans`. Kuota diambil sebelum Sumopod dipanggil dan dikembalikan kalau scan gagal, jadi hanya scan yang menghasilkan struk yang terhitung. Isi manual tidak dibatasi. Tidak ada janji "Paket Pro" di UI.
- **Rekening tersimpan**: maksimal 10 per akun, satu utama (dijaga unique index di database). QRIS disimpan sebagai kode payload saja, bukan gambar, karena gambar di R2 terhapus setelah 30 hari. Grup: maksimal 20 per akun, 50 anggota per grup.
- **Rate limit**: `/api/receipts/parse` 5 kali per menit **per akun** (sejak v2), `/api/uploads` 20 kali per menit per IP. Batas upload sengaja longgar karena satu meja di Wi-Fi restoran yang sama bisa mengunggah bukti transfer bersamaan. Lewat batas, API membalas 429 `RATE_LIMITED` dengan `Retry-After: 60`, dan layar menampilkan pesannya beserta tombol coba lagi atau isi manual. Di Cloudflare hitungannya memakai binding Workers Rate Limiting. Di `next dev`, `next start`, dan test, hitungannya memakai penghitung di memori proses dengan angka yang sama. Angka ada di `src/server/rate-limit.ts`, dan test akan gagal kalau `wrangler.jsonc` tidak sama. Alamat IPv6 dihitung per blok /64, karena satu perangkat biasanya memegang satu blok penuh dan bisa berganti alamat di dalamnya.

**Isu terbuka (belum dikerjakan):**

- **Rate limit tidak presisi.** Cloudflare menghitung terpisah di tiap lokasi data center dan hitungannya bisa sedikit telat, jadi jumlah yang lolos bisa melebihi batas. Upload masih per IP, jadi pengguna operator seluler yang berbagi satu IP (CGNAT) berbagi jatah. Untuk scan, batas per akun ditambah kuota bulanan sudah membatasi biaya Sumopod per orang, tetapi orang yang membuat banyak akun email tetap bisa memakai lebih. Pasang juga batas pemakaian di akun Sumopod kalau tersedia.
- **Kuota bisa lewat satu atau dua scan** kalau beberapa scan dikirim bersamaan tepat di slot terakhir. Batas 5 scan per menit membuat selisihnya kecil.
- **Rate limit bawaan Better Auth** (mis. permintaan link masuk) disimpan di memori. Di Workers, memori itu per isolate, jadi batasnya longgar. Turnstile di form link masuk menutup celah itu untuk bot; kalau spam tetap terjadi, pindahkan rate limit ke penyimpanan database (opsi `rateLimit.storage` Better Auth, butuh tabel tambahan).
- **Turnstile** memeriksa token lewat siteverify Cloudflare di setiap permintaan link masuk (gagal tertutup: kalau Cloudflare tidak bisa dihubungi, link tidak dikirim dan pengguna mendapat pesan untuk mencoba lagi). Token berlaku 5 menit dan sekali pakai; widget mengambil token baru sendiri setelah gagal atau kedaluwarsa. Tidak ada cek hostname di server karena site key sudah dibatasi ke hostname di dashboard Cloudflare.
- Siapa pun yang memegang link tagihan bisa menandai peserta mana pun sebagai MENUNGGU. Ini sesuai desain tanpa login; status LUNAS hanya bisa diberikan Host.
- **Windows**: Vitest kadang gagal acak ("Cannot read properties of undefined (reading 'config')" atau "no tests") bila dijalankan dari Git Bash, yang membuka folder sebagai `d:\` huruf kecil. Jalankan `npm test` dari PowerShell atau terminal VS Code (`D:\`). CI Linux selalu hijau.
- npm 11 memakai `allowScripts` di `package.json` untuk `esbuild` dan `workerd`. Kalau npm meminta persetujuan script saat install, itu dua paket ini.
