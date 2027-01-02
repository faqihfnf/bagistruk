# Tes browser (e2e)

Playwright dijalankan terhadap build produksi (`next start`) dengan semua layanan luar diganti versi lokal, jadi tidak ada data, kredit, atau email sungguhan yang terpakai:

| Layanan asli | Pengganti lokal | Port |
| --- | --- | --- |
| Neon (HTTP SQL) | PGlite, memakai migrasi di `drizzle/` | 4545 |
| Sumopod Vision | Balasan struk contoh dari `lib/helpers.mjs` | 4545 |
| SMTP Sumopod | Server SMTP TLS, email tertangkap di `http://127.0.0.1:4466/emails` | 4465, 4466 |
| R2 (hapus objek) | Dicatat ke `.tmp/r2-deletes.log` | - |
| Turnstile | Kunci uji Cloudflare (selalu lolos) | - |

Aplikasi jalan di `http://localhost:3123`. `run.mjs` mengisi semua variabel env dengan nilai palsu, jadi isi `.env` milikmu tidak ikut terbaca.

## Persiapan (sekali)

```bash
cd e2e
npm install
npx playwright install chromium
```

Butuh `openssl` untuk sertifikat SMTP uji; Git for Windows sudah membawanya.

## Menjalankan

```bash
cd e2e
node run.mjs --build            # build ulang, lalu semua suite
node run.mjs                    # semua suite, memakai build yang ada
node run.mjs hero-auth loop     # suite tertentu
```

Port 3123, 4545, 4465, dan 4466 harus kosong. `npm run dev` di port 3000 boleh tetap jalan. Screenshot dan log server ada di `e2e/.tmp/`.

## Isi

- `suites/`: setiap cek mencetak `PASS` atau `FAIL`. Runner menganggap suite gagal kalau ada baris `FAIL` atau skripnya crash.
  - Landing: `e2e-landing`, `hero-auth`, `reveal`, `loop`, `hover-hero`, `nojs`, `footer`, `e2e-legal`
  - Login: `spam-hint`
  - Editor: `ux-editor-assign`, `loading-states`, `combobox` (pilihan bank), `account-confirm` (format rekening dan konfirmasi sebelum terbit)
  - Tagihan dan navigasi: `host-payer`, `brand-toast-nav`, `e2e-responsive`
- `lib/`: server tiruan (`mock-backend.mjs`, `smtp-mock.mjs`), `preload.mjs` yang membelokkan panggilan Neon dan R2 dari dalam Next, serta helper bersama (`signIn`, data struk contoh, QRIS contoh).

## Menulis suite baru

Taruh di `suites/`, impor `BASE` dan `OUT` dari `../lib/helpers.mjs`, dan cetak satu baris `PASS <nama cek>` atau `FAIL <nama cek> <detail>` per cek. Pakai email unik per jalan (misalnya dengan `Date.now()`), karena database PGlite hidup selama satu kali `run.mjs`.
