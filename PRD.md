# PRD: BagiStruk (MVP v1.0)

## 1. Ringkasan Produk
**BagiStruk** adalah aplikasi web *mobile-first* untuk membagi tagihan makan bersama dan pesanan makanan *online* (GoFood, GrabFood, ShopeeFood) secara cepat, transparan, dan anti-canggung.

### Proposisi Nilai Utama
1. Membaca foto struk restoran maupun *long screenshot* pesanan *food delivery* (termasuk harga coret dan promo bertingkat) dalam sekali pindai (*single-hop Vision LLM*).
2. Pembagian pajak, *service charge*, ongkir, dan diskon dilakukan secara proporsional atau merata dengan validasi matematika deterministik di TypeScript (bukan hitungan AI).
3. Teman yang ditagih cukup membuka tautan publik dari WhatsApp **tanpa daftar akun dan tanpa instal aplikasi**.

### Prinsip Arus Uang (Kritis)
* **Uang Patungan (Teman -> Host):** Ditransfer langsung dari Teman ke rekening atau QRIS pribadi Host. **TIDAK melewati payment gateway** di aplikasi untuk menghindari kompleksitas regulasi penampungan dana, biaya admin, dan urusan *settlement/refund*.
* **Uang Monetisasi (Pengguna -> Aplikasi):** Hanya dicadangkan untuk Fase 2+ (paket Pro / *pay-per-trip* / kuota *scan* via Midtrans).

---

## 2. Target Pengguna & Aktor
1. **Host (Penalang Tagihan):** Orang yang membayar tagihan terlebih dahulu, memindai struk, membagi item, lalu membagikan tautan ke grup chat. Di MVP, Host dapat langsung memakai aplikasi **tanpa wajib login** (akses edit dijaga melalui `host_secret_token` yang disimpan di `localStorage` dan URL kelola khusus).
2. **Peserta / Teman (Pembayar):** Orang yang membuka tautan publik (`/b/[slug]`) melalui *in-app browser* WhatsApp di ponsel untuk mengecek rincian nominalnya, menyalin rekening/memindai QRIS, dan menandai sudah bayar.

---

## 3. Tech Stack & Infrastruktur

| Lapisan | Teknologi | Catatan Implementasi |
| :--- | :--- | :--- |
| **Frontend & API** | Next.js (App Router via `@opennextjs/cloudflare`) **atau** Vite + React + Hono | Deploy ke **Cloudflare Workers**. Pastikan ukuran bundle ringan dan seluruh handler kompatibel dengan Edge runtime. |
| **Database** | **Neon PostgreSQL** + **Drizzle ORM** | Gunakan driver `@neondatabase/serverless` (HTTP mode) agar *cold start* minimal di Cloudflare Workers. |
| **Object Storage** | **Cloudflare R2** | Upload gambar langsung dari browser via *Presigned URL*. Wajib pasang *Object Lifecycle Rule* untuk menghapus gambar otomatis setelah 30 hari. |
| **AI Vision / Parsing** | **Sumopod** (OpenAI-compatible endpoint) | **Tanpa LlamaParse.** Kirim gambar langsung ke model Vision (misal Gemini Flash / GPT-4o-mini) dengan *Structured JSON Output* + validasi **Zod**. |
| **Utilitas Client** | `browser-image-compression`, `jsqr`, `qrcode` | Kompresi lebar-saja di client; baca/render QRIS di browser. |
| **Styling** | Tailwind CSS (Refined / Soft Neobrutalism) | Responsif: dirancang mobile-first, lalu dua kolom di desktop (`max-w-5xl`). |

---

## 4. Ruang Lingkup MVP vs Non-Goals

### Termasuk MVP (v1.0)
* Upload foto struk restoran, *long screenshot* GoFood/GrabFood/ShopeeFood, atau input manual.
* Ekstraksi otomatis item, biaya tambahan, diskon, dan *grand total* lewat Vision LLM di Sumopod.
* Layar koreksi cepat dengan indikator selisih hitung otomatis dan *bottom sheet* "Lihat Struk Asli".
* Pembagian item dengan pola **Tap Orang -> Tap Menu** termasuk dukungan *item sharing* (`÷2`, `÷3`, dst.).
* Input rekening/e-wallet pribadi Host dan unggah gambar QRIS pribadi (plus konversi QRIS statis ke dinamis opsional dengan fallback aman ke QRIS asli).
* Tautan publik tagihan (`/b/[slug]`) dengan *Dynamic Open Graph* agar *preview* WhatsApp menampilkan judul acara dan total tagihan.
* Konfirmasi pembayaran mandiri oleh teman ("Saya Sudah Bayar" + lampiran bukti transfer opsional ke R2) dan kontrol status oleh Host (`UNPAID`, `PENDING`, `PAID`).
* Generator pesan & tombol Pengingat WhatsApp (`wa.me`) dengan pilihan nada bicara (Formal, Santai, Bercanda).

### Di Luar Ruang Lingkup MVP (Fase 2+)
* Login wajib / manajemen akun kompleks.
* Payment gateway untuk menampung atau meneruskan uang patungan.
* Mode *Multi-bill / Trip Expense* (1 tautan berisi banyak struk) dan *Simplify Debts*.
* Integrasi WhatsApp Business API berbayar.
* Pembelian paket Pro / kredit via Midtrans.

---

## 5. Alur Pengguna & Spesifikasi 4 Layar Utama

### Layar 1: Upload & Scan (Host)
* Input judul acara (opsional, otomatis terisi dari `merchant_name` jika kosong), area unggah foto/screenshot, dan tombol alternatif **"Input Manual"**.
* **Kompresi Client:** Batasi **lebar maksimal saja** (`maxWidth: 1200px`, kualitas `0.8`, format WebP/JPEG). **Dilarang** membatasi tinggi (*height*) agar *long screenshot* GoFood/GrabFood tidak pecah.
* **Eksekusi Paralel:** Upload gambar ke Cloudflare R2 via *Presigned URL* berjalan bersamaan dengan pengiriman gambar ke endpoint AI parsing Sumopod.

### Layar 2: Koreksi Struk & Validasi Hitung (Host)
* Menampilkan daftar item (`name`, `qty`, `unit_price`, `line_total`), daftar biaya (`fees`), daftar diskon (`discounts`), dan `receipt_grand_total`.
* Item dengan `confidence: "low"` dari AI diberi sorotan kuning agar Host langsung memeriksa baris tersebut.
* **Tombol "Lihat Struk Asli":** Membuka *bottom sheet* berisi gambar asli dari R2 (bisa di-*zoom*) agar Host dapat mencocokkan angka tanpa bolak-balik ke galeri HP.
* **Validasi Deterministik:** Menghitung ulang `computed_total = sum(items) + sum(fees) - sum(discounts)` di TypeScript. Jika berbeda dari `receipt_grand_total`, tampilkan banner peringatan warna *amber* beserta nominal selisihnya.

### Layar 3: Pembagian Item & Info Pembayaran (Host)
* **Pola Interaksi:** Deretan *chip* peserta menempel (*sticky*) di bagian atas layar (plus tombol `+ Orang`). Host mengetuk satu nama peserta, lalu mengetuk item yang dipesan orang tersebut.
* Jika satu item dipilih untuk >1 orang, tampilkan badge `÷N` dan bagi harganya merata di antara peserta terkait.
* Tandai item yang belum di-*assign* ke siapa pun sebelum menerbitkan tautan.
* Form tujuan transfer Host: Bank/E-wallet, Nomor Rekening, Atas Nama, dan unggah gambar QRIS pribadi (opsional).

### Layar 4A: Halaman Tagihan Publik — Mode Teman (`/b/[slug]`)
* *Above the fold* langsung menampilkan judul acara, nama *merchant*, total keseluruhan, dan daftar peserta beserta nominal masing-masing.
* Mengetuk nama sendiri membuka rincian transparan: daftar item pribadi (termasuk porsi *sharing*), porsi biaya tambahan, porsi diskon, dan total akhir.
* **Kartu Tujuan Transfer:** Info rekening + 2 tombol salin satu klik (**Salin No. Rek** tanpa spasi/strip, dan **Salin Nominal** angka bulat) + QRIS jika tersedia.
* **QRIS Statis -> Dinamis (Progressive Enhancement):** Saat Host mengunggah QRIS, `jsqr` membaca *payload* EMVCo statis. Di halaman teman, aplikasi menyisipkan tag nominal peserta dan menghitung ulang *checksum* CRC16 untuk merender QR baru. **Wajib** sediakan toggle *"Tampilkan QRIS Asli"* sebagai cadangan.
* Tombol aksi utama **"Saya Sudah Bayar"** (dengan opsi unggah foto bukti transfer ke R2) yang mengubah status menjadi `PENDING`.

### Layar 4B: Halaman Kontrol Host (`/b/[slug]/manage`)
* Diakses menggunakan `host_secret_token` (disimpan otomatis di browser Host dan bisa disalin sebagai tautan kelola pribadi).
* Menampilkan daftar semua peserta, status (`UNPAID`, `PENDING`, `PAID`), progres total uang terkumpul, dan pratinjau bukti transfer.
* Host dapat mengonfirmasi (`PAID`) atau mengembalikan status ke `UNPAID` jika mutasi belum masuk.
* Tombol **"Salin Ringkasan Grup"** untuk menempel rekap rapi ke grup WhatsApp.
* Tombol **"Ingatkan via WA"** per peserta yang belum lunas, membuka `https://wa.me/...` dengan pilihan nada (*Formal*, *Santai*, *Bercanda*) berisi nominal tepat dan link langsung ke tagihan.

---

## 6. Spesifikasi AI Parsing (Sumopod Vision)
Lihat implementasi siap pakai di `src/lib/sumopod-parser.ts`.

### Aturan Prompting Wajib
* Model hanya mengekstrak angka mentah dalam **integer Rupiah bulat** tanpa simbol `Rp` atau pemisah ribuan.
* Khusus *screenshot* GoFood/GrabFood/ShopeeFood: **abaikan harga coret (*strikethrough*)**, gunakan harga efektif yang ditagihkan, pisahkan voucher/diskon ke `discounts`, dan pisahkan ongkir/biaya layanan/pajak ke `fees`.
* Tandai `confidence: "low"` bila teks buram atau angka meragukan.
* Validasi output wajib menggunakan **Zod** sebelum masuk ke UI atau database Neon.

---

## 7. Aturan Matematika & Pembulatan (Deterministik)
Lihat implementasi siap pakai di `src/lib/split-calculator.ts`.

1. Seluruh nominal uang disimpan dan dihitung sebagai **integer (Rupiah bulat)**.
2. **Rekonsiliasi Per Komponen (Largest Remainder Method / Hamilton Method):**
   * Alokasikan total subtotal item ter-assign (`assignedItemsSubtotal`), total biaya (`totalFees`), dan total diskon (`totalDiscounts`) menggunakan *Largest Remainder Method*.
   * Karena `sum(itemSubtotal_i) === assignedItemsSubtotal`, `sum(feeShare_i) === totalFees`, dan `sum(discountShare_i) === totalDiscounts`, maka:
     * Rincian pada kartu tiap teman (`subtotal + biaya - diskon`) **selalu persis sama** dengan nominal totalnya (tidak ada selisih aneh Rp1 di tampilan rincian).
     * Total gabungan seluruh teman **selalu persis sama** dengan `computedGrandTotal` tagihan (saat semua item sudah di-*assign*).

---

## 8. Skema Database (Neon + Drizzle ORM)
Lihat skema siap pakai di `src/db/schema.ts`.
* `bills`
* `bill_items`
* `bill_adjustments` (`FEE` | `DISCOUNT`, `PROPORTIONAL` | `EQUAL`)
* `participants` (`UNPAID` | `PENDING` | `PAID`)
* `item_assignments` (`bill_item_id`, `participant_id`, `share_weight`)

---

## 9. Design System & Anti-Slop Guardrails

### A. Referensi Visual Utama
* **Mockup Referensi:** `docs/reference/BagiStrukMockup.jsx`
* **Token Desain:** `docs/design-tokens.md`
* **Gaya:** *Refined / Soft Neobrutalism* dengan metafora struk digital modern.

### B. Aturan Anti-Slop (Wajib)
* **Referensi Standar:** Agent wajib membaca dan menerapkan panduan dari **`https://github.com/miqdadbadjuber/anti-slop`** sebelum menulis kode UI maupun logika aplikasi.
* **UI Anti-Slop:** Dilarang menambahkan gradien ungu/biru generik, *glassmorphism*, kartu seragam tanpa hierarki, animasi *bounce* berlebihan, *copywriting* klise ala AI, atau menumpuk emoji di setiap judul/tombol. Prioritaskan ruang napas, kontras tegas, dan angka sejajar (`tabular-nums`).
* **Code Anti-Slop:** Dilarang melakukan *over-engineering*, menyisakan data *hardcoded/dummy* di kode produksi, menulis komentar kode yang sekadar mengulang nama fungsi, atau menelan *error* (`empty catch`). Semua *edge case* (gambar gagal dibaca, koneksi lambat di in-app browser WA, total tidak cocok) wajib memiliki *error state* yang jelas dan dapat dipulihkan pengguna.

---

## 10. Kriteria Penerimaan (Acceptance Criteria MVP)
1. Upload *long screenshot* GoFood/GrabFood (tinggi >2500px) dari HP berhasil dikompresi tanpa merusak keterbacaan teks, diunggah ke R2, dan diparsing Sumopod dalam <10 detik.
2. Item dengan harga coret terbaca menggunakan harga akhir yang benar; diskon dan biaya tambahan muncul di bagian terpisah.
3. Pembagian item Rp10.000 untuk 3 orang menghasilkan total gabungan persis Rp10.000 tanpa selisih 1 Rupiah pun, dan rincian tiap peserta konsisten dengan totalnya.
4. Tautan `/b/[slug]` yang dibagikan ke WhatsApp menampilkan *Open Graph preview* judul acara serta total tagihan, dan berjalan mulus di *in-app browser* Android/iOS tanpa login.
5. Tombol "Salin No. Rek", "Salin Nominal", "Saya Sudah Bayar", dan "Ingatkan via WA" berfungsi penuh tanpa payment gateway.
