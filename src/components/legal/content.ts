/**
 * Text of /privasi and /ketentuan. It describes what the code actually stores and where it
 * goes, so update it together with any change to the schema, the R2 lifecycle, or a provider.
 */

export const CONTACT_EMAIL = "halo@bagistruk.my.id";

/** Change whenever the wording below changes in substance. */
export const LEGAL_UPDATED_AT = "1 Januari 2027";

export type LegalBlock = string | { list: readonly string[] };

export type LegalSection = {
  id: string;
  title: string;
  blocks: readonly LegalBlock[];
};

export type LegalDocument = {
  title: string;
  description: string;
  summary: readonly string[];
  sections: readonly LegalSection[];
};

export const PRIVACY_POLICY: LegalDocument = {
  title: "Kebijakan Privasi",
  description:
    "Data apa yang disimpan BagiStruk, siapa yang bisa melihatnya, berapa lama disimpan, dan cara memintanya dihapus.",
  summary: [
    "Foto struk, gambar QRIS, dan bukti transfer dihapus otomatis 30 hari setelah diunggah.",
    "Siapa pun yang memegang link tagihan bisa melihat isinya, termasuk nama dan nomor rekening tujuan.",
    "Kami tidak menjual data, tidak memasang iklan, dan tidak memegang uang patungan.",
  ],
  sections: [
    {
      id: "data-yang-dikumpulkan",
      title: "Data yang kami kumpulkan",
      blocks: [
        "Dari kamu yang membuat tagihan (Host) dan masuk dengan akun:",
        {
          list: [
            "Nama, alamat email, dan foto profil dari akun Google, atau alamat email kalau kamu masuk lewat link email.",
            "Data sesi login: alamat IP dan jenis browser saat masuk, serta token dari Google yang dipakai untuk proses login.",
            "Isi tagihan: judul, nama tempat makan, daftar menu dan harganya, biaya dan diskon, serta nama teman yang kamu ketik.",
            "Tujuan pembayaran yang kamu isi: nama bank atau dompet digital, nomor rekening, nama pemilik, dan gambar atau isi QRIS.",
            "Rekening dan grup teman yang kamu simpan di dashboard, serta catatan waktu setiap scan untuk menghitung kuota bulanan.",
            "Foto struk atau screenshot pesanan yang kamu unggah.",
          ],
        },
        "Dari teman yang membuka link tagihan: teman tidak perlu membuat akun. Kami hanya menyimpan status bayarnya dan foto bukti transfer kalau dia mengunggahnya.",
        "Saat halaman dibuka, alamat IP dipakai sebentar untuk membatasi penyalahgunaan (rate limit) dan untuk pemeriksaan keamanan Cloudflare Turnstile di form login.",
      ],
    },
    {
      id: "cara-data-dipakai",
      title: "Cara data dipakai",
      blocks: [
        {
          list: [
            "Membaca foto struk menjadi daftar menu. Foto dikirim ke layanan AI untuk dibaca, lalu kamu memeriksa dan mengoreksi hasilnya sebelum tagihan dibagikan.",
            "Menghitung bagian tiap orang dan menampilkan halaman tagihan untuk teman.",
            "Mengirim link masuk ke email kamu, menjaga sesi login, dan menerapkan kuota scan.",
            "Mencegah penyalahgunaan dan menyelidiki gangguan teknis.",
          ],
        },
        "Kami tidak memakai data kamu untuk iklan, tidak menjualnya, dan tidak membuat profil pemasaran.",
      ],
    },
    {
      id: "siapa-yang-bisa-melihat",
      title: "Siapa yang bisa melihat tagihan",
      blocks: [
        "Setiap tagihan punya link acak. Siapa pun yang memegang link itu bisa melihat judul tagihan, rincian menu, nama semua orang di tagihan beserta bagian dan status bayarnya, serta tujuan transfer termasuk nomor rekening dan QRIS.",
        "Bagikan link hanya ke orang yang ikut patungan. Kalau link tersebar ke orang lain, hapus tagihannya dari dashboard.",
        "Hanya Host yang bisa mengubah tagihan dan mengonfirmasi pembayaran, lewat akunnya atau token kelola yang tersimpan di browser yang dipakai saat membuat tagihan.",
      ],
    },
    {
      id: "penyedia-layanan",
      title: "Penyedia layanan yang memproses data",
      blocks: [
        "BagiStruk berjalan di atas layanan pihak ketiga. Mereka memproses data hanya untuk menjalankan fungsi di bawah ini:",
        {
          list: [
            "Cloudflare: menjalankan aplikasi, menyimpan foto dan gambar (R2), dan pemeriksaan keamanan login (Turnstile).",
            "Neon: database tempat akun dan tagihan disimpan, di server wilayah Singapura.",
            "Sumopod, yang meneruskan ke model Gemini dari Google: membaca isi foto struk. Kami memakai model yang ditandai Sumopod sebagai zero data retention, yaitu tidak disimpan oleh penyedia model.",
            "Google: login dengan akun Google.",
            "Resend: mengirim email link masuk.",
          ],
        },
        "Sebagian penyedia ini menyimpan atau memproses data di luar Indonesia.",
      ],
    },
    {
      id: "penyimpanan-di-browser",
      title: "Cookie dan penyimpanan di browser",
      blocks: [
        "Kami memakai cookie untuk menjaga kamu tetap masuk, dan penyimpanan lokal browser untuk menyimpan token kelola tagihan serta draf tagihan yang belum selesai. Tidak ada cookie iklan atau pelacak pihak ketiga.",
      ],
    },
    {
      id: "lama-penyimpanan",
      title: "Berapa lama data disimpan",
      blocks: [
        {
          list: [
            "Foto struk, gambar QRIS di tagihan, dan bukti transfer: dihapus otomatis 30 hari setelah diunggah, atau lebih cepat saat Host menghapus tagihannya.",
            "Link tagihan aktif 30 hari. Setelah itu rinciannya masih bisa dibuka, tetapi pembayaran tidak bisa diklaim lagi.",
            "Rincian tagihan, rekening tersimpan, dan grup: disimpan sampai kamu menghapusnya dari dashboard, atau sampai akunmu dihapus.",
            "Akun: disimpan sampai kamu meminta penghapusan.",
          ],
        },
      ],
    },
    {
      id: "hak-kamu",
      title: "Hak kamu atas data",
      blocks: [
        "Kamu bisa menghapus tagihan, rekening, dan grup kapan saja dari dashboard. Untuk meminta salinan data, memperbaiki data, atau menghapus akun beserta seluruh isinya, kirim email dari alamat yang terdaftar di akunmu supaya kami bisa memastikan permintaan itu benar darimu.",
        "Teman yang namanya tercantum di tagihan bisa meminta Host mengubah atau menghapus tagihan itu, atau menghubungi kami langsung dengan menyertakan link tagihannya.",
      ],
    },
    {
      id: "keamanan",
      title: "Keamanan",
      blocks: [
        "Semua koneksi memakai HTTPS. Penyimpanan foto bersifat privat: gambar hanya bisa dibuka lewat link bertanda tangan yang berlaku sementara. Tidak ada sistem yang sepenuhnya kebal, jadi jangan menulis data yang tidak perlu, seperti PIN atau kata sandi, di judul tagihan atau nama teman.",
      ],
    },
    {
      id: "perubahan",
      title: "Perubahan kebijakan",
      blocks: [
        "Kalau kebijakan ini berubah, tanggal di bagian atas halaman ikut diperbarui. Untuk perubahan besar tentang cara data dipakai, kami memberi tahu lewat email akun.",
      ],
    },
  ],
};

export const TERMS_OF_SERVICE: LegalDocument = {
  title: "Ketentuan Layanan",
  description: "Aturan memakai BagiStruk: apa yang kami sediakan, tanggung jawab Host, dan batasannya.",
  summary: [
    "BagiStruk hanya membantu menghitung dan menagih. Uang ditransfer langsung antar-teman, tidak lewat kami.",
    "Hasil baca AI bisa keliru. Host wajib memeriksa rincian sebelum link dibagikan.",
    "Layanan gratis dengan kuota scan bulanan, dan disediakan apa adanya.",
  ],
  sections: [
    {
      id: "layanan",
      title: "Layanan yang kami sediakan",
      blocks: [
        "BagiStruk membantu membaca struk, membagi tagihan per menu, dan membuat link tagihan untuk dikirim ke teman. Dengan membuat akun atau memakai layanan, kamu menyetujui ketentuan ini dan Kebijakan Privasi.",
      ],
    },
    {
      id: "uang-patungan",
      title: "Uang patungan",
      blocks: [
        "BagiStruk bukan penyedia jasa pembayaran dan tidak pernah memegang uang. Transfer terjadi langsung dari teman ke rekening atau QRIS milik Host. Kami bukan pihak dalam utang-piutang antar-pengguna, dan tidak bisa membatalkan, mengembalikan, atau menjamin transfer apa pun.",
        "Status \"sudah bayar\" hanya catatan. Pastikan uangnya benar-benar masuk dengan mengecek mutasi rekeningmu sendiri.",
      ],
    },
    {
      id: "hasil-ai",
      title: "Hasil baca AI dan perhitungan",
      blocks: [
        "Daftar menu dibaca oleh AI dan bisa keliru, terutama pada foto yang buram, terpotong, atau miring. Host bertanggung jawab memeriksa dan mengoreksi rincian sebelum link dibagikan. Pembagian dihitung oleh aplikasi dari rincian yang sudah Host setujui.",
      ],
    },
    {
      id: "akun",
      title: "Akun",
      blocks: [
        "Jaga akses ke akun Google atau email yang kamu pakai untuk masuk. Kamu bertanggung jawab atas tagihan yang dibuat dari akunmu. Satu akun untuk satu orang.",
      ],
    },
    {
      id: "yang-dilarang",
      title: "Yang tidak boleh dilakukan",
      blocks: [
        {
          list: [
            "Menagih orang dengan cara menipu, atau memakai tagihan palsu untuk meminta uang.",
            "Mencantumkan rekening atau QRIS milik orang lain tanpa izin pemiliknya.",
            "Mengunggah gambar yang melanggar hukum atau hak orang lain.",
            "Mengakses layanan secara otomatis dalam jumlah besar, mengakali kuota, atau mengganggu sistem.",
          ],
        },
        "Kami dapat menghapus tagihan atau menangguhkan akun yang melanggar aturan ini.",
      ],
    },
    {
      id: "konten-kamu",
      title: "Konten milik kamu",
      blocks: [
        "Foto dan data yang kamu unggah tetap milikmu. Kamu mengizinkan kami menyimpan dan memprosesnya, termasuk lewat penyedia layanan yang disebut di Kebijakan Privasi, hanya untuk menjalankan BagiStruk.",
      ],
    },
    {
      id: "kuota",
      title: "Kuota dan perubahan layanan",
      blocks: [
        "Layanan saat ini gratis dengan batas scan AI per bulan, seperti yang tertera di halaman Pengaturan. Struk tetap bisa diisi manual saat kuota habis. Kami dapat mengubah kuota, fitur, atau menghentikan layanan, dan akan memberi tahu lebih dulu untuk perubahan yang memengaruhi data kamu.",
      ],
    },
    {
      id: "batas-tanggung-jawab",
      title: "Batas tanggung jawab",
      blocks: [
        "BagiStruk disediakan apa adanya, tanpa jaminan selalu tersedia atau bebas kesalahan. Sejauh diizinkan hukum, kami tidak bertanggung jawab atas kerugian akibat salah hitung yang tidak dikoreksi, transfer ke tujuan yang salah, atau sengketa antar-pengguna.",
      ],
    },
    {
      id: "hukum",
      title: "Hukum yang berlaku",
      blocks: [
        "Ketentuan ini tunduk pada hukum Republik Indonesia. Kalau ketentuan berubah, tanggal di bagian atas halaman ikut diperbarui, dan memakai layanan setelah itu berarti kamu menyetujui versi terbaru.",
      ],
    },
  ],
};
