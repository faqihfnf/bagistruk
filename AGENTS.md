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
