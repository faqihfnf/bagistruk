# BagiStruk

Foto struk restoran atau screenshot GoFood/GrabFood/ShopeeFood, bagi per menu ke teman, lalu kirim satu link tagihan lewat WhatsApp. Teman membuka link tanpa daftar akun, melihat rincian bagiannya, dan transfer langsung ke rekening atau QRIS Host. Tidak ada payment gateway.

Spesifikasi produk ada di [PRD.md](PRD.md), aturan kerja di [AGENTS.md](AGENTS.md), dan token visual di [docs/design-tokens.md](docs/design-tokens.md).

## Stack

| Bagian | Pilihan |
| :--- | :--- |
| Framework | Next.js 16 (App Router, TypeScript, Tailwind CSS v4) |
| Runtime | Cloudflare Workers via `@opennextjs/cloudflare` |
| Database | Neon PostgreSQL + Drizzle ORM (`@neondatabase/serverless` HTTP driver) |
| Penyimpanan gambar | Cloudflare R2, bucket privat, presigned URL (`aws4fetch`) |
| Baca struk | Sumopod Vision (endpoint OpenAI-compatible) + validasi Zod |
| QRIS | `jsqr` (baca), `qrcode` (render), parser EMVCo + CRC16 sendiri |
| Test | Vitest |

## Menjalankan

Butuh Node.js 22 atau lebih baru.

```bash
npm install
cp .env.example .env      # isi nilainya, lihat BESOK_PAGI.md
npm run db:migrate        # terapkan drizzle/0000_init.sql ke Neon
npm run dev               # http://localhost:3000
```

`npm run build`, `npm run typecheck`, dan `npm test` tetap berjalan walau `.env` kosong. Variabel lingkungan dibaca secara lazy saat request; endpoint yang butuh kredensial membalas `503 ENV_MISSING` beserta nama variabel yang kurang, dan halaman menampilkan pesan yang sama.

| Script | Fungsi |
| :--- | :--- |
| `npm run dev` / `build` / `start` | Next.js biasa |
| `npm run lint` · `typecheck` · `test` | ESLint, `next typegen && tsc --noEmit`, Vitest |
| `npm run preview` | Build OpenNext lalu jalankan Worker lokal di `workerd` |
| `npm run deploy` | Build OpenNext lalu deploy ke Cloudflare |
| `npm run db:generate` | Buat migrasi dari `src/db/schema.ts` (offline) |
| `npm run db:migrate` / `db:push` / `db:studio` | Perintah drizzle-kit yang butuh `DATABASE_URL` |

## Alur

1. **Scan** (`/`): foto dikompres di browser dengan membatasi lebar saja (maks. 1200 px, WebP 0.8), lalu upload ke R2 dan parsing Sumopod berjalan paralel.
2. **Koreksi**: baris `low confidence` disorot, selisih total dihitung ulang secara deterministik.
3. **Bagi**: ketuk orang, lalu ketuk menu; menu bersama mendapat badge `÷N`. Tujuan transfer dan QRIS opsional.
4. **Link tagihan** (`/b/[slug]`): rincian per orang, salin rekening/nominal, QRIS dengan nominal terisi (toggle ke QRIS asli), tombol "Saya Sudah Bayar" dengan bukti opsional, Open Graph untuk preview WhatsApp.
5. **Kelola** (`/b/[slug]/manage`): khusus Host lewat token rahasia; konfirmasi lunas, pratinjau bukti, pengingat WA tiga nada, ringkasan grup.

Semua nominal dihitung di `src/lib/split-calculator.ts` (Largest Remainder Method, integer Rupiah). Angka total dari AI tidak pernah dipakai.

## Struktur

```text
src/
  app/                 Halaman dan route handler (api/*, b/[slug], b/[slug]/manage)
  components/ui/       Komponen dasar (Button, Card, Money, Notice, BottomSheet, Toast)
  components/bill/     Layar dan bagian alur tagihan; manage/ untuk halaman Host
  hooks/               State draf, scan struk, data halaman kelola
  lib/                 Logika murni: split-calculator, qris, bill-draft, bill-view, money
  lib/client/          Kode khusus browser: fetch API, kompresi, decode QRIS, clipboard
  server/              Env lazy, R2, rate limit, token Host, slug, dan layanan tagihan
  db/                  Skema Drizzle dan klien Neon
drizzle/               Migrasi SQL hasil drizzle-kit
```

## Deploy ke Cloudflare

Isi secret di Worker, bukan di `.env`, karena OpenNext ikut membundel file `.env*` ke dalam Worker saat build:

```bash
npx wrangler login
npx wrangler secret put DATABASE_URL
npx wrangler secret put R2_ACCOUNT_ID
npx wrangler secret put R2_ACCESS_KEY_ID
npx wrangler secret put R2_SECRET_ACCESS_KEY
npx wrangler secret put SUMOPOD_API_KEY
npm run deploy
```

`R2_BUCKET_NAME` wajib diisi juga, cukup sebagai variabel biasa (bukan secret) di dashboard Worker. `SUMOPOD_BASE_URL` dan `SUMOPOD_VISION_MODEL` punya nilai default di kode, dan `PUBLIC_APP_URL` boleh kosong. Nilai di Worker selalu menang atas nilai dari `.env` yang ikut terbundel.

Rate limit per IP untuk `/api/receipts/parse` (5 per menit) dan `/api/uploads` (20 per menit) dideklarasikan di bagian `ratelimits` di `wrangler.jsonc` dan ikut terpasang saat deploy. Angkanya berasal dari `src/server/rate-limit.ts`; ubah keduanya bersamaan, karena test memeriksa keduanya sama.
