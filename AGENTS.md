# AGENTS.md — Instruksi Kerja untuk Coding Agent (Antigravity)

Baca dokumen ini beserta `PRD.md` dan `docs/reference/BagiStrukMockup.jsx` secara menyeluruh sebelum menulis baris kode pertama.

## 1. Aturan Anti-Slop (Wajib)
Pelajari dan patuhi standar kualitas UI & kode dari repositori:
**https://github.com/miqdadbadjuber/anti-slop**

Prinsip spesifik yang tidak boleh dilanggar di proyek BagiStruk:
* **Modularisasi Mockup:** `docs/reference/BagiStrukMockup.jsx` adalah referensi visual & interaksi, **BUKAN** file produksi. Pecah menjadi komponen modular yang rapi (`components/bill/*`, `components/ui/*`, `hooks/*`) dan hapus seluruh *hardcoded demo state*.
* **Visual Disiplin:** Ikuti `docs/design-tokens.md`. Jangan menambahkan gradien generik, efek blur/glassmorphism, warna neon menyilaukan, atau emoji berlebihan pada label dan tombol.
* **Angka Sejajar:** Setiap nominal Rupiah wajib memakai `tabular-nums` (atau `font-mono tabular-nums`) agar rata vertikal.
* **Zero Silent Failure:** Tidak boleh ada `catch {}` kosong. Setiap proses jaringan (upload R2, parsing Sumopod, simpan Neon) harus menampilkan *loading state* yang jujur dan *error state* dengan tombol coba lagi atau jalur manual.
* **No AI Math:** Jangan pernah memakai kalkulasi total dari respons LLM. Selalu gunakan `src/lib/split-calculator.ts`.

## 2. Batasan Arsitektur
* **Runtime:** Cloudflare Workers (Edge-compatible). Hindari package Node.js murni yang tidak berjalan di Edge runtime.
* **Database:** Neon PostgreSQL + Drizzle ORM (`@neondatabase/serverless` HTTP driver). Gunakan `src/db/schema.ts` sebagai dasar.
* **Storage:** Cloudflare R2 menggunakan *Presigned URL* (upload langsung dari browser). Jangan mem-proxy file gambar mentah berulang kali melalui Worker jika tidak diperlukan.
* **AI Parsing:** Panggil Vision LLM langsung lewat endpoint OpenAI-compatible milik **Sumopod** (mengacu pada `src/lib/sumopod-parser.ts`). Jangan menambahkan LlamaParse atau OCR terpisah.
* **Kompresi Gambar:** Kompres di sisi browser dengan membatasi **lebar maksimal saja** (`maxWidth: 1200`), jangan mengecilkan tinggi agar *long screenshot* GoFood/GrabFood tetap tajam.
* **Arus Uang:** Jangan mengintegrasikan payment gateway untuk transaksi patungan antar-teman.

## 3. Rencana Eksekusi Bertahap
Kerjakan secara bertahap dan minta konfirmasi pengguna setelah setiap fase selesai:
1. **Phase 1 — Fondasi & Data:** Setup framework (Cloudflare Workers compatible), konfigurasi Tailwind + font (`Plus Jakarta Sans` / `Space Grotesk` + `JetBrains Mono`), migrasi skema Drizzle ke Neon, dan endpoint *Presigned URL* Cloudflare R2.
2. **Phase 2 — Core Engine:** Integrasi Sumopod Vision parser (`src/lib/sumopod-parser.ts`) + unit test `src/lib/split-calculator.ts` (uji *edge case* pembulatan Rp10.000 ÷ 3, diskon besar, item *unassigned*).
3. **Phase 3 — 4 Layar Utama & Public Link:** Implementasi modular 4 layar sesuai `docs/reference/BagiStrukMockup.jsx`, kompresi gambar *width-only*, QRIS statis->dinamis + fallback asli, Dynamic Open Graph `/b/[slug]`, dan pengingat WhatsApp (`wa.me`).
4. **Phase 4 — Verifikasi:** Uji di viewport mobile (`375px–430px`), pastikan tidak ada overflow horizontal, cek performa upload & parsing, serta audit ulang kepatuhan anti-slop.

## 4. Cara Kerja Sehari-hari
Fase 1 sampai 4 sudah selesai dan aplikasi sudah live. Bagian ini berlaku untuk pekerjaan lanjutan.

* **Mulai dari sini:** baca `PANDUAN.md` (kondisi proyek, env, checklist tes, ringkasan semua PR), `README.md`, dan `docs/design-tokens.md`.
* **Bahasa:** balas pengguna dalam Bahasa Indonesia. Untuk teks atau copy UI, beri beberapa pilihan dulu dan jangan ubah kode sebelum pengguna memilih.
* **Git:**
  * Kerjakan di branch fitur (`feat/…`, `fix/…`, `docs/…`, `chore/…`), jangan langsung di `main`.
  * Commit kecil dan atomik dengan Conventional Commits berbahasa Indonesia, mis. `feat(login): petunjuk folder Spam`.
  * Push, buka PR dengan deskripsi Bahasa Indonesia, tunggu CI (`gh pr checks --watch`), lalu merge dengan `gh pr merge <N> --merge --delete-branch`. Pakai `--merge`, jangan squash.
  * Setelah merge: `git checkout main && git pull && git fetch --prune`.
  * Setiap PR menambah satu baris di tabel "Ringkasan PR" (bagian 7) `PANDUAN.md`, di dalam PR yang sama. Perbarui juga paragraf status di atas kalau kondisi proyek berubah.
* **Verifikasi sebelum PR:** `npm run typecheck`, `npm run lint`, `npm test`, dan `npm run build`. Untuk perubahan UI, jalankan suite browser yang relevan di `e2e/` (lihat `e2e/README.md`) dan cek tampilan di lebar 375px.
* **Aturan kode tambahan:**
  * Env dibaca saat dipakai (lazy), jadi `npm run build` tetap jalan dengan `.env` kosong.
  * Angka contoh di ilustrasi pun dihitung lewat `calculateSplit`, tidak diketik.
  * Target sentuh minimal 44px.
  * `cn()` hanya menggabungkan class, jadi jangan kirim class yang saling bertentangan.
  * Proyek ini tidak memakai Prettier.
* **Rahasia:** jangan pernah mencetak isi `.env`; periksa nilainya hanya dari bentuknya (panjang, awalan). Pengguna mengisi secret sendiri di `.env` atau lewat `npx wrangler secret put`, bukan lewat chat.

## 5. Deploy Produksi
* Produksi: `https://bagistruk.my.id`, custom domain untuk Worker `bagistruk`. Deploy dilakukan manual, bukan otomatis setelah merge. Minta konfirmasi pengguna sebelum deploy.
* **Cek akun dulu.** Worker, domain, dan bucket R2 ada di satu akun Cloudflare. Jalankan `npx wrangler whoami` dan cocokkan Account ID dengan `R2_ACCOUNT_ID` di `.env` (bandingkan lewat skrip, jangan dicetak). Kalau berbeda, `npx wrangler logout` lalu `npx wrangler login` ke akun yang benar. Deploy pertama pernah masuk ke akun yang salah karena langkah ini dilewati.
* **Pindahkan `.env` selama build.** OpenNext membundel semua file `.env*` ke dalam Worker. Pindahkan `.env` ke luar folder repo, jalankan `npm run deploy`, lalu kembalikan `.env`, juga kalau deploy gagal.
* **Variabel:** nilai publik (`BETTER_AUTH_URL`, `PUBLIC_APP_URL`, `R2_BUCKET_NAME`) ada di `vars` pada `wrangler.jsonc`. Semua nilai lain adalah secret Worker. Jangan mengisi variabel lewat dashboard Cloudflare, karena `wrangler deploy` menimpanya.
* **Setelah deploy:** cek `/`, `/login`, dan `/opengraph-image` di domain produksi, dan catat "Total Upload". Batas Workers Free adalah 3 MiB setelah gzip; saat ini sekitar 2,76 MiB.
