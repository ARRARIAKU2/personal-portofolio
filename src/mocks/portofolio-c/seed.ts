// Seed generator. Every timestamp is relative to `now`, so the demo always has
// one webinar live, upcoming deadlines, and recent activity whenever it loads.
import type {
  AuditLog,
  Certificate,
  Course,
  CourseBatch,
  Enrollment,
  LearningActivity,
  Material,
  MaterialProgress,
  Module,
  Notification,
  PortalState,
  Question,
  QuizAttempt,
  User,
  Webinar,
  WebinarRegistration,
} from "@/types/portofolio-c";
import { activeMaterials, certificateNumber, seededShuffle } from "@/lib/portofolio-c/rules";
import { wibDayKey } from "@/lib/portofolio-c/format";
import {
  FIRST_NAMES,
  LAST_NAMES,
  PAGES,
  QUESTIONS,
  READING_ETHICS,
  READING_INTRO,
  READING_SECURITY,
  genericQuestions,
  genericReading,
} from "./content";

export const STATE_VERSION = 4;
export const KODE_INSTANSI = "BPSDM-ARN";

/** Demo credentials surfaced on the login page. */
export const DEMO_ACCOUNTS = [
  { label: "Peserta ASN", email: "rina.kartika@arunika.go.id", password: "Belajar123", role: "user" as const },
  { label: "Peserta baru (profil belum lengkap)", email: "dimas.pratama@surel.id", password: "Belajar123", role: "user" as const },
  { label: "Admin Konten", email: "sari.wulandari@arunika.go.id", password: "Admin1234", role: "admin_konten" as const },
  { label: "Super Admin", email: "hendra.gunawan@arunika.go.id", password: "Admin1234", role: "super_admin" as const },
];
/** Fixed TOTP code accepted for every admin in the demo. */
export const DEMO_TOTP = "246810";

export const DEMO_CERT_TOKENS = {
  valid: "Q7mK2pX9vR4tL8wN3bH6jC5yDafGEsAz",
  revoked: "Zr8NqT4hWk2mPc6vYx9bJd3sLf7gHa5e",
};

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seed(now: number = Date.now()): PortalState {
  const r = rng(20261123);
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)]!;
  const iso = (ms: number) => new Date(ms).toISOString();
  const ago = (days: number, hours = 0, mins = 0) => iso(now - days * 864e5 - hours * 36e5 - mins * 6e4);
  const ahead = (days: number, hours = 0) => iso(now + days * 864e5 + hours * 36e5);
  /** A WIB wall-clock time `dayOffset` days from today. */
  const atWib = (dayOffset: number, hour: number, minute = 0) => {
    const day = wibDayKey(now + dayOffset * 864e5);
    return new Date(`${day}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+07:00`).toISOString();
  };
  const year = new Date(now).getUTCFullYear();

  // -------------------------------------------------------------- Instansi
  const instansi = [
    "Dinas Kesehatan",
    "Dinas Pendidikan",
    "Dinas Komunikasi dan Informatika",
    "Badan Perencanaan Pembangunan Daerah",
    "Badan Pengelolaan Keuangan dan Aset Daerah",
    "Dinas Kependudukan dan Pencatatan Sipil",
    "Kecamatan Arunika Barat",
    "RSUD Arunika",
    "Masyarakat Umum",
  ].map((nama, i) => ({ id: `ins-${i + 1}`, nama }));

  // ----------------------------------------------------------------- Users
  const baseUser = (u: Partial<User> & Pick<User, "id" | "nama" | "email">): User => ({
    password: "Belajar123",
    role: "user",
    status: "active",
    twoFactorEnabled: false,
    createdAt: ago(120),
    failedLogins: 0,
    loginHistory: [],
    notifEmailOpsional: true,
    ...u,
  });

  const users: User[] = [
    baseUser({
      id: "u-rina",
      nama: "Rina Kartikasari",
      email: "rina.kartika@arunika.go.id",
      kategori: "asn",
      nip: "198903122015032004",
      instansiId: "ins-1",
      noHp: "081234567890",
      jabatan: "Analis Kebijakan Ahli Muda",
      profilLengkapAt: ago(110),
      createdAt: ago(110),
      lastLoginAt: ago(1, 2),
      loginHistory: [
        { at: ago(1, 2), perangkat: "Chrome · Windows", ip: "103.21.*.*" },
        { at: ago(3, 5), perangkat: "Safari · iPhone", ip: "114.124.*.*" },
        { at: ago(6, 1), perangkat: "Chrome · Windows", ip: "103.21.*.*" },
      ],
    }),
    baseUser({
      id: "u-dimas",
      nama: "Dimas Pratama",
      email: "dimas.pratama@surel.id",
      createdAt: ago(2),
      lastLoginAt: ago(2),
    }),
    baseUser({
      id: "u-sari",
      nama: "Sari Wulandari",
      email: "sari.wulandari@arunika.go.id",
      password: "Admin1234",
      role: "admin_konten",
      kategori: "asn",
      nip: "198707062010012003",
      instansiId: "ins-3",
      jabatan: "Pengelola Diklat",
      profilLengkapAt: ago(300),
      twoFactorEnabled: true,
      createdAt: ago(300),
      lastLoginAt: ago(0, 3),
    }),
    baseUser({
      id: "u-hendra",
      nama: "Hendra Gunawan",
      email: "hendra.gunawan@arunika.go.id",
      password: "Admin1234",
      role: "super_admin",
      kategori: "asn",
      nip: "198011222005011002",
      instansiId: "ins-3",
      jabatan: "Pranata Komputer Ahli Madya",
      profilLengkapAt: ago(400),
      twoFactorEnabled: true,
      createdAt: ago(400),
      lastLoginAt: ago(0, 1),
    }),
  ];

  // Generated learners for the admin dashboards.
  for (let i = 0; i < 46; i++) {
    const first = FIRST_NAMES[i % FIRST_NAMES.length]!;
    const last = LAST_NAMES[(i * 7) % LAST_NAMES.length]!;
    const asn = r() > 0.25;
    const created = Math.floor(r() * 84);
    users.push(
      baseUser({
        id: `u-gen-${i + 1}`,
        nama: `${first} ${last}`,
        email: `${first}.${last}${i}`.toLowerCase() + (asn ? "@arunika.go.id" : "@surel.id"),
        kategori: asn ? "asn" : "non_asn",
        nip: asn ? `19${80 + (i % 19)}0${(i % 9) + 1}1${i % 10}20${10 + (i % 15)}0${(i % 2) + 1}10${String(i).padStart(2, "0")}`.slice(0, 18) : undefined,
        instansiId: asn ? instansi[i % 8]!.id : "ins-9",
        noHp: `08${String(1200000000 + i * 7919).slice(0, 10)}`,
        profilLengkapAt: ago(created),
        createdAt: ago(created),
        lastLoginAt: ago(Math.floor(r() * 20)),
        status: i === 7 ? "inactive" : "active",
        deletionRequest: i === 11 ? { status: "pending", alasan: "Sudah pindah domisili, tidak lagi memakai layanan.", at: ago(1) } : undefined,
      }),
    );
  }

  // ------------------------------------------------------------- Questions
  const questions: Question[] = [];
  const addQuestions = (qs: typeof QUESTIONS) =>
    qs.map((q) => {
      const item: Question = { ...q, id: `q-${questions.length + 1}`, aktif: true };
      questions.push(item);
      return item.id;
    });
  const qLit = addQuestions(QUESTIONS.filter((q) => q.kategori === "Literasi Digital"));
  const qSec = addQuestions(QUESTIONS.filter((q) => q.kategori === "Keamanan Informasi"));
  const qEth = addQuestions(QUESTIONS.filter((q) => q.kategori === "Etika Digital"));

  // ------------------------------------------------------------- Courses
  const courseDefs: Omit<Course, "id" | "createdAt" | "status">[] = [
    {
      kode: "LIT-DIG",
      slug: "literasi-digital-untuk-asn",
      judul: "Literasi Digital untuk ASN",
      kategori: "Transformasi Digital",
      level: "Dasar",
      deskripsi: "Kuasai empat pilar literasi digital — kecakapan, etika, budaya, dan keamanan — lewat studi kasus dari layanan publik sehari-hari.",
      tujuan: [
        "Menjelaskan empat pilar literasi digital",
        "Mengenali dan mencegah phishing serta kebocoran data warga",
        "Menerapkan etika bermedia sosial sesuai kode etik ASN",
      ],
      jp: 12,
      unggulan: true,
      hue: 168,
    },
    {
      kode: "LAY-PRIMA",
      slug: "pelayanan-publik-prima",
      judul: "Pelayanan Publik Prima",
      kategori: "Pelayanan Publik",
      level: "Dasar",
      deskripsi: "Standar pelayanan, budaya melayani, dan penanganan pengaduan yang menempatkan warga sebagai pusat layanan.",
      tujuan: ["Menyusun standar pelayanan", "Menangani pengaduan dengan empati", "Mengukur kepuasan masyarakat"],
      jp: 10,
      unggulan: true,
      hue: 28,
    },
    {
      kode: "SPBE-DSR",
      slug: "pengantar-spbe",
      judul: "Pengantar Sistem Pemerintahan Berbasis Elektronik",
      kategori: "Transformasi Digital",
      level: "Menengah",
      deskripsi: "Arsitektur SPBE, tata kelola data, dan interoperabilitas layanan antarinstansi untuk ASN pengelola layanan digital.",
      tujuan: ["Memahami domain arsitektur SPBE", "Memetakan layanan ke proses bisnis", "Menyusun rencana interoperabilitas"],
      jp: 16,
      unggulan: true,
      hue: 212,
    },
    {
      kode: "DATA-KEB",
      slug: "data-untuk-kebijakan",
      judul: "Data untuk Perumusan Kebijakan",
      kategori: "Manajemen & Kebijakan",
      level: "Menengah",
      deskripsi: "Dari pengumpulan hingga visualisasi: gunakan data untuk merumuskan, memantau, dan mengevaluasi kebijakan daerah.",
      tujuan: ["Merumuskan pertanyaan kebijakan berbasis data", "Membaca indikator kinerja", "Menyajikan data untuk pimpinan"],
      jp: 14,
      unggulan: true,
      hue: 262,
    },
    {
      kode: "ANJAB",
      slug: "analisis-jabatan-dan-beban-kerja",
      judul: "Analisis Jabatan dan Beban Kerja",
      kategori: "Manajemen & Kebijakan",
      level: "Lanjut",
      deskripsi: "Teknik analisis jabatan, perhitungan beban kerja, dan penyusunan peta jabatan untuk pengelola kepegawaian.",
      tujuan: ["Menyusun informasi jabatan", "Menghitung beban kerja", "Menyusun peta jabatan"],
      jp: 20,
      unggulan: false,
      hue: 340,
    },
    {
      kode: "PDP",
      slug: "pelindungan-data-pribadi",
      judul: "Pelindungan Data Pribadi di Layanan Publik",
      kategori: "Pelayanan Publik",
      level: "Dasar",
      deskripsi: "Prinsip UU 27/2022 dan praktik aman mengelola data warga: minimisasi, masking, dan pencatatan akses.",
      tujuan: ["Menjelaskan prinsip pelindungan data pribadi", "Menerapkan masking dan pembatasan akses", "Menangani permintaan subjek data"],
      jp: 8,
      unggulan: false,
      hue: 128,
    },
  ];
  const courses: Course[] = courseDefs.map((c, i) => ({ ...c, id: `c-${i + 1}`, status: "published", createdAt: ago(200 - i * 20) }));

  let matSeq = 0;
  const mat = (m: Omit<Material, "id" | "aktif">): Material => ({ ...m, id: `m-${++matSeq}`, aktif: true });
  const quiz = (jenis: "pre" | "post" | "modul", ids: string[], over: Partial<Material["quiz"]> = {}): Material["quiz"] => ({
    jenis,
    waktuMenit: jenis === "pre" ? 10 : 15,
    maksPercobaan: jenis === "pre" ? 1 : 3,
    questionIds: ids,
    acakSoal: true,
    acakOpsi: true,
    remedialAktif: jenis !== "pre",
    cooldownJam: 24,
    siklusRemedial: 2,
    tampilPembahasan: true,
    ...over,
  });

  const litModules = (prefix: string): Module[] => [
    {
      id: `${prefix}-mod-1`,
      judul: "Pengantar Literasi Digital",
      deskripsi: "Empat pilar literasi digital dan relevansinya bagi pelayanan publik.",
      materials: [
        mat({ tipe: "quiz", judul: "Pre-test", estimasiMenit: 10, quiz: quiz("pre", [qLit[0]!, qSec[0]!, qEth[0]!, qLit[2]!]) }),
        mat({ tipe: "reading", judul: "Empat Pilar Literasi Digital", estimasiMenit: 6, reading: { format: "rich", blocks: READING_INTRO } }),
        mat({
          tipe: "video",
          judul: "Literasi Digital di Meja Layanan",
          estimasiMenit: 4,
          video: { sumber: "youtube", durasiDetik: 240, ambang: 90, subtitle: true, bab: [{ at: 0, judul: "Pembuka" }, { at: 60, judul: "Kasus meja layanan" }, { at: 150, judul: "Apa yang seharusnya dilakukan" }, { at: 210, judul: "Rangkuman" }] },
        }),
      ],
    },
    {
      id: `${prefix}-mod-2`,
      judul: "Keamanan Informasi",
      deskripsi: "Phishing, kata sandi, dan pelindungan data warga.",
      materials: [
        mat({ tipe: "reading", judul: "Kebiasaan Aman di Ruang Digital", estimasiMenit: 5, reading: { format: "rich", blocks: READING_SECURITY } }),
        mat({
          tipe: "video",
          judul: "Mengenali Pesan Phishing",
          estimasiMenit: 3,
          video: { sumber: "upload", durasiDetik: 180, ambang: 90, subtitle: true, bab: [{ at: 0, judul: "Ciri pesan palsu" }, { at: 90, judul: "Memeriksa domain" }, { at: 140, judul: "Melapor" }] },
        }),
        mat({ tipe: "quiz", judul: "Kuis Modul: Keamanan Informasi", estimasiMenit: 15, quiz: quiz("modul", qSec) }),
      ],
    },
    {
      id: `${prefix}-mod-3`,
      judul: "Etika Bermedia",
      deskripsi: "Kode etik ASN di media sosial dan kanal publik.",
      materials: [
        mat({ tipe: "reading", judul: "Etika Bermedia Sosial bagi ASN", estimasiMenit: 4, reading: { format: "rich", blocks: READING_ETHICS } }),
        mat({ tipe: "quiz", judul: "Post-test", estimasiMenit: 15, quiz: quiz("post", [...qLit, ...qSec.slice(0, 3), ...qEth]) }),
      ],
    },
  ];

  const genericModules = (prefix: string, course: Course): Module[] => {
    const qs = addQuestions(genericQuestions(course.kategori === "Pelayanan Publik" ? `${course.judul}` : course.judul));
    return [
      {
        id: `${prefix}-mod-1`,
        judul: "Konsep Dasar",
        deskripsi: `Landasan ${course.judul.toLowerCase()}.`,
        materials: [
          mat({ tipe: "reading", judul: `Pengantar ${course.judul}`, estimasiMenit: 5, reading: { format: "rich", blocks: genericReading(course.judul) } }),
          mat({ tipe: "video", judul: "Penjelasan Narasumber", estimasiMenit: 3, video: { sumber: "youtube", durasiDetik: 200, ambang: 90, subtitle: false, bab: [{ at: 0, judul: "Pembuka" }, { at: 100, judul: "Inti materi" }] } }),
        ],
      },
      {
        id: `${prefix}-mod-2`,
        judul: "Penerapan di Unit Kerja",
        deskripsi: "Contoh dan latihan penerapan.",
        materials: [
          mat({ tipe: "reading", judul: "Studi Kasus Pemerintah Kota Arunika", estimasiMenit: 5, reading: { format: "pdf", blocks: genericReading("studi kasus"), pdfHalaman: 6 } }),
          mat({ tipe: "quiz", judul: "Post-test", estimasiMenit: 15, quiz: quiz("post", qs) }),
        ],
      },
    ];
  };

  const batches: CourseBatch[] = [];
  courses.forEach((course, i) => {
    const isLit = course.kode === "LIT-DIG";
    if (isLit) {
      batches.push({
        id: `b-${course.id}-1`,
        courseId: course.id,
        versi: 1,
        label: `Angkatan 1 · ${year}`,
        status: "closed",
        modeUrutan: "berurutan",
        kkm: 70,
        target: "semua",
        approvalEnroll: false,
        batasHari: 60,
        wajibEvaluasi: true,
        certTemplateId: "t-1",
        modules: litModules("b1"),
      });
    }
    batches.push({
      id: `b-${course.id}-${isLit ? 2 : 1}`,
      courseId: course.id,
      versi: isLit ? 2 : 1,
      label: `Angkatan ${isLit ? 2 : 1} · ${year}`,
      status: "open",
      modeUrutan: course.kode === "ANJAB" ? "bebas" : "berurutan",
      kkm: 70,
      target: course.kode === "SPBE-DSR" ? "asn" : "semua",
      approvalEnroll: course.kode === "LAY-PRIMA" || course.kode === "ANJAB",
      daftarMulai: ago(40),
      daftarSelesai: ahead(30 + i * 5),
      batasHari: course.kode === "DATA-KEB" ? 30 : 45,
      kuota: course.kode === "ANJAB" ? 60 : undefined,
      wajibEvaluasi: isLit,
      certTemplateId: i % 2 === 0 ? "t-1" : "t-2",
      modules: isLit ? litModules("b2") : genericModules(`b${course.id}`, course),
    });
  });

  // --------------------------------------------- Enrollments & progress
  const enrollments: Enrollment[] = [];
  const progress: MaterialProgress[] = [];
  const attempts: QuizAttempt[] = [];
  const certificates: Certificate[] = [];
  const counters: Record<string, number> = {};
  let attSeq = 0;
  let certSeq = 0;

  const issueCert = (userId: string, sourceType: "course" | "webinar", sourceId: string, kode: string, judul: string, jp: number, at: string, token?: string, batchId?: string) => {
    const u = users.find((x) => x.id === userId)!;
    const key = `${kode}/${year}`;
    counters[key] = (counters[key] ?? 0) + 1;
    const cert: Certificate = {
      id: `cert-${++certSeq}`,
      userId,
      sourceType,
      sourceId,
      batchId,
      nomor: certificateNumber(KODE_INSTANSI, kode, year, counters[key]!),
      versi: 1,
      token: token ?? Array.from({ length: 32 }, () => "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(r() * 55)]).join(""),
      snapshot: {
        nama: u.nama,
        nipMasked: u.nip ? `${u.nip.slice(0, 4)}${"*".repeat(u.nip.length - 8)}${u.nip.slice(-4)}` : undefined,
        judul,
        jp,
        tanggal: at,
        instansi: instansi.find((x) => x.id === u.instansiId)?.nama,
      },
      status: "sah",
      issuedAt: at,
    };
    certificates.push(cert);
    return cert;
  };

  const completeMaterials = (userId: string, batch: CourseBatch, count: number, startDaysAgo: number, passAll = true) => {
    const mats = activeMaterials(batch);
    mats.slice(0, count).forEach((m, idx) => {
      const at = ago(Math.max(0, startDaysAgo - idx * 1.3), Math.floor(r() * 8));
      progress.push({
        userId,
        materialId: m.id,
        status: "selesai",
        completedAt: at,
        dibukaAt: at,
        posisi: m.video ? m.video.durasiDetik : undefined,
        watchedRanges: m.video ? [[0, m.video.durasiDetik]] : undefined,
        posisiScroll: m.reading ? 1 : undefined,
      });
      if (m.quiz) {
        const qs = m.quiz.questionIds;
        const nilai = m.quiz.jenis === "pre" ? 40 + Math.round(r() * 35) : passAll ? 72 + Math.round(r() * 28) : 50;
        attempts.push({
          id: `att-${++attSeq}`,
          userId,
          materialId: m.id,
          percobaanKe: 1,
          siklusRemedial: 0,
          status: "disubmit",
          mulaiAt: at,
          submittedAt: at,
          order: qs,
          opsiOrder: {},
          jawaban: {},
          ragu: [],
          nilai,
        });
      }
    });
    return mats.length;
  };

  // Rina — the main demo learner.
  const litBatch = batches.find((b) => b.id === "b-c-1-2")!;
  enrollments.push({ id: "e-rina-lit", userId: "u-rina", batchId: litBatch.id, status: "ongoing", enrolledAt: ago(9), batasSelesai: ahead(36), lastActiveAt: ago(0, 5) });
  completeMaterials("u-rina", litBatch, 4, 8);
  const litMats = activeMaterials(litBatch);
  // Video in module 2 is half-watched.
  progress.push({ userId: "u-rina", materialId: litMats[4]!.id, status: "berjalan", posisi: 84, watchedRanges: [[0, 84]], dibukaAt: ago(0, 5) });
  enrollments[0]!.lastMaterialId = litMats[4]!.id;

  const pdpBatch = batches.find((b) => b.courseId === "c-6")!;
  enrollments.push({ id: "e-rina-pdp", userId: "u-rina", batchId: pdpBatch.id, status: "completed", enrolledAt: ago(60), completedAt: ago(41), batasSelesai: ago(15), lastActiveAt: ago(41) });
  completeMaterials("u-rina", pdpBatch, 99, 55);
  issueCert("u-rina", "course", "c-6", "PDP", courses[5]!.judul, courses[5]!.jp, ago(41), DEMO_CERT_TOKENS.valid, pdpBatch.id);

  const dataBatch = batches.find((b) => b.courseId === "c-4")!;
  enrollments.push({ id: "e-rina-data", userId: "u-rina", batchId: dataBatch.id, status: "ongoing", enrolledAt: ago(22), batasSelesai: ahead(8), lastActiveAt: ago(16) });
  completeMaterials("u-rina", dataBatch, 1, 20);
  enrollments[2]!.lastMaterialId = activeMaterials(dataBatch)[1]!.id;

  const layBatch = batches.find((b) => b.courseId === "c-2")!;
  enrollments.push({ id: "e-rina-lay", userId: "u-rina", batchId: layBatch.id, status: "pending", enrolledAt: ago(1) });

  // Everyone else.
  const learners = users.filter((u) => u.id.startsWith("u-gen-") && u.status === "active");
  learners.forEach((u, i) => {
    const openBatches = batches.filter((b) => b.status === "open" && (b.target === "semua" || u.kategori === "asn"));
    const picks = seededShuffle(openBatches, i + 7).slice(0, 1 + (i % 3));
    picks.forEach((b, j) => {
      const course = courses.find((c) => c.id === b.courseId)!;
      const total = activeMaterials(b).length;
      const roll = r();
      const enrolledDays = 3 + Math.floor(r() * 40);
      const id = `e-${u.id}-${b.id}`;
      if (b.approvalEnroll && roll < 0.18) {
        enrollments.push({ id, userId: u.id, batchId: b.id, status: "pending", enrolledAt: ago(Math.floor(r() * 4), Math.floor(r() * 20)) });
        return;
      }
      if (roll > 0.62) {
        completeMaterials(u.id, b, total, enrolledDays - 1);
        const completedAt = ago(Math.max(0, enrolledDays - total * 1.3 - 1));
        enrollments.push({ id, userId: u.id, batchId: b.id, status: "completed", enrolledAt: ago(enrolledDays), completedAt, lastActiveAt: completedAt, evaluasi: b.wajibEvaluasi ? { rating: 4 + Math.round(r()), at: completedAt } : undefined });
        issueCert(u.id, "course", course.id, course.kode, course.judul, course.jp, completedAt, undefined, b.id);
      } else {
        const done = Math.floor(r() * total);
        completeMaterials(u.id, b, done, enrolledDays - 1, j % 4 !== 3);
        const inactive = roll < 0.2 ? 15 + Math.floor(r() * 10) : Math.floor(r() * 6);
        enrollments.push({
          id,
          userId: u.id,
          batchId: b.id,
          status: roll < 0.06 ? "expired" : "ongoing",
          enrolledAt: ago(enrolledDays),
          batasSelesai: roll < 0.06 ? ago(2) : ahead(4 + Math.floor(r() * 30)),
          lastActiveAt: ago(inactive),
        });
      }
    });
  });

  // One learner stuck after remedial (shows "quiz terkunci" in admin).
  {
    const u = learners[3]!;
    const e = enrollments.find((x) => x.userId === u.id && x.batchId === litBatch.id) ?? (() => {
      const created: Enrollment = { id: `e-${u.id}-locked`, userId: u.id, batchId: litBatch.id, status: "ongoing", enrolledAt: ago(30), batasSelesai: ahead(15), lastActiveAt: ago(1) };
      enrollments.push(created);
      return created;
    })();
    e.status = "ongoing";
    progress.splice(0, progress.length, ...progress.filter((p) => !(p.userId === u.id && litMats.some((m) => m.id === p.materialId))));
    attempts.splice(0, attempts.length, ...attempts.filter((a) => !(a.userId === u.id && litMats.some((m) => m.id === a.materialId))));
    completeMaterials(u.id, litBatch, 5, 25);
    const kuis = litMats[5]!;
    for (let k = 0; k < 5; k++) {
      attempts.push({ id: `att-${++attSeq}`, userId: u.id, materialId: kuis.id, percobaanKe: k + 1, siklusRemedial: k < 3 ? 0 : k - 2, status: "disubmit", mulaiAt: ago(20 - k * 3), submittedAt: ago(20 - k * 3), order: kuis.quiz!.questionIds, opsiOrder: {}, jawaban: {}, ragu: [], nilai: 45 + k * 4 });
    }
  }

  // ------------------------------------------------------------ Activity
  const activity: LearningActivity[] = [];
  for (let d = 27; d >= 0; d--) {
    const day = wibDayKey(now - d * 864e5);
    const weekday = new Date(now - d * 864e5).getUTCDay();
    const base = weekday === 0 || weekday === 6 ? 0.25 : 1;
    const mins = r() < 0.18 ? 0 : Math.round((10 + r() * 50) * base);
    if (mins) activity.push({ userId: "u-rina", tanggal: day, detik: mins * 60 });
    learners.slice(0, 20).forEach((u, i) => {
      if (r() < 0.4) activity.push({ userId: u.id, tanggal: day, detik: Math.round((5 + r() * 45) * 60 * base) + i });
    });
  }

  // ------------------------------------------------------------- Webinars
  const liveStart = Math.floor((now - 20 * 6e4) / (5 * 6e4)) * 5 * 6e4;
  const webinarDefs: Omit<Webinar, "id" | "status">[] = [
    {
      kode: "WEB-AI-LAY",
      slug: "ai-generatif-untuk-pelayanan-publik",
      judul: "AI Generatif untuk Pelayanan Publik: Peluang dan Batasannya",
      deskripsi: "Bagaimana AI generatif dapat membantu menyusun jawaban pengaduan, merangkum dokumen, dan menerjemahkan informasi layanan — serta kapan sebaiknya tidak dipakai.",
      narasumber: [{ nama: "Dr. Laras Wicaksono", jabatan: "Peneliti Kebijakan Digital" }, { nama: "Bagas Ramadhan", jabatan: "Kepala Bidang Aplikasi Informatika" }],
      mulaiAt: iso(liveStart),
      selesaiAt: iso(liveStart + 90 * 6e4),
      kuota: 500,
      platform: "Zoom",
      linkMeeting: "https://zoom.us/j/0000000000",
      kodeAwal: "ARN7Q2",
      kodeAkhir: "KTX4M9",
      jp: 2,
      wajibEvaluasi: true,
      certTemplateId: "t-2",
      hue: 190,
    },
    {
      kode: "WEB-SAKIP",
      slug: "menyusun-indikator-kinerja-yang-bermakna",
      judul: "Menyusun Indikator Kinerja yang Bermakna",
      deskripsi: "Diskusi praktis menyusun indikator kinerja utama yang terukur dan relevan dengan tujuan perangkat daerah.",
      narasumber: [{ nama: "Ir. Wening Prasetyo, M.Si.", jabatan: "Kepala Bappeda Kota Arunika" }],
      mulaiAt: atWib(2, 9),
      selesaiAt: atWib(2, 11),
      kuota: 300,
      platform: "Zoom",
      linkMeeting: "https://zoom.us/j/1111111111",
      kodeAwal: "SKP3A8",
      kodeAkhir: "IKU7B2",
      jp: 2,
      wajibEvaluasi: false,
      certTemplateId: "t-2",
      hue: 32,
    },
    {
      kode: "WEB-PDP",
      slug: "klinik-pelindungan-data-pribadi",
      judul: "Klinik Pelindungan Data Pribadi untuk Petugas Layanan",
      deskripsi: "Sesi tanya jawab interaktif tentang praktik pelindungan data warga di loket layanan dan kanal daring.",
      narasumber: [{ nama: "Anindya Paramitha, S.H.", jabatan: "Konsultan Hukum Data" }],
      mulaiAt: atWib(6, 13, 30),
      selesaiAt: atWib(6, 15),
      kuota: 40,
      platform: "Google Meet",
      linkMeeting: "https://meet.google.com/aaa-bbbb-ccc",
      kodeAwal: "PDP5K1",
      kodeAkhir: "DTA8W3",
      jp: 2,
      wajibEvaluasi: true,
      certTemplateId: "t-2",
      hue: 140,
    },
    {
      kode: "WEB-KOM",
      slug: "komunikasi-krisis-di-media-sosial",
      judul: "Komunikasi Krisis di Media Sosial Pemerintah",
      deskripsi: "Strategi merespons isu viral secara cepat, akurat, dan menenangkan publik.",
      narasumber: [{ nama: "Tegar Mahendra", jabatan: "Praktisi Komunikasi Publik" }],
      mulaiAt: atWib(12, 10),
      selesaiAt: atWib(12, 12),
      platform: "YouTube Live",
      linkMeeting: "https://youtube.com/live/arunika",
      kodeAwal: "KRS2P6",
      kodeAkhir: "MED9H4",
      jp: 2,
      wajibEvaluasi: false,
      certTemplateId: "t-2",
      hue: 350,
    },
    {
      kode: "WEB-SPBE",
      slug: "evaluasi-spbe-belajar-dari-kota-terbaik",
      judul: "Evaluasi SPBE: Belajar dari Kota Terbaik",
      deskripsi: "Berbagi praktik baik peningkatan indeks SPBE dari tiga pemerintah kota.",
      narasumber: [{ nama: "Rudi Hartono", jabatan: "Asesor SPBE" }, { nama: "Melati Sukma", jabatan: "Kepala Diskominfo Kota Teladan" }],
      mulaiAt: atWib(-5, 9),
      selesaiAt: atWib(-5, 11),
      kuota: 400,
      platform: "Zoom",
      linkMeeting: "https://zoom.us/j/2222222222",
      linkRekaman: "https://www.youtube.com/embed/dQw4w9WgXcQ",
      kodeAwal: "EVL4S1",
      kodeAkhir: "IDX6T8",
      jp: 2,
      wajibEvaluasi: false,
      certTemplateId: "t-2",
      hue: 222,
    },
    {
      kode: "WEB-INOV",
      slug: "inovasi-layanan-tanpa-anggaran-besar",
      judul: "Inovasi Layanan Tanpa Anggaran Besar",
      deskripsi: "Contoh inovasi sederhana yang berdampak besar pada kepuasan warga.",
      narasumber: [{ nama: "Yohana Simanjuntak", jabatan: "Penggerak Inovasi Daerah" }],
      mulaiAt: atWib(-21, 13),
      selesaiAt: atWib(-21, 15),
      kuota: 300,
      platform: "Zoom",
      linkMeeting: "https://zoom.us/j/3333333333",
      linkRekaman: "https://www.youtube.com/embed/dQw4w9WgXcQ",
      kodeAwal: "INV1R7",
      kodeAkhir: "LAY3U5",
      jp: 2,
      wajibEvaluasi: false,
      certTemplateId: "t-2",
      hue: 48,
    },
  ];
  const webinars: Webinar[] = webinarDefs.map((w, i) => ({ ...w, id: `w-${i + 1}`, status: "published" }));
  webinars.push({
    ...webinarDefs[3]!,
    id: "w-7",
    kode: "WEB-DRAFT",
    slug: "draf-webinar-literasi-keuangan",
    judul: "Literasi Keuangan untuk ASN Muda",
    mulaiAt: atWib(20, 9),
    selesaiAt: atWib(20, 11),
    linkMeeting: "",
    status: "draft",
    hue: 90,
  });

  const registrations: WebinarRegistration[] = [];
  let regSeq = 0;
  const reg = (webinarId: string, userId: string, status: WebinarRegistration["status"], extra: Partial<WebinarRegistration> = {}) => {
    registrations.push({ id: `r-${++regSeq}`, webinarId, userId, status, registeredAt: ago(3 + Math.floor(r() * 10)), ...extra });
  };
  // Live webinar — Rina registered, not yet joined.
  reg("w-1", "u-rina", "terdaftar", { registeredAt: ago(4) });
  learners.slice(0, 28).forEach((u, i) => reg("w-1", u.id, "terdaftar", i < 18 ? { joinAt: iso(liveStart + (2 + i) * 6e4), presensiAwalAt: iso(liveStart + (5 + i) * 6e4) } : {}));
  learners.slice(5, 30).forEach((u) => reg("w-2", u.id, "terdaftar"));
  // Full webinar → waitlist demo.
  learners.slice(0, 40).forEach((u) => reg("w-3", u.id, "terdaftar"));
  reg("w-3", "u-dimas", "waitlist", { urutanWaitlist: 1, registeredAt: ago(1) });
  learners.slice(10, 22).forEach((u) => reg("w-4", u.id, "terdaftar"));
  // Done webinars.
  learners.slice(0, 32).forEach((u, i) => {
    const present = i % 5 !== 4;
    reg("w-5", u.id, present ? "hadir" : "tidak_hadir", present ? { joinAt: atWib(-5, 9, 2), presensiAwalAt: atWib(-5, 9, 8), presensiAkhirAt: atWib(-5, 10, 50) } : {});
    if (present) issueCert(u.id, "webinar", "w-5", "WEB-SPBE", webinars[4]!.judul, 2, atWib(-5, 12));
  });
  reg("w-6", "u-rina", "hadir", { joinAt: atWib(-21, 13, 1), presensiAwalAt: atWib(-21, 13, 6), presensiAkhirAt: atWib(-21, 14, 52), evaluasi: { rating: 5, saran: "Contoh-contohnya sangat aplikatif.", at: atWib(-21, 15, 5) } });
  issueCert("u-rina", "webinar", "w-6", "WEB-INOV", webinars[5]!.judul, 2, atWib(-21, 16));
  learners.slice(12, 40).forEach((u, i) => {
    const present = i % 4 !== 0;
    reg("w-6", u.id, present ? "hadir" : "tidak_hadir");
    if (present) issueCert(u.id, "webinar", "w-6", "WEB-INOV", webinars[5]!.judul, 2, atWib(-21, 16));
  });

  // A revoked certificate for the verification demo.
  {
    const victim = learners[20]!; // attended w-5 above, so already holds that certificate
    const c = certificates.find((x) => x.userId === victim.id && x.sourceId === "w-5")!;
    c.token = DEMO_CERT_TOKENS.revoked;
    c.status = "dicabut";
    c.alasanCabut = "Presensi tidak sah: kode presensi akhir diisi di luar sesi.";
    c.revokedAt = ago(2);
  }

  // -------------------------------------------------- Content & system
  const notifications: Notification[] = [
    { id: "n-1", userId: "u-rina", judul: "Webinar sedang berlangsung", isi: "AI Generatif untuk Pelayanan Publik sudah dimulai. Gabung dan isi presensi awal.", href: "/portofolio-c/dashboard/webinar", at: iso(liveStart) },
    { id: "n-2", userId: "u-rina", judul: "Batas waktu kursus tinggal 8 hari", isi: "Data untuk Perumusan Kebijakan harus selesai sebelum batas waktu angkatan.", href: "/portofolio-c/dashboard", at: ago(0, 9) },
    { id: "n-3", userId: "u-rina", judul: "Pengajuan enroll diterima", isi: "Pengajuan Anda untuk Pelayanan Publik Prima sedang menunggu persetujuan admin.", at: ago(1) },
    { id: "n-4", userId: "u-rina", judul: "Sertifikat terbit", isi: "Sertifikat Pelindungan Data Pribadi di Layanan Publik sudah bisa diunduh.", href: "/portofolio-c/dashboard/sertifikat", at: ago(41), readAt: ago(40) },
    { id: "n-5", userId: "u-dimas", judul: "Anda masuk waitlist", isi: "Klinik Pelindungan Data Pribadi penuh. Anda di urutan 1 waitlist.", href: "/portofolio-c/dashboard/webinar", at: ago(1) },
  ];

  const audit: AuditLog[] = [
    ["u-hendra", "login", "session", "u-hendra", "Login berhasil (2FA)", 0.04],
    ["u-sari", "publish", "news", "n-news-1", "Publish berita: Pendaftaran Angkatan 2 Literasi Digital dibuka", 0.2],
    ["u-sari", "approve_enroll", "enrollment", "batch b-c-2-1", "Menyetujui 6 pengajuan enroll Pelayanan Publik Prima", 0.9],
    ["u-sari", "update", "webinar", "w-1", "Memperbarui link meeting webinar AI Generatif", 1.2],
    ["u-hendra", "revoke_cert", "certificate", "WEB-SPBE", "Mencabut sertifikat: presensi tidak sah", 2],
    ["u-sari", "create", "question", "q-14", "Menambah 4 soal kategori Pelayanan Publik", 2.4],
    ["u-hendra", "update", "settings", "registrasi", "Menambah domain auto-approve bpsdm.arunika.go.id", 3],
    ["u-sari", "publish", "course", "b-c-1-2", "Publish Angkatan 2 · Literasi Digital untuk ASN", 9],
    ["u-hendra", "export", "report", "jp-bkd", "Export rekap JP format BKD", 10],
    ["u-hendra", "reset_2fa", "user", "u-sari", "Reset 2FA Admin Konten (perangkat hilang)", 14],
    ["u-sari", "create", "webinar", "w-3", "Membuat webinar Klinik Pelindungan Data Pribadi", 15],
  ].map(([adminId, aksi, entitas, entitasId, ringkasan, d], i) => ({
    id: `a-${i + 1}`,
    adminId: adminId as string,
    adminNama: adminId === "u-hendra" ? "Hendra Gunawan" : "Sari Wulandari",
    aksi: aksi as AuditLog["aksi"],
    entitas: entitas as string,
    entitasId: entitasId as string,
    ringkasan: ringkasan as string,
    ip: "10.12.*.*",
    at: ago(d as number),
  }));

  return {
    version: STATE_VERSION,
    seededAt: iso(now),
    session: null,
    challenge: null,
    settings: {
      identitas: {
        nama: "Badan Pengembangan Sumber Daya Manusia Kota Arunika",
        singkatan: "BPSDM Kota Arunika",
        kode: KODE_INSTANSI,
        tagline: "Belajar, bertumbuh, melayani.",
      },
      kontak: {
        alamat: "Jl. Cendrawasih No. 12, Kel. Sukamaju, Kota Arunika 40123",
        telepon: "(022) 555-0142",
        email: "layanan@bpsdm.arunika.go.id",
        jamLayanan: "Senin–Jumat, 08.00–16.00 WIB",
        koordinat: "-6.9147, 107.6098",
        sosial: { instagram: "@bpsdm.arunika", youtube: "BPSDM Kota Arunika", x: "@bpsdmarunika" },
      },
      registrasi: { buka: true, domainDiizinkan: [], domainAutoApprove: ["bpsdm.arunika.go.id"], kumpulkanNik: false },
      pembelajaran: { kkm: 70, maksPercobaan: 3, ambangVideo: 90, cooldownJam: 24, siklusRemedial: 2, targetJp: 20 },
      keamanan: { batasGagal: 5, durasiKunciMenit: 15, sesiUserHari: 7, sesiAdminJam: 12 },
      masterData: {
        kategoriKursus: ["Transformasi Digital", "Pelayanan Publik", "Manajemen & Kebijakan"],
        kategoriBerita: ["Berita", "Pengumuman", "Agenda"],
      },
    },
    users,
    instansi,
    pages: PAGES.map((p) => ({ ...p, updatedAt: ago(30) })),
    news: [
      { id: "n-news-1", slug: "pendaftaran-angkatan-2-literasi-digital-dibuka", judul: "Pendaftaran Angkatan 2 Literasi Digital untuk ASN Dibuka", kategori: "Pengumuman", ringkasan: "Angkatan kedua dibuka untuk seluruh ASN dan masyarakat umum, lengkap dengan materi baru tentang keamanan informasi.", konten: ["Pemerintah Kota Arunika melalui BPSDM membuka pendaftaran Angkatan 2 pelatihan Literasi Digital untuk ASN. Pelatihan berbobot 12 JP ini dapat diikuti sepenuhnya secara daring.", "Angkatan kedua menambahkan modul Keamanan Informasi berisi studi kasus phishing yang terjadi di lingkungan layanan publik.", "Peserta yang lulus akan memperoleh e-sertifikat dengan kode QR yang dapat diverifikasi oleh BKD maupun atasan langsung."], tags: ["pelatihan", "literasi digital"], status: "published", publishedAt: ago(9), hue: 168 },
      { id: "n-news-2", slug: "bpsdm-raih-penghargaan-inovasi-pembelajaran", judul: "BPSDM Arunika Raih Penghargaan Inovasi Pembelajaran ASN", kategori: "Berita", ringkasan: "Portal Arunika Belajar dinilai berhasil memperluas akses pelatihan hingga ke kecamatan.", konten: ["Portal Arunika Belajar meraih penghargaan inovasi pembelajaran tingkat provinsi.", "Sejak diluncurkan, lebih dari seribu ASN telah menyelesaikan setidaknya satu pelatihan daring."], tags: ["penghargaan"], status: "published", publishedAt: ago(16), hue: 42 },
      { id: "n-news-3", slug: "jadwal-pemeliharaan-sistem-desember", judul: "Jadwal Pemeliharaan Sistem Akhir Pekan", kategori: "Pengumuman", ringkasan: "Portal tidak dapat diakses pada Sabtu pukul 22.00–24.00 WIB.", konten: ["Dalam rangka peningkatan kapasitas server, portal akan menjalani pemeliharaan terjadwal.", "Progress belajar Anda tetap aman dan tersimpan."], tags: ["sistem"], status: "published", publishedAt: ago(4), hue: 200 },
      { id: "n-news-4", slug: "webinar-ai-generatif-pelayanan-publik", judul: "Webinar: AI Generatif untuk Pelayanan Publik", kategori: "Agenda", ringkasan: "Ikuti diskusi tentang peluang dan batasan AI generatif di layanan publik, berbobot 2 JP.", konten: ["Webinar menghadirkan peneliti kebijakan digital dan praktisi aplikasi informatika.", "Peserta yang hadir dan mengisi presensi dua tahap mendapat sertifikat 2 JP."], tags: ["webinar", "AI"], status: "published", publishedAt: ago(6), hue: 190 },
      { id: "n-news-5", slug: "kunjungan-studi-tiru-kabupaten-sekar", judul: "Kunjungan Studi Tiru dari Kabupaten Sekar", kategori: "Berita", ringkasan: "Delegasi Kabupaten Sekar mempelajari tata kelola e-sertifikat dan rekap JP terintegrasi.", konten: ["Delegasi diterima langsung oleh Kepala BPSDM dan meninjau alur penerbitan e-sertifikat otomatis."], tags: ["kunjungan"], status: "published", publishedAt: ago(23), hue: 300 },
      { id: "n-news-6", slug: "draf-hasil-survei-kepuasan-peserta", judul: "Hasil Survei Kepuasan Peserta Semester II", kategori: "Berita", ringkasan: "Rata-rata kepuasan peserta mencapai 4,6 dari 5.", konten: ["Draf — menunggu data final dari bidang evaluasi."], tags: ["survei"], status: "draft", hue: 80 },
      { id: "n-news-7", slug: "pembukaan-angkatan-anjab", judul: "Pembukaan Angkatan Analisis Jabatan", kategori: "Pengumuman", ringkasan: "Pelatihan untuk pengelola kepegawaian dibuka dengan kuota 60 peserta.", konten: ["Pendaftaran memerlukan persetujuan admin."], tags: ["pelatihan"], status: "scheduled", scheduledAt: ahead(2), hue: 340 },
    ],
    banners: [
      { id: "bn-1", judul: "Belajar kapan saja, sertifikat terverifikasi.", subjudul: "Pelatihan daring untuk ASN dan masyarakat Kota Arunika — gratis, berbobot JP, dan diakui BKD.", ctaTeks: "Jelajahi pelatihan", link: "/portofolio-c/pelatihan", urutan: 1, aktif: true, hue: 168 },
      { id: "bn-2", judul: "Webinar AI Generatif sedang berlangsung.", subjudul: "Gabung sekarang dan dapatkan 2 JP dengan presensi dua tahap.", ctaTeks: "Lihat webinar", link: "/portofolio-c/webinar", urutan: 2, aktif: true, hue: 190 },
      { id: "bn-3", judul: "Cek keaslian sertifikat dalam hitungan detik.", subjudul: "Pindai QR atau ketik nomor sertifikat di halaman verifikasi publik.", ctaTeks: "Verifikasi sertifikat", link: "/portofolio-c/verifikasi", urutan: 3, aktif: true, hue: 42 },
    ],
    officials: [
      { id: "o-1", nama: "Dr. Ratna Dewi Anggraeni, M.Si.", nip: "197205141998032005", jabatan: "Kepala Badan", urutan: 1 },
      { id: "o-2", nama: "Ahmad Fauzi, S.STP., M.AP.", nip: "197809232000121001", jabatan: "Sekretaris", urutan: 2, parentId: "o-1" },
      { id: "o-3", nama: "Dra. Endang Sulastri", nip: "197103101995032002", jabatan: "Kepala Bidang Pengembangan Kompetensi Teknis", urutan: 3, parentId: "o-1" },
      { id: "o-4", nama: "Yusuf Maulana, S.Kom., M.T.", nip: "198304182008011003", jabatan: "Kepala Bidang Pembelajaran Digital", urutan: 4, parentId: "o-1" },
      { id: "o-5", nama: "Lina Marlina, S.Psi., M.Psi.", nip: "198512302010012004", jabatan: "Kepala Bidang Penilaian Kompetensi", urutan: 5, parentId: "o-1" },
      { id: "o-6", nama: "Rahmat Hidayat, S.E.", nip: "198602112011011002", jabatan: "Kepala Subbagian Umum & Kepegawaian", urutan: 6, parentId: "o-2" },
      { id: "o-7", nama: "Nia Kurniasih, S.AP.", nip: "198909092014022001", jabatan: "Kepala Subbagian Perencanaan & Keuangan", urutan: 7, parentId: "o-2" },
    ],
    albums: [
      { id: "al-1", nama: "Peluncuran Arunika Belajar", tanggal: ago(150), foto: 24, video: 1, hue: 168 },
      { id: "al-2", nama: "Pelatihan Kepemimpinan Pengawas", tanggal: ago(90), foto: 36, video: 0, hue: 28 },
      { id: "al-3", nama: "Webinar Evaluasi SPBE", tanggal: ago(5), foto: 12, video: 1, hue: 222 },
      { id: "al-4", nama: "Kunjungan Studi Tiru Kabupaten Sekar", tanggal: ago(23), foto: 18, video: 0, hue: 300 },
      { id: "al-5", nama: "Asesmen Kompetensi Manajerial", tanggal: ago(60), foto: 15, video: 0, hue: 262 },
      { id: "al-6", nama: "Apel Hari Pendidikan dan Pelatihan", tanggal: ago(200), foto: 30, video: 2, hue: 48 },
    ],
    messages: [
      { id: "msg-1", nama: "Bambang Suryadi", email: "bambang.s@surel.id", subjek: "Pelatihan", pesan: "Apakah pelatihan Analisis Jabatan bisa diikuti oleh pegawai PPPK?", status: "baru", at: ago(0, 6) },
      { id: "msg-2", nama: "Wulan Sari", email: "wulan@surel.id", noHp: "081298765432", subjek: "Webinar", pesan: "Saya tidak bisa mengisi presensi akhir kemarin karena koneksi terputus. Mohon bantuannya.", status: "baru", at: ago(1, 2) },
      { id: "msg-3", nama: "PT Mitra Edukasi", email: "kerja.sama@mitra.id", subjek: "Lainnya", pesan: "Kami tertarik menjalin kerja sama penyediaan konten pelatihan.", status: "dibaca", at: ago(4) },
      { id: "msg-4", nama: "Joko Widagdo", email: "joko.w@surel.id", subjek: "Informasi", pesan: "Di mana saya bisa melihat jadwal pelatihan tatap muka?", status: "dibalas", catatan: "Dibalas: tatap muka diumumkan di menu Berita.", at: ago(8) },
    ],
    courses,
    batches,
    enrollments,
    progress,
    questions,
    attempts,
    grants: [],
    activity,
    webinars,
    registrations,
    certificates,
    templates: [
      {
        id: "t-1",
        nama: "Sertifikat Pelatihan — Klasik",
        tema: "klasik",
        hue: 168,
        penandatangan: { nama: "Dr. Ratna Dewi Anggraeni, M.Si.", nip: "197205141998032005", jabatan: "Kepala BPSDM Kota Arunika" },
        halamanDua: true,
        layout: { nama: { x: 50, y: 42, size: 34 }, judul: { x: 50, y: 56, size: 18 }, nomor: { x: 50, y: 18, size: 11 }, qr: { x: 14, y: 80, size: 14 }, ttd: { x: 76, y: 80, size: 12 } },
        updatedAt: ago(60),
      },
      {
        id: "t-2",
        nama: "Sertifikat Webinar — Modern",
        tema: "modern",
        hue: 210,
        penandatangan: { nama: "Yusuf Maulana, S.Kom., M.T.", nip: "198304182008011003", jabatan: "Kepala Bidang Pembelajaran Digital" },
        halamanDua: false,
        layout: { nama: { x: 50, y: 44, size: 32 }, judul: { x: 50, y: 58, size: 17 }, nomor: { x: 50, y: 20, size: 11 }, qr: { x: 14, y: 80, size: 14 }, ttd: { x: 76, y: 80, size: 12 } },
        updatedAt: ago(45),
      },
    ],
    counters,
    notifications,
    audit,
  };
}
