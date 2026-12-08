// Static editorial content for the demo instance — a fictional agency,
// "BPSDM Kota Arunika". Kept apart from seed.ts so the generator stays readable.
import type { Page, Question } from "@/types/portofolio-c";

export const PAGES: Omit<Page, "updatedAt">[] = [
  {
    slug: "sambutan",
    judul: "Sambutan Kepala Badan",
    metaDescription: "Sambutan Kepala BPSDM Kota Arunika.",
    status: "published",
    konten: [
      "Selamat datang di portal resmi Badan Pengembangan Sumber Daya Manusia Kota Arunika. Portal ini kami bangun agar informasi lembaga, layanan, dan kesempatan belajar dapat diakses dari satu tempat — kapan pun dan dari mana pun.",
      "Pengembangan kompetensi aparatur tidak lagi harus menunggu kelas tatap muka. Melalui Arunika Belajar, ASN dan masyarakat dapat mengikuti pelatihan daring, webinar, dan memperoleh e-sertifikat yang dapat diverifikasi secara terbuka.",
      "Kami mengundang Bapak dan Ibu sekalian untuk memanfaatkan portal ini, memberi masukan, dan tumbuh bersama demi pelayanan publik yang lebih baik.",
    ],
  },
  {
    slug: "profil",
    judul: "Profil Lembaga",
    metaDescription: "Sejarah, dasar hukum, serta tugas dan fungsi BPSDM Kota Arunika.",
    status: "published",
    konten: [
      "## Sejarah",
      "BPSDM Kota Arunika dibentuk pada 2016 sebagai penggabungan Kantor Pendidikan dan Pelatihan serta Bidang Pengembangan Karier. Sejak 2021, lembaga ini mengelola seluruh program pengembangan kompetensi aparatur di lingkungan Pemerintah Kota Arunika, dan sejak 2024 membuka pelatihan tematik bagi masyarakat umum.",
      "## Dasar Hukum",
      "- Undang-Undang Nomor 20 Tahun 2023 tentang Aparatur Sipil Negara",
      "- Peraturan Pemerintah Nomor 17 Tahun 2020 tentang Manajemen PNS",
      "- Peraturan Wali Kota Arunika Nomor 41 Tahun 2022 tentang Kedudukan, Susunan Organisasi, Tugas dan Fungsi BPSDM",
      "## Tugas dan Fungsi",
      "BPSDM melaksanakan fungsi penunjang urusan pemerintahan di bidang pengembangan sumber daya manusia, meliputi:",
      "- Perumusan kebijakan teknis pengembangan kompetensi aparatur",
      "- Penyelenggaraan pelatihan klasikal, daring, dan pembelajaran terintegrasi",
      "- Penilaian kompetensi dan pemetaan talenta",
      "- Sertifikasi dan pencatatan jam pelajaran (JP) ASN",
    ],
  },
  {
    slug: "visi-misi",
    judul: "Visi & Misi",
    metaDescription: "Visi dan misi BPSDM Kota Arunika.",
    status: "published",
    konten: [
      "## Visi",
      "> Aparatur Kota Arunika yang kompeten, adaptif, dan melayani sepenuh hati.",
      "## Misi",
      "- Menyediakan pembelajaran yang mudah diakses oleh seluruh ASN dan masyarakat",
      "- Mengembangkan kurikulum berbasis kebutuhan jabatan dan data kinerja",
      "- Menjamin mutu dan keterlacakan sertifikasi pelatihan",
      "- Membangun budaya belajar sepanjang hayat di lingkungan pemerintah kota",
    ],
  },
  {
    slug: "struktur",
    judul: "Struktur Organisasi",
    metaDescription: "Struktur organisasi dan daftar pejabat BPSDM Kota Arunika.",
    status: "published",
    konten: [
      "BPSDM dipimpin oleh seorang Kepala Badan yang dibantu Sekretaris serta tiga bidang teknis. Bagan di bawah ini menunjukkan susunan jabatan struktural yang berlaku sejak Januari 2026.",
    ],
  },
];

export const READING_INTRO = [
  "## Mengapa literasi digital penting bagi ASN",
  "Hampir semua layanan publik kini bersentuhan dengan teknologi: pendaftaran daring, surat elektronik, aplikasi kepegawaian, hingga kanal pengaduan. Literasi digital bukan lagi keterampilan tambahan, melainkan bagian dari kompetensi dasar aparatur.",
  "Literasi digital mencakup empat pilar: kecakapan digital, etika digital, budaya digital, dan keamanan digital. Keempatnya saling terkait — kecakapan tanpa etika bisa merugikan, sementara etika tanpa kecakapan membuat layanan lambat.",
  "> Tujuan modul ini: Anda mampu menjelaskan empat pilar literasi digital dan mengenali contohnya dalam pekerjaan sehari-hari.",
  "## Empat pilar dalam praktik",
  "- Kecakapan digital: mengelola dokumen bersama, memakai tanda tangan elektronik, dan mencari informasi resmi secara efisien.",
  "- Etika digital: menjaga kesantunan di kanal publik, menghormati hak cipta, dan tidak menyebarkan data warga.",
  "- Budaya digital: menjadikan data sebagai dasar keputusan dan terbuka pada cara kerja kolaboratif.",
  "- Keamanan digital: memakai kata sandi kuat, mengaktifkan verifikasi dua langkah, dan waspada terhadap phishing.",
  "## Studi kasus singkat",
  "Seorang petugas kelurahan menerima pesan berantai berisi tautan 'pembaruan data NIK'. Tanpa memeriksa sumber, ia meneruskan pesan ke grup warga. Dalam satu jam, belasan warga memasukkan data pribadi ke situs palsu.",
  "Kasus ini memperlihatkan bagaimana satu keputusan kecil di ruang digital berdampak luas. Petugas yang memiliki literasi digital akan memeriksa domain tautan, mengonfirmasi ke kanal resmi, dan memperingatkan warga — bukan meneruskannya.",
  "## Rangkuman",
  "Literasi digital adalah kombinasi keterampilan dan sikap. Pada modul berikutnya kita akan memperdalam pilar keamanan digital, karena di sanalah risiko terbesar bagi data warga berada.",
];

export const READING_SECURITY = [
  "## Ancaman yang paling sering dihadapi",
  "Sebagian besar insiden keamanan di instansi pemerintah tidak berawal dari serangan canggih, melainkan dari kebiasaan sehari-hari: kata sandi yang dipakai ulang, perangkat yang tidak dikunci, dan tautan yang diklik tanpa diperiksa.",
  "- Phishing: pesan yang menyamar sebagai pihak resmi untuk mencuri kredensial.",
  "- Malware: perangkat lunak berbahaya yang masuk melalui lampiran atau aplikasi tidak resmi.",
  "- Kebocoran data: dokumen berisi data pribadi yang dibagikan ke kanal yang salah.",
  "## Kebiasaan aman",
  "Gunakan pengelola kata sandi, aktifkan verifikasi dua langkah pada akun kedinasan, dan kunci layar setiap meninggalkan meja. Simpan dokumen di penyimpanan resmi instansi, bukan di akun pribadi.",
  "> Ingat: kata sandi kuat minimal 8 karakter dengan huruf besar, huruf kecil, dan angka — dan tidak pernah dipakai di dua layanan berbeda.",
  "## Melindungi data warga",
  "UU Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi mewajibkan pengendali data menjaga kerahasiaan dan menggunakan data sesuai tujuan. Tampilkan NIK dalam bentuk termasking, batasi akses hanya untuk yang berkepentingan, dan catat setiap akses ke data sensitif.",
];

export const READING_ETHICS = [
  "## Etika bermedia sosial bagi ASN",
  "ASN tetap terikat kode etik saat beraktivitas di media sosial, termasuk di akun pribadi. Unggahan yang bersifat SARA, ujaran kebencian, atau dukungan politik praktis dapat berujung pada sanksi disiplin.",
  "- Pisahkan opini pribadi dari pernyataan resmi instansi.",
  "- Jangan mengunggah dokumen internal atau data warga.",
  "- Verifikasi informasi sebelum membagikan — saring sebelum sharing.",
  "## Menjawab warga di kanal publik",
  "Balas dengan bahasa yang santun dan jelas, arahkan ke kanal resmi bila menyangkut data pribadi, dan jangan berdebat di kolom komentar. Satu balasan yang tenang lebih efektif daripada sepuluh balasan yang emosional.",
];

export function genericReading(title: string): string[] {
  return [
    `## Gambaran umum`,
    `Materi ini membahas konsep inti ${title.toLowerCase()} dan bagaimana penerapannya di unit kerja Anda. Bacalah sampai akhir, lalu tandai selesai untuk membuka materi berikutnya.`,
    `Setiap konsep disertai contoh dari lingkungan Pemerintah Kota Arunika agar mudah dihubungkan dengan pekerjaan sehari-hari.`,
    `## Poin penting`,
    `- Pahami tujuan dan ruang lingkup sebelum menerapkan prosedur.`,
    `- Libatkan pemangku kepentingan sejak tahap perencanaan.`,
    `- Dokumentasikan keputusan agar dapat ditelusuri dan dievaluasi.`,
    `> Catatan: gunakan templat resmi yang tersedia di laman unduhan internal.`,
    `## Penutup`,
    `Di materi berikutnya Anda akan melihat contoh penerapan dan menguji pemahaman melalui kuis singkat.`,
  ];
}

type Q = Omit<Question, "id" | "aktif">;

export const QUESTIONS: Q[] = [
  // Literasi Digital
  { tipe: "pg", kategori: "Literasi Digital", kesulitan: "mudah", bobot: 1, pertanyaan: "Manakah yang BUKAN termasuk empat pilar literasi digital?", opsi: ["Kecakapan digital", "Etika digital", "Pemasaran digital", "Keamanan digital"], kunci: 2, pembahasan: "Empat pilar literasi digital adalah kecakapan, etika, budaya, dan keamanan digital." },
  { tipe: "pg", kategori: "Literasi Digital", kesulitan: "sedang", bobot: 2, pertanyaan: "Petugas menerima pesan berantai berisi tautan pembaruan NIK. Tindakan yang paling tepat adalah…", opsi: ["Meneruskan ke grup warga agar cepat", "Memeriksa sumber dan mengonfirmasi ke kanal resmi", "Mengisi data sendiri untuk mencoba", "Mengabaikan tanpa memberi tahu siapa pun"], kunci: 1, pembahasan: "Selalu verifikasi sumber dan peringatkan warga bila tautan terindikasi palsu." },
  { tipe: "bs", kategori: "Literasi Digital", kesulitan: "mudah", bobot: 1, pertanyaan: "Budaya digital berarti menjadikan data sebagai dasar pengambilan keputusan.", opsi: ["Benar", "Salah"], kunci: 0 },
  { tipe: "pg", kategori: "Literasi Digital", kesulitan: "mudah", bobot: 1, pertanyaan: "Contoh kecakapan digital dalam pekerjaan ASN adalah…", opsi: ["Memakai tanda tangan elektronik", "Mencetak semua surel", "Menyimpan kata sandi di kertas", "Membagikan dokumen lewat akun pribadi"], kunci: 0 },
  // Keamanan Informasi
  { tipe: "pg", kategori: "Keamanan Informasi", kesulitan: "mudah", bobot: 1, pertanyaan: "Phishing adalah…", opsi: ["Teknik mencadangkan data", "Pesan palsu untuk mencuri kredensial", "Jenis antivirus", "Protokol jaringan"], kunci: 1, pembahasan: "Phishing menyamar sebagai pihak tepercaya untuk mencuri data login." },
  { tipe: "pg", kategori: "Keamanan Informasi", kesulitan: "sedang", bobot: 2, pertanyaan: "Kata sandi berikut yang memenuhi syarat minimal adalah…", opsi: ["arunika2026", "ARUNIKA", "Arunika2026", "12345678"], kunci: 2, pembahasan: "Minimal 8 karakter dengan huruf besar, huruf kecil, dan angka." },
  { tipe: "bs", kategori: "Keamanan Informasi", kesulitan: "mudah", bobot: 1, pertanyaan: "Memakai kata sandi yang sama di beberapa layanan tergolong kebiasaan aman.", opsi: ["Benar", "Salah"], kunci: 1 },
  { tipe: "pg", kategori: "Keamanan Informasi", kesulitan: "sulit", bobot: 3, pertanyaan: "Menurut UU 27/2022, NIK warga sebaiknya ditampilkan di layar petugas dalam bentuk…", opsi: ["Lengkap agar mudah dicek", "Termasking, mis. 3201********0001", "Dihapus seluruhnya", "Dalam huruf kapital"], kunci: 1, pembahasan: "Penyamaran (masking) meminimalkan paparan data pribadi." },
  { tipe: "pg", kategori: "Keamanan Informasi", kesulitan: "sedang", bobot: 2, pertanyaan: "Lampiran surel dari pengirim tak dikenal bernama 'Rekap_Gaji.exe' sebaiknya…", opsi: ["Dibuka untuk memastikan isinya", "Diteruskan ke bagian keuangan", "Tidak dibuka dan dilaporkan ke tim TI", "Disimpan ke flashdisk"], kunci: 2 },
  // Etika Digital
  { tipe: "pg", kategori: "Etika Digital", kesulitan: "mudah", bobot: 1, pertanyaan: "Prinsip 'saring sebelum sharing' berarti…", opsi: ["Membagikan setelah memverifikasi kebenaran informasi", "Hanya membagikan ke teman dekat", "Membagikan secepat mungkin", "Menghapus semua pesan"], kunci: 0 },
  { tipe: "bs", kategori: "Etika Digital", kesulitan: "mudah", bobot: 1, pertanyaan: "ASN boleh mengunggah dokumen internal di akun pribadi selama akunnya dikunci.", opsi: ["Benar", "Salah"], kunci: 1 },
  { tipe: "pg", kategori: "Etika Digital", kesulitan: "sedang", bobot: 2, pertanyaan: "Warga mengeluh dengan kasar di kolom komentar akun resmi. Respons terbaik adalah…", opsi: ["Membalas dengan nada yang sama", "Menghapus komentar dan memblokir", "Membalas santun dan mengarahkan ke kanal pengaduan", "Membiarkan tanpa respons"], kunci: 2 },
  { tipe: "pg", kategori: "Etika Digital", kesulitan: "sedang", bobot: 2, pertanyaan: "Unggahan berikut yang berpotensi melanggar kode etik ASN adalah…", opsi: ["Foto kegiatan bakti sosial", "Dukungan terbuka kepada calon kepala daerah", "Ucapan hari besar keagamaan", "Info jadwal layanan"], kunci: 1 },
];

/** Generic bank questions for the other courses (4 per category). */
export function genericQuestions(kategori: string): Q[] {
  return [
    { tipe: "pg", kategori, kesulitan: "mudah", bobot: 1, pertanyaan: `Langkah pertama yang tepat dalam penerapan ${kategori.toLowerCase()} adalah…`, opsi: ["Menetapkan tujuan dan ruang lingkup", "Langsung membeli perangkat", "Menunggu instruksi lisan", "Menyalin unit kerja lain"], kunci: 0 },
    { tipe: "bs", kategori, kesulitan: "mudah", bobot: 1, pertanyaan: `Dokumentasi keputusan penting dalam ${kategori.toLowerCase()} agar dapat ditelusuri.`, opsi: ["Benar", "Salah"], kunci: 0 },
    { tipe: "pg", kategori, kesulitan: "sedang", bobot: 2, pertanyaan: `Pihak yang sebaiknya dilibatkan sejak awal adalah…`, opsi: ["Hanya pimpinan", "Pemangku kepentingan terkait", "Vendor saja", "Tidak perlu siapa pun"], kunci: 1 },
    { tipe: "pg", kategori, kesulitan: "sulit", bobot: 3, pertanyaan: `Indikator keberhasilan yang paling baik adalah yang…`, opsi: ["Sulit diukur", "Terukur dan terkait tujuan", "Ditentukan setelah program selesai", "Sama untuk semua unit"], kunci: 1 },
  ];
}

export const FIRST_NAMES = [
  "Agus", "Ayu", "Bayu", "Citra", "Dewi", "Eko", "Fajar", "Gita", "Hadi", "Indah", "Joko", "Kurnia",
  "Lestari", "Made", "Nur", "Oki", "Putri", "Rahmat", "Sinta", "Taufik", "Utami", "Wahyu", "Yuni", "Zainal",
  "Arief", "Bunga", "Dian", "Fitri", "Galih", "Hana", "Irfan", "Kartika", "Lukman", "Maya", "Nanda", "Rizky",
];

export const LAST_NAMES = [
  "Santoso", "Wijaya", "Purnama", "Hidayat", "Lestari", "Saputra", "Rahmawati", "Nugroho", "Siregar",
  "Permata", "Kusuma", "Halim", "Firmansyah", "Anggraini", "Pratiwi", "Setiawan", "Maharani", "Syahputra",
];
