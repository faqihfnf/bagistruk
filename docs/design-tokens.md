# Design Tokens — BagiStruk (Refined / Soft Neobrutalism)

## 1. Filosofi Visual
Metafora **struk digital modern** dipadukan dengan **Soft Neobrutalism**: batas tegas, bayangan keras yang tipis (tidak berat di layar HP), latar kertas hangat, dan warna cerah terbatas hanya untuk status fungsional serta aksi utama.

## 2. Layout & Container
* **Frame responsif:** dirancang dari layar HP (375–430px) lalu melebar. Konten memakai kolom `max-w-5xl mx-auto` dengan `px-4 md:px-6`; mulai `lg` (1024px) alur scan, halaman tagihan, dan halaman kelola memakai dua kolom (konten utama + kolom ringkasan/aksi yang menempel saat scroll). Halaman berisi satu notice memakai `max-w-xl`.
* **Padding Horizontal:** `px-4` (`16px`)
* **Pemisah Struk:** `border-t-2 border-dashed border-neutral-300`

## 3. Palet Warna (Hex & Peran)

| Token | Hex | Tailwind Equivalent | Penggunaan |
| :--- | :--- | :--- | :--- |
| `bg-canvas` | `#FFFDF5` | `bg-[#FFFDF5]` | Latar utama halaman (krem kertas hangat) |
| `bg-surface` | `#FFFFFF` | `bg-white` | Kartu item, kartu tagihan, bottom sheet |
| `bg-muted` | `#F4EFE2` | `bg-[#F4EFE2]` | Area sekunder, input readonly, footer struk |
| `ink-primary` | `#171717` | `text-neutral-900` | Teks utama, seluruh border tegas (`border-neutral-900`) |
| `ink-secondary` | `#525252` | `text-neutral-600` | Label sekunder, catatan porsi, timestamp |
| `accent-cta` | `#FF6B35` | `bg-[#FF6B35]` | Tombol CTA utama (Scan Struk, Buat Link, Saya Sudah Bayar) |
| `status-paid` | `#86EFAC` | `bg-[#86EFAC]` | Badge `LUNAS`, tombol konfirmasi lunas |
| `status-pending` | `#FDE047` | `bg-[#FDE047]` | Badge `MENUNGGU`, banner peringatan selisih total, item `low confidence` |
| `status-unpaid` | `#FDA4AF` | `bg-[#FDA4AF]` | Badge `BELUM BAYAR`, tombol hapus / aksi destruktif |
| `accent-info` | `#93C5FD` | `bg-[#93C5FD]` | Tag sharing `÷N` |
| `active` | `#93C5FD` | `bg-active` | Menu, tab, segmen, dan langkah yang sedang aktif. Selalu dengan teks dan garis `ink`. |

| `on-accent` | `#171717` | `text-on-accent` | Teks di atas tombol CTA oranye dan chip/avatar pastel peserta. |
| `scrim` | `#171717` | `backdrop:bg-scrim/60` | Peredup halaman di belakang bottom sheet. |
| `danger` / `success` | `#991B1B` / `#065F46` | `text-danger` / `text-success` | Teks error di bawah kolom isian, baris voucher/diskon. Jangan memakai `text-red-*` atau `text-emerald-*` langsung. |

## 4. Border & Hard Shadow
* **Card Standard:** `border-2 border-neutral-900 rounded-xl shadow-[3px_3px_0px_0px_#171717]`
* **Card Subtle / Chip:** `border-2 border-neutral-900 rounded-lg shadow-[2px_2px_0px_0px_#171717]`
* **Button Interactive:**
  ```text
  border-2 border-ink rounded-xl shadow-hard transition-[translate,box-shadow] duration-100
  hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-none   (juga saat active)
  ```
  Tombol berbayangan "tenggelam" ke bayangannya saat di-hover atau ditekan, seperti diklik. Hover Tailwind v4 hanya aktif di perangkat bermouse, jadi tidak nyangkut di HP. Tombol nonaktif tidak bergerak (`not-disabled:not-aria-disabled:`, berlaku untuk `<button>` maupun `<a>`). Pakai `buttonClasses()` dari `components/ui/button.tsx`, jangan menulis ulang kelasnya.
* **Active State:** Menu, tab, segmen, dan langkah aktif memakai latar `bg-active` (biru) dengan teks dan garis `ink`, plus bayangan `shadow-hard-sm` kalau elemennya berbingkai. Jangan memakai latar hitam untuk status aktif; hitam hanya untuk teks, garis, dan bayangan.

## 5. Tipografi
* **Display / Heading:** `Space Grotesk` atau `Plus Jakarta Sans` (weight `700`–`800`, tracking `-0.02em`)
* **Body / UI Label:** `Plus Jakarta Sans` (weight `500`–`600`)
* **Nominal Rupiah (Wajib):** `JetBrains Mono` atau `Space Mono` dengan `font-mono tabular-nums` agar seluruh deretan angka lurus vertikal.

## 6. Avatar Chip Palette (Peserta)
Gunakan warna pastel tegas dengan teks gelap `#171717` (kontras tinggi):
`#FDE047`, `#86EFAC`, `#93C5FD`, `#FDA4AF`, `#FDBA74`, `#D8B4FE`, `#5EEAD4`

## 7. Loading State
* **Tanpa spinner.** Konten yang sedang dimuat memakai skeleton (`Skeleton`/`SkeletonGroup` di `src/components/ui/skeleton.tsx`): balok `bg-ink/10` yang berdenyut, berbentuk seperti konten aslinya, dengan teks `sr-only` untuk pembaca layar.
* **Tombol yang sedang bekerja** tetap menampilkan `loadingLabel` (misal "Menyimpan...") yang berdenyut, dengan `aria-busy`.
* **Pembacaan struk oleh AI** memakai animasi garis scan oranye (`animate-receipt-scan`) di atas foto struk, atau struk gambar sebelum foto siap.
* Semua animasi berhenti dengan `prefers-reduced-motion`.

## 8. Animasi Dekoratif
* **Struk hero berulang selama halaman dibuka, tapi tahu diri.** Struk memerankan judulnya: tercetak (`animate-print`), garis scan menyapu (`animate-scan-once`) dan tiap baris berkedip saat terbaca (`animate-scan-hit`), inisial pemesan muncul per menu (`animate-pop`), lalu bagian masing-masing, link tagihan, dan status teman yang berubah. Cerita selesai sekitar 7 detik, keadaan akhirnya ditahan sampai detik ke-10,5, lalu struk terangkat (`animate-receipt-out`) dan struk baru tercetak. Perulangan menunggu selama struk tidak terlihat di layar, tab tersembunyi, atau kursor berada di atas struk (supaya bisa dibaca). Animasi lain di luar loading state tetap sekali saja.
* **Angka di ilustrasi tetap dihitung**, tidak diketik: total dan bagian tiap orang di struk hero berasal dari `calculateSplit`.
* **Muncul saat di-scroll:** section landing di bawah hero memakai `Reveal` (`components/landing/reveal.tsx`): naik 24px dan memudar masuk sekali saat pertama terlihat, dengan kartu dalam satu baris muncul bergantian (selang 90ms). Elemen yang sudah terlihat saat halaman dimuat, tautan `#section`, reduced motion, dan browser tanpa JavaScript tidak disembunyikan sama sekali.
* **Tinggi elemen tetap** selama animasi (hanya opacity, transform, clip-path, dan warna latar), jadi tata letak tidak bergeser.
* Dengan `prefers-reduced-motion`, elemen memakai `motion-reduce:animate-none`, keadaan akhir (termasuk status teman) langsung tampil dan tidak berulang.

## 9. Gambar Share & Email
* **Gambar Open Graph** (1200×630) dibuat dengan `ImageResponse`: `src/app/opengraph-image.tsx` untuk landing dan semua halaman tanpa gambar sendiri, serta `src/app/b/[slug]/opengraph-image.tsx` untuk tagihan. Warna, logo, dan gaya nominal diambil dari `components/og/og-brand.tsx`. Font Plus Jakarta Sans dan JetBrains Mono ada di `public/fonts` (lisensi OFL di folder yang sama) dan dimuat sebagai aset statis lewat `server/og-fonts.ts`, jadi tidak menambah ukuran Worker. Kalau font gagal dimuat, gambar tetap jadi dengan font bawaan dan alasannya tercatat di log.
* **Isi gambar landing** memakai data contoh yang sama dengan struk hero (`components/landing/hero-sample.ts`), jadi total dan bagian tiap orang juga berasal dari `calculateSplit`.
* **Email link masuk** (`server/auth/magic-link-email.ts`) memakai tabel dan style inline, karena kebanyakan aplikasi email mengabaikan `<style>`. Logo memakai PNG `/apple-icon` (aplikasi email tidak menampilkan SVG). Bayangan dan sudut membulat boleh hilang di aplikasi tertentu; tata letaknya tetap terbaca tanpa keduanya.
