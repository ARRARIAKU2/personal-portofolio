// Domain model for the Portal Instansi & E-Learning demo (portofolio-c).
// Mirrors the data model in PRD/FSD v1.1 §10, trimmed to what a frontend-only
// demo needs. All timestamps are ISO strings (UTC); the UI shows them in WIB.

export type Role = "user" | "admin_konten" | "super_admin";
export type Kategori = "asn" | "non_asn";
export type UserStatus = "unverified" | "active" | "inactive" | "anonymized";

export interface LoginEntry {
  at: string;
  perangkat: string;
  ip: string; // already masked, e.g. 103.21.*.*
}

export interface User {
  id: string;
  nama: string;
  email: string;
  password: string; // demo only — plain text in a mock store
  role: Role;
  status: UserStatus;
  kategori?: Kategori;
  nip?: string;
  instansiId?: string;
  noHp?: string;
  jabatan?: string;
  profilLengkapAt?: string;
  twoFactorEnabled: boolean;
  createdAt: string;
  lastLoginAt?: string;
  failedLogins: number;
  lockedUntil?: string;
  loginHistory: LoginEntry[];
  notifEmailOpsional: boolean;
  deletionRequest?: {
    status: "pending" | "approved" | "rejected";
    alasan?: string;
    at: string;
    alasanTolak?: string;
  };
}

export interface Instansi {
  id: string;
  nama: string;
}

export type ContentStatus = "draft" | "scheduled" | "published" | "archived";

export interface Page {
  slug: "profil" | "visi-misi" | "struktur" | "sambutan";
  judul: string;
  /** Paragraphs; a line starting with "## " renders as a heading, "- " as a list item. */
  konten: string[];
  metaDescription: string;
  status: ContentStatus;
  updatedAt: string;
}

export interface News {
  id: string;
  slug: string;
  judul: string;
  kategori: "Berita" | "Pengumuman" | "Agenda";
  ringkasan: string;
  konten: string[];
  tags: string[];
  status: ContentStatus;
  publishedAt?: string;
  scheduledAt?: string;
  hue: number;
}

export interface Banner {
  id: string;
  judul: string;
  subjudul: string;
  ctaTeks: string;
  link: string;
  urutan: number;
  aktif: boolean;
  hue: number;
}

export interface Official {
  id: string;
  nama: string;
  nip: string;
  jabatan: string;
  urutan: number;
  parentId?: string;
}

export interface Album {
  id: string;
  nama: string;
  tanggal: string;
  foto: number;
  video: number;
  hue: number;
}

export interface ContactMessage {
  id: string;
  nama: string;
  email: string;
  noHp?: string;
  subjek: "Informasi" | "Pelatihan" | "Webinar" | "Pengaduan" | "Lainnya";
  pesan: string;
  status: "baru" | "dibaca" | "dibalas";
  catatan?: string;
  at: string;
}

// ---------------------------------------------------------------- E-learning

export type CourseLevel = "Dasar" | "Menengah" | "Lanjut";

export interface Course {
  id: string;
  kode: string; // e.g. LIT-DIG — used in certificate numbers
  slug: string;
  judul: string;
  kategori: string;
  level: CourseLevel;
  deskripsi: string;
  tujuan: string[];
  jp: number;
  unggulan: boolean;
  status: "draft" | "published" | "archived";
  hue: number;
  createdAt: string;
}

export type BatchStatus = "draft" | "open" | "closed" | "archived";

export interface ReadingContent {
  format: "rich" | "pdf";
  /** "## " heading, "- " list item, "> " callout, otherwise paragraph. */
  blocks: string[];
  pdfHalaman?: number;
}

export interface VideoContent {
  sumber: "upload" | "youtube";
  durasiDetik: number;
  ambang: number; // 50–100 (%)
  subtitle: boolean;
  /** Chapter markers shown on the simulated player. */
  bab: { at: number; judul: string }[];
}

export type QuizJenis = "pre" | "post" | "modul";

export interface QuizContent {
  jenis: QuizJenis;
  waktuMenit: number; // 0 = unlimited
  maksPercobaan: number;
  questionIds: string[];
  acakSoal: boolean;
  acakOpsi: boolean;
  remedialAktif: boolean;
  cooldownJam: number;
  siklusRemedial: number;
  tampilPembahasan: boolean;
}

export type MaterialType = "reading" | "video" | "quiz";

export interface Material {
  id: string;
  tipe: MaterialType;
  judul: string;
  estimasiMenit: number;
  aktif: boolean;
  reading?: ReadingContent;
  video?: VideoContent;
  quiz?: QuizContent;
}

export interface Module {
  id: string;
  judul: string;
  deskripsi: string;
  materials: Material[];
}

export interface CourseBatch {
  id: string;
  courseId: string;
  versi: number;
  label: string;
  status: BatchStatus;
  modeUrutan: "berurutan" | "bebas";
  kkm: number;
  target: "semua" | "asn";
  approvalEnroll: boolean;
  daftarMulai?: string;
  daftarSelesai?: string;
  /** Either a fixed deadline or N days since enrolment. */
  batasSelesai?: string;
  batasHari?: number;
  kuota?: number;
  wajibEvaluasi: boolean;
  certTemplateId?: string;
  modules: Module[];
}

export type EnrollmentStatus =
  | "pending"
  | "ongoing"
  | "completed"
  | "expired"
  | "rejected";

export interface Enrollment {
  id: string;
  userId: string;
  batchId: string;
  status: EnrollmentStatus;
  enrolledAt: string;
  batasSelesai?: string;
  completedAt?: string;
  alasanTolak?: string;
  evaluasi?: { rating: number; saran?: string; at: string };
  lastMaterialId?: string;
  lastActiveAt?: string;
}

export interface MaterialProgress {
  userId: string;
  materialId: string;
  status: "berjalan" | "selesai";
  /** Video: last position (s). */
  posisi?: number;
  /** Video: merged unique watched ranges [[start, end], ...]. */
  watchedRanges?: [number, number][];
  /** Reading: last scroll ratio 0..1. */
  posisiScroll?: number;
  /** Last time the material was opened (used for remedial "re-open" rule). */
  dibukaAt?: string;
  completedAt?: string;
  anomali?: number;
}

export interface Question {
  id: string;
  tipe: "pg" | "bs";
  pertanyaan: string;
  opsi: string[];
  kunci: number; // index into opsi — never sent to the "browser" before submit in the real system
  bobot: number;
  kategori: string;
  kesulitan: "mudah" | "sedang" | "sulit";
  pembahasan?: string;
  aktif: boolean;
}

export interface QuizAttempt {
  id: string;
  userId: string;
  materialId: string;
  percobaanKe: number;
  siklusRemedial: number; // 0 = regular attempts
  status: "berjalan" | "disubmit" | "habis_waktu";
  mulaiAt: string;
  batasAt?: string;
  order: string[]; // shuffled question ids
  opsiOrder: Record<string, number[]>; // shuffled option indices per question
  jawaban: Record<string, number>; // question id -> original option index
  ragu: string[];
  nilai?: number;
  submittedAt?: string;
}

/** Extra attempts granted by an admin after remedial cycles are exhausted. */
export interface QuizGrant {
  userId: string;
  materialId: string;
  tambahan: number;
  at: string;
}

export interface LearningActivity {
  userId: string;
  tanggal: string; // YYYY-MM-DD (WIB)
  detik: number;
}

// ------------------------------------------------------------------- Webinar

export interface Webinar {
  id: string;
  kode: string;
  slug: string;
  judul: string;
  deskripsi: string;
  narasumber: { nama: string; jabatan: string }[];
  mulaiAt: string;
  selesaiAt: string;
  kuota?: number;
  platform: "Zoom" | "Google Meet" | "YouTube Live" | "Lainnya";
  linkMeeting: string;
  linkRekaman?: string;
  kodeAwal: string;
  kodeAkhir: string;
  jp?: number;
  wajibEvaluasi: boolean;
  certTemplateId?: string;
  status: "draft" | "published" | "archived";
  hue: number;
}

export type RegistrationStatus =
  | "terdaftar"
  | "waitlist"
  | "batal"
  | "hadir"
  | "tidak_hadir";

export interface WebinarRegistration {
  id: string;
  webinarId: string;
  userId: string;
  status: RegistrationStatus;
  urutanWaitlist?: number;
  registeredAt: string;
  joinAt?: string;
  presensiAwalAt?: string;
  presensiAkhirAt?: string;
  hadirManual?: { by: string; alasan: string };
  evaluasi?: { rating: number; saran?: string; at: string };
}

// --------------------------------------------------------------- Certificate

export interface Certificate {
  id: string;
  userId: string;
  sourceType: "course" | "webinar";
  sourceId: string; // course id or webinar id
  batchId?: string;
  nomor: string;
  versi: number;
  token: string; // 32-char random verification token (QR payload)
  snapshot: {
    nama: string;
    nipMasked?: string;
    judul: string;
    jp: number;
    tanggal: string;
    instansi?: string;
  };
  status: "sah" | "dicabut";
  alasanCabut?: string;
  issuedAt: string;
  revokedAt?: string;
}

export interface CertTemplate {
  id: string;
  nama: string;
  tema: "klasik" | "modern" | "garuda";
  hue: number;
  penandatangan: { nama: string; nip: string; jabatan: string };
  halamanDua: boolean;
  /** Placeholder positions in % of the A4-landscape canvas. */
  layout: Record<string, { x: number; y: number; size: number }>;
  updatedAt: string;
}

// ----------------------------------------------------------- System & audit

export interface Notification {
  id: string;
  userId: string;
  judul: string;
  isi: string;
  href?: string;
  at: string;
  readAt?: string;
}

export type AuditAction =
  | "create"
  | "update"
  | "delete"
  | "publish"
  | "login"
  | "view_nik"
  | "export"
  | "approve_enroll"
  | "reject_enroll"
  | "revoke_cert"
  | "reset_2fa"
  | "anonymize";

export interface AuditLog {
  id: string;
  adminId: string;
  adminNama: string;
  aksi: AuditAction;
  entitas: string;
  entitasId: string;
  ringkasan: string;
  ip: string;
  before?: unknown;
  after?: unknown;
  at: string;
}

export interface Settings {
  identitas: { nama: string; singkatan: string; kode: string; tagline: string };
  kontak: {
    alamat: string;
    telepon: string;
    email: string;
    jamLayanan: string;
    koordinat: string;
    sosial: { instagram: string; youtube: string; x: string };
  };
  registrasi: {
    buka: boolean;
    domainDiizinkan: string[]; // empty = all domains
    domainAutoApprove: string[];
    kumpulkanNik: boolean;
  };
  pembelajaran: {
    kkm: number;
    maksPercobaan: number;
    ambangVideo: number;
    cooldownJam: number;
    siklusRemedial: number;
    targetJp: number;
  };
  keamanan: {
    batasGagal: number;
    durasiKunciMenit: number;
    sesiUserHari: number;
    sesiAdminJam: number;
  };
  masterData: {
    kategoriKursus: string[];
    kategoriBerita: string[];
  };
}

export interface Session {
  userId: string;
  /** Admins must pass 2FA before /admin is reachable (BR-13). */
  twoFactorPassed: boolean;
  /** Pending 2FA challenge for an admin that entered the right password. */
  at: string;
}

export interface PortalState {
  version: number;
  seededAt: string;
  session: Session | null;
  challenge: { userId: string; at: string } | null;
  settings: Settings;
  users: User[];
  instansi: Instansi[];
  pages: Page[];
  news: News[];
  banners: Banner[];
  officials: Official[];
  albums: Album[];
  messages: ContactMessage[];
  courses: Course[];
  batches: CourseBatch[];
  enrollments: Enrollment[];
  progress: MaterialProgress[];
  questions: Question[];
  attempts: QuizAttempt[];
  grants: QuizGrant[];
  activity: LearningActivity[];
  webinars: Webinar[];
  registrations: WebinarRegistration[];
  certificates: Certificate[];
  templates: CertTemplate[];
  counters: Record<string, number>; // `${kode}/${tahun}` -> last number
  notifications: Notification[];
  audit: AuditLog[];
}
