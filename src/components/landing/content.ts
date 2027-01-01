import { MAX_PARTICIPANTS } from "@/lib/bill-draft";
import { SCAN_QUOTA_PER_MONTH } from "@/lib/scan-quota";

export const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Unggah foto struk atau long screenshot",
    body: "Foto struk kasir atau tangkapan layar panjang GoFood, GrabFood, ShopeeFood. Menu, ongkir, dan voucher terbaca otomatis, lalu kamu cek sebelum lanjut.",
  },
  {
    step: "02",
    title: "Ketuk menu, centang siapa yang pesan",
    body: "Tulis nama teman yang ikut, lalu ketuk tiap menu dan centang pemesannya. Menu yang dimakan bareng dibagi rata otomatis.",
  },
  {
    step: "03",
    title: "Kirim satu link ke grup WhatsApp",
    body: "Teman membuka link, melihat bagiannya sendiri, menyalin rekening atau scan QRIS bernominal, lalu menandai sudah bayar.",
  },
] as const;

export const FEATURES = [
  {
    badge: "AI Vision",
    tone: "bg-info",
    title: "Paham harga coret dan voucher online",
    body: "Harga asli yang dicoret promo diabaikan. Ongkir, biaya layanan, dan voucher dipisahkan dari daftar menu.",
  },
  {
    badge: "Hitungan pasti",
    tone: "bg-paid",
    title: "Pembagian proporsional, total selalu pas",
    body: "Pajak, service, dan diskon dibagi sesuai porsi masing-masing. Sisa pembulatan dibagikan ulang, jadi jumlah semua bagian sama persis dengan total struk.",
  },
  {
    badge: "Langsung",
    tone: "bg-pending",
    title: "Transfer langsung ke rekening dan QRIS kamu",
    body: "Uang patungan tidak lewat BagiStruk dan tidak dipotong biaya. Teman menyalin nomor rekening atau scan QRIS dengan nominal bagiannya.",
  },
] as const;

export const USE_CASES = [
  {
    icon: "office",
    title: "Makan siang kantor",
    body: "Satu orang bayar di kasir. PPN dan service charge ikut terbagi sesuai porsi makan tiap orang.",
  },
  {
    icon: "home",
    title: "Pesan online bareng di kos",
    body: "Long screenshot GoFood, GrabFood, atau ShopeeFood terbaca. Ongkir dan voucher dibagi proporsional.",
  },
  {
    icon: "party",
    title: "Nongkrong dan ulang tahun",
    body: "Camilan yang dimakan bareng cukup ditandai untuk beberapa orang, otomatis dibagi rata.",
  },
  {
    icon: "repeat",
    title: "Patungan rutin",
    body: "Simpan grup teman dan rekeningmu sekali. Tagihan berikutnya tinggal pilih grup, rekening terisi sendiri.",
  },
] as const;

export const FAQ = [
  {
    question: "Apakah teman yang ditagih harus daftar akun atau instal aplikasi?",
    answer:
      "Tidak. Teman cukup membuka link dari grup WhatsApp di browser HP, melihat rincian menunya, lalu transfer.",
  },
  {
    question: "Apakah uang patungan lewat rekening BagiStruk?",
    answer:
      "Tidak. Teman mentransfer langsung ke rekening atau QRIS pribadimu, jadi tidak ada potongan admin dan tidak ada jeda pencairan.",
  },
  {
    question: "Bisa membaca long screenshot dari GoFood, GrabFood, atau ShopeeFood?",
    answer:
      "Bisa. Gambar hanya dikecilkan lebarnya di browser supaya tulisan kecil tetap tajam, lalu Vision AI memisahkan harga coret, ongkir, biaya layanan, dan voucher.",
  },
  {
    question: "Apakah BagiStruk gratis? Ada batasnya?",
    answer:
      `Gratis. Setiap akun mendapat ${SCAN_QUOTA_PER_MONTH} kali scan AI per bulan (kembali penuh tiap tanggal 1), sedangkan isi menu manual tidak dibatasi. Satu struk bisa dibagi sampai ${MAX_PARTICIPANTS} orang.`,
  },
  {
    question: "Berapa lama data tagihan disimpan?",
    answer:
      "Link tagihan aktif 30 hari. Setelah itu rincian masih bisa dibuka, tetapi foto struk, QRIS, dan bukti transfer dihapus otomatis.",
  },
] as const;
