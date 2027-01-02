# BagiStruk

Foto struk restoran atau screenshot GoFood/GrabFood/ShopeeFood, bagi per menu ke teman, lalu kirim satu link tagihan lewat WhatsApp. Teman membuka link tanpa daftar akun, melihat rincian bagiannya, dan transfer langsung ke rekening atau QRIS Host. Tidak ada payment gateway.

Semua halaman responsif: satu kolom di HP, dua kolom di desktop. Host masuk dengan Google atau link email untuk membuat tagihan. Akun menyimpan riwayat struk, rekening dan QRIS, grup teman, serta nada pengingat bawaan.

Spesifikasi produk ada di [PRD.md](PRD.md), aturan kerja di [AGENTS.md](AGENTS.md), dan token visual di [docs/design-tokens.md](docs/design-tokens.md).

## Stack

| Bagian | Pilihan |
| :--- | :--- |
| Framework | Next.js 16 (App Router, TypeScript, Tailwind CSS v4) |
| Runtime | Cloudflare Workers via `@opennextjs/cloudflare` |
| Database | Neon PostgreSQL + Drizzle ORM (`@neondatabase/serverless` HTTP driver) |
| Login | Better Auth + adapter Drizzle: Google OAuth dan magic link (email lewat SMTP Sumopod), Cloudflare Turnstile di form email |
| Penyimpanan gambar | Cloudflare R2, bucket privat, presigned URL (`aws4fetch`) |
| Baca struk | Sumopod Vision (endpoint OpenAI-compatible) + validasi Zod |
| QRIS | `jsqr` (baca), `qrcode` (render), parser EMVCo + CRC16 sendiri |
| Ikon | `lucide-react` |
| Test | Vitest |

## Menjalankan

Butuh Node.js 22 atau lebih baru.

```bash
npm install
cp .env.example .env      # isi nilainya, lihat BESOK_PAGI.md
npm run db:migrate        # terapkan migrasi di drizzle/ ke Neon
npm run dev               # http://localhost:3000
```

Tanpa SMTP, `npm run dev` mencetak link masuk di terminal. `npm run build`, `npm run typecheck`, dan `npm test` tetap berjalan walau `.env` kosong. Variabel lingkungan dibaca secara lazy saat request; endpoint yang butuh kredensial membalas `503 ENV_MISSING` beserta nama variabel yang kurang, dan halaman menampilkan pesan yang sama.

| Script | Fungsi |
| :--- | :--- |
| `npm run dev` / `build` / `start` | Next.js biasa |
| `npm run lint` · `typecheck` · `test` | ESLint, `next typegen && tsc --noEmit`, Vitest |
| `npm run preview` | Build OpenNext lalu jalankan Worker lokal di `workerd` |
| `npm run deploy` | Build OpenNext lalu deploy ke Cloudflare |
| `npm run db:generate` | Buat migrasi dari `src/db/schema.ts` (offline) |
| `npm run db:migrate` / `db:push` / `db:studio` | Perintah drizzle-kit yang butuh `DATABASE_URL` |

Tes browser (Playwright) ada di `e2e/` dan dijalankan terhadap `next start` dengan Neon, Sumopod, SMTP, dan R2 versi tiruan: `cd e2e && npm install && node run.mjs --build`. Panduannya di `e2e/README.md`.

## Alur

1. **Landing** (`/`) dan **login** (`/login`): Google atau link email. Halaman `/dashboard/*` meminta login, sedangkan `/b/[slug]` tetap terbuka untuk siapa saja.
2. **Scan** (`/dashboard/new`): foto dikompres di browser dengan membatasi lebar saja (maks. 1200 px, WebP 0.8), lalu upload ke R2 dan parsing Sumopod berjalan paralel. Kuota 20 scan AI per akun per bulan (WIB); scan yang gagal tidak dihitung, dan isi manual selalu tersedia.
3. **Koreksi**: baris `low confidence` disorot, selisih total dihitung ulang secara deterministik.
4. **Bagi**: ketuk menu, lalu centang siapa saja yang memesannya; menu bersama mendapat badge `÷N`. Nama akunmu otomatis masuk sebagai yang bayar: bagianmu ikut dihitung supaya total pas, tapi tidak ditagih dan tidak dihitung di progres (tanpa nama akun, centang "Ini saya" saat menambah namamu). Grup tersimpan menambahkan peserta dengan satu ketukan, dan rekening utama mengisi tujuan transfer otomatis.
5. **Link tagihan** (`/b/[slug]`): rincian per orang, salin rekening/nominal, QRIS dengan nominal terisi (toggle ke QRIS asli), tombol "Saya Sudah Bayar" dengan bukti opsional, Open Graph untuk preview WhatsApp.
6. **Kelola** (`/b/[slug]/manage`): lewat token rahasia atau akun pemilik; konfirmasi lunas, pratinjau bukti, pengingat WA tiga nada, ringkasan grup.
7. **Dashboard**: riwayat struk dengan statistik dan filter (`/dashboard`), rekening & QRIS (`/dashboard/payments`), grup teman (`/dashboard/groups`), pengaturan, kuota, dan keluar (`/dashboard/settings`).

Semua nominal dihitung di `src/lib/split-calculator.ts` (Largest Remainder Method, integer Rupiah). Angka total dari AI tidak pernah dipakai.

## Struktur

```text
src/
  app/                 Halaman dan route handler (api/*, login, dashboard/*, b/[slug], b/[slug]/manage)
  components/ui/       Komponen dasar (Button, Card, Money, Notice, BottomSheet, Toast)
  components/bill/     Layar dan bagian alur tagihan; manage/ untuk halaman Host
  components/landing/  Landing page dan isinya
  components/auth/     Kartu login dan pesan saat login belum dikonfigurasi
  components/dashboard/ Shell, navigasi, riwayat, rekening, grup, pengaturan
  hooks/               State draf, scan struk, data halaman kelola
  lib/                 Logika murni: split-calculator, qris, bill-draft, bill-history, scan-quota, saved-presets
  lib/client/          Kode khusus browser: fetch API, klien auth, kompresi, decode QRIS, clipboard
  server/              Env lazy, R2, rate limit, token Host, slug
  server/auth/         Konfigurasi Better Auth, email link masuk, sesi
  server/bills/        Layanan dan repository tagihan
  server/account/      Rekening tersimpan, grup, pengaturan, dan kuota scan
  db/                  Skema Drizzle (termasuk tabel Better Auth) dan klien Neon
drizzle/               Migrasi SQL hasil drizzle-kit
```

## Deploy ke Cloudflare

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

Rate limit `/api/receipts/parse` (5 per menit per akun) dan `/api/uploads` (20 per menit per IP) dideklarasikan di bagian `ratelimits` di `wrangler.jsonc` dan ikut terpasang saat deploy. Angkanya berasal dari `src/server/rate-limit.ts`; ubah keduanya bersamaan, karena test memeriksa keduanya sama.
