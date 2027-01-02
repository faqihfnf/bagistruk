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

| `on-accent` | `#171717` | `text-on-accent` | Teks di atas isian terang yang tidak ikut berubah di mode gelap: tombol CTA oranye dan chip/avatar pastel peserta. |
| `scrim` | `#171717` (gelap: `#000000`) | `backdrop:bg-scrim/60` | Peredup halaman di belakang bottom sheet. |
| `danger` / `success` | `#991B1B` / `#065F46` | `text-danger` / `text-success` | Teks error di bawah kolom isian, baris voucher/diskon. Jangan memakai `text-red-*` atau `text-emerald-*` langsung. |

### Mode Gelap
Tema diatur lewat `data-theme` di `<html>` oleh skrip di `src/lib/theme.ts` sebelum halaman tampil (tanpa kedipan putih). Bawaannya **Otomatis** (ikut pengaturan HP); pilihan Terang/Gelap ada di Pengaturan dan disimpan per perangkat. Komponen tidak memakai kelas `dark:`: variabel token yang sama ditimpa di `globals.css`.

| Token | Gelap | Catatan |
| :--- | :--- | :--- |
| `canvas` / `surface` / `muted` | `#161513` / `#201F1C` / `#2C2A26` | |
| `ink` / `ink-soft` | `#F2EDE1` / `#B3AC9D` | Garis dan bayangan keras ikut `ink`, jadi ikut krem. |
| `paid` / `pending` / `unpaid` | `#1E5C3B` / `#6E560C` / `#72293A` | Versi tua; teks `ink` di atasnya minimal 4.5:1. |
| `info` / `active` | `#1F4B7D` / `#2A5A94` | |
| `cta` | `#FF6B35` (tetap) | Teksnya `on-accent`, bukan `ink`. |
| `danger` / `success` | `#FCA5A5` / `#86EFAC` | |

QR dan QRIS selalu hitam di atas putih (gambar PNG dengan latar putih sendiri) agar tetap bisa dipindai.

## 4. Border & Hard Shadow
* **Card Standard:** `border-2 border-neutral-900 rounded-xl shadow-[3px_3px_0px_0px_#171717]`
* **Card Subtle / Chip:** `border-2 border-neutral-900 rounded-lg shadow-[2px_2px_0px_0px_#171717]`
* **Button Interactive:**
  ```text
  border-2 border-neutral-900 rounded-xl shadow-[3px_3px_0px_0px_#171717]
  transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none
  ```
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
* **Hanya sekali, selesai di bawah 5 detik.** Contoh: intro kartu struk di hero landing (`animate-rise`, `animate-pop`, `animate-scan-once`) yang meniru urutan scan: garis menyapu, baris muncul bergantian, lalu total dan status teman. Tidak ada animasi berulang tanpa henti di luar loading state.
* **Tinggi elemen tetap** selama animasi (hanya opacity dan transform), jadi tata letak tidak bergeser.
* Dengan `prefers-reduced-motion`, elemen memakai `motion-reduce:animate-none` dan keadaan akhir langsung tampil.
