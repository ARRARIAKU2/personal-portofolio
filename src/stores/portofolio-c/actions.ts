"use client";
// Write-side for guests and learners: auth (F-06), learning (F-09–F-12),
// webinars (F-13), certificates (F-14), profile & notifications (F-15/16),
// contact form (F-05). Each action mimics the server contract in the FSD,
// including its error codes, and returns an ActionResult.
import { DEMO_TOTP } from "@/mocks/portofolio-c/seed";
import { wibDayKey, wibYear } from "@/lib/portofolio-c/format";
import {
  ADMIN_GRANT_CYCLE,
  acceptVideoHeartbeat,
  activeMaterials,
  canCancelRegistration,
  certificateNumber,
  emailDomain,
  isStrongPassword,
  isVideoComplete,
  maskId,
  materialState,
  moduleOf,
  presensiWindow,
  quizStatus,
  randomToken,
  scoreQuiz,
  seededShuffle,
  webinarStatus,
  type Range,
} from "@/lib/portofolio-c/rules";
import type { ContactMessage, Kategori, PortalState, QuizAttempt } from "@/types/portofolio-c";
import { BASE, isAdmin, progressMap, webinarCounts } from "./selectors";
import { type ActionResult, fail, getState, newId, notify, sessionUser, update } from "./store";

const nowIso = () => new Date().toISOString();

function requireUser(d: PortalState) {
  const u = sessionUser(d);
  return u && u.status === "active" ? u : undefined;
}

// =================================================================== Auth

export function login(identifier: string, password: string): ActionResult<{ needs2fa: boolean; redirect: string }> {
  return update((d) => {
    const id = identifier.trim().toLowerCase();
    const u = d.users.find((x) => x.email.toLowerCase() === id || (x.nip && x.nip === id));
    const { batasGagal, durasiKunciMenit } = d.settings.keamanan;
    if (!u || u.status === "anonymized") return fail("Email/NIP atau password salah.", "invalid_credentials");
    if (u.lockedUntil && Date.parse(u.lockedUntil) > Date.now()) {
      const t = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" }).format(new Date(u.lockedUntil));
      return fail(`Akun dikunci ${durasiKunciMenit} menit karena terlalu banyak percobaan. Coba lagi pukul ${t.replace(".", ":")}.`, "locked");
    }
    if (u.password !== password) {
      u.failedLogins += 1;
      if (u.failedLogins >= batasGagal) {
        u.lockedUntil = new Date(Date.now() + durasiKunciMenit * 6e4).toISOString();
        u.failedLogins = 0;
      }
      return fail("Email/NIP atau password salah.", "invalid_credentials");
    }
    if (u.status === "unverified") return fail("Email belum diverifikasi.", "unverified");
    if (u.status === "inactive") return fail("Akun dinonaktifkan. Hubungi admin melalui halaman Kontak.", "inactive");
    u.failedLogins = 0;
    if (isAdmin(u)) {
      d.challenge = { userId: u.id, at: nowIso() };
      return { ok: true as const, needs2fa: true, redirect: `${BASE}/admin` };
    }
    startSession(d, u.id, false);
    return { ok: true as const, needs2fa: false, redirect: `${BASE}/dashboard` };
  });
}

function startSession(d: PortalState, userId: string, twoFactorPassed: boolean) {
  const u = d.users.find((x) => x.id === userId)!;
  d.session = { userId, twoFactorPassed, at: nowIso() };
  d.challenge = null;
  u.lastLoginAt = nowIso();
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) && !/Chrome\//.test(ua) ? "Safari" : "Chrome";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac/.test(ua) ? "macOS" : "Linux";
  u.loginHistory = [{ at: nowIso(), perangkat: `${browser} · ${os}`, ip: "180.252.*.*" }, ...u.loginHistory].slice(0, 10);
}

export function verify2fa(code: string): ActionResult<{ redirect: string }> {
  return update((d) => {
    if (!d.challenge) return fail("Sesi verifikasi berakhir. Silakan login ulang.", "no_challenge");
    const u = d.users.find((x) => x.id === d.challenge!.userId)!;
    if (code.trim() !== DEMO_TOTP) {
      u.failedLogins += 1; // counts toward the 5x lock (BR-11)
      if (u.failedLogins >= d.settings.keamanan.batasGagal) {
        u.lockedUntil = new Date(Date.now() + d.settings.keamanan.durasiKunciMenit * 6e4).toISOString();
        u.failedLogins = 0;
        d.challenge = null;
        return fail("Terlalu banyak percobaan. Akun dikunci sementara.", "locked");
      }
      return fail("Kode verifikasi salah.", "invalid_2fa");
    }
    u.failedLogins = 0;
    u.twoFactorEnabled = true;
    startSession(d, u.id, true);
    d.audit.unshift({ id: newId("a"), adminId: u.id, adminNama: u.nama, aksi: "login", entitas: "session", entitasId: u.id, ringkasan: "Login berhasil (2FA)", ip: "180.252.*.*", at: nowIso() });
    return { ok: true as const, redirect: `${BASE}/admin` };
  });
}

export function cancelChallenge() {
  update((d) => {
    d.challenge = null;
  });
}

export function logout() {
  update((d) => {
    d.session = null;
    d.challenge = null;
  });
}

export function register(input: { nama: string; email: string; password: string }): ActionResult<{ userId: string }> {
  return update((d) => {
    const { registrasi } = d.settings;
    const email = input.email.trim().toLowerCase();
    if (!registrasi.buka) return fail("Registrasi sedang ditutup.", "closed");
    if (registrasi.domainDiizinkan.length && !registrasi.domainDiizinkan.includes(emailDomain(email)))
      return fail("Registrasi hanya untuk email dengan domain yang ditentukan instansi.", "domain_not_allowed");
    if (d.users.some((u) => u.email.toLowerCase() === email && u.status !== "anonymized")) return fail("Email sudah terdaftar.", "email_taken");
    if (!isStrongPassword(input.password)) return fail("Password minimal 8 karakter dengan huruf besar, huruf kecil, dan angka.", "weak_password");
    const id = newId("u");
    d.users.push({
      id,
      nama: input.nama.trim(),
      email,
      password: input.password,
      role: "user",
      status: "unverified",
      twoFactorEnabled: false,
      createdAt: nowIso(),
      failedLogins: 0,
      loginHistory: [],
      notifEmailOpsional: true,
    });
    return { ok: true as const, userId: id };
  });
}

/** Simulates clicking the e-mail verification link (valid 24 h). */
export function verifyEmail(userId: string): ActionResult {
  return update((d) => {
    const u = d.users.find((x) => x.id === userId);
    if (!u) return fail("Link verifikasi tidak valid.");
    if (u.status === "unverified") u.status = "active";
    startSession(d, u.id, false);
    return { ok: true as const };
  });
}

export function completeProfile(input: {
  kategori: Kategori;
  nip?: string;
  instansiId?: string;
  instansiLain?: string;
  noHp: string;
  jabatan?: string;
  nik?: string;
}): ActionResult {
  return update((d) => {
    const u = requireUser(d);
    if (!u) return fail("Silakan login.", "unauthenticated");
    if (input.kategori === "asn") {
      if (!/^\d{18}$/.test(input.nip ?? "")) return fail("NIP wajib 18 digit.", "nip_invalid");
      if (d.users.some((x) => x.id !== u.id && x.nip === input.nip)) return fail("NIP sudah dipakai akun lain.", "nip_taken");
    }
    if (!/^(\+62|08)\d{8,13}$/.test(input.noHp.replace(/[\s-]/g, ""))) return fail("No. HP 10–15 digit, awalan 08 atau +62.", "phone_invalid");
    let instansiId = input.instansiId;
    if (!instansiId && input.instansiLain?.trim()) {
      instansiId = newId("ins");
      d.instansi.push({ id: instansiId, nama: input.instansiLain.trim() });
    }
    if (!instansiId) return fail("Pilih instansi atau isi manual.", "instansi_required");
    Object.assign(u, {
      kategori: input.kategori,
      nip: input.kategori === "asn" ? input.nip : undefined,
      instansiId,
      noHp: input.noHp,
      jabatan: input.jabatan,
      profilLengkapAt: nowIso(),
    });
    return { ok: true as const };
  });
}

// ========================================================== Certificates

/** Issue once per user + source (unique constraint); numbering per code per year. */
export function issueCertificate(
  d: PortalState,
  args: { userId: string; sourceType: "course" | "webinar"; sourceId: string; kode: string; judul: string; jp: number; batchId?: string },
) {
  const exists = d.certificates.find((c) => c.userId === args.userId && c.sourceType === args.sourceType && c.sourceId === args.sourceId);
  if (exists) return exists;
  const u = d.users.find((x) => x.id === args.userId)!;
  const year = wibYear();
  const key = `${args.kode}/${year}`;
  d.counters[key] = (d.counters[key] ?? 0) + 1;
  const cert = {
    id: newId("cert"),
    userId: u.id,
    sourceType: args.sourceType,
    sourceId: args.sourceId,
    batchId: args.batchId,
    nomor: certificateNumber(d.settings.identitas.kode, args.kode, year, d.counters[key]!),
    versi: 1,
    token: randomToken(),
    snapshot: {
      nama: u.nama,
      nipMasked: u.nip ? maskId(u.nip) : undefined,
      judul: args.judul,
      jp: args.jp,
      tanggal: nowIso(),
      instansi: d.instansi.find((i) => i.id === u.instansiId)?.nama,
    },
    status: "sah" as const,
    issuedAt: nowIso(),
  };
  d.certificates.push(cert);
  notify(d, u.id, "Sertifikat terbit", `Sertifikat ${args.judul} sudah bisa diunduh.`, `${BASE}/dashboard/sertifikat`);
  return cert;
}

// ============================================================== Learning

export function enroll(courseId: string): ActionResult<{ status: "ongoing" | "pending"; enrollmentId: string; materialId?: string }> {
  return update((d) => {
    const u = requireUser(d);
    if (!u) return fail("Silakan login untuk mengikuti pelatihan.", "unauthenticated");
    if (!u.profilLengkapAt) return fail("Lengkapi profil dulu untuk melanjutkan.", "profile_incomplete");
    const course = d.courses.find((c) => c.id === courseId);
    const batch = d.batches.find((b) => b.courseId === courseId && b.status === "open");
    if (!course || course.status !== "published" || !batch) return fail("Pendaftaran ditutup.", "closed");

    const batchIds = new Set(d.batches.filter((b) => b.courseId === courseId).map((b) => b.id));
    const existing = d.enrollments.find((e) => e.userId === u.id && batchIds.has(e.batchId) && e.status !== "rejected");
    if (existing?.status === "completed") return fail("Anda sudah lulus pelatihan ini.", "already_completed");
    if (existing && (existing.status === "ongoing" || existing.status === "pending"))
      return { ok: true as const, status: existing.status, enrollmentId: existing.id, materialId: existing.lastMaterialId };

    const now = Date.now();
    if (batch.daftarMulai && now < Date.parse(batch.daftarMulai)) return fail("Pendaftaran belum dibuka.", "closed");
    if (batch.daftarSelesai && now > Date.parse(batch.daftarSelesai)) return fail("Pendaftaran sudah ditutup.", "closed");
    if (batch.target === "asn" && u.kategori !== "asn") return fail("Pelatihan ini khusus ASN sesuai target peserta.", "not_eligible");
    if (batch.kuota != null) {
      const taken = d.enrollments.filter((e) => e.batchId === batch.id && e.status !== "rejected").length;
      if (taken >= batch.kuota) return fail("Kuota angkatan sudah penuh.", "full");
    }
    const autoApprove = d.settings.registrasi.domainAutoApprove.includes(emailDomain(u.email));
    const status = batch.approvalEnroll && !autoApprove ? "pending" : "ongoing";
    const batasSelesai = batch.batasSelesai ?? (batch.batasHari ? new Date(now + batch.batasHari * 864e5).toISOString() : undefined);
    const id = newId("e");
    d.enrollments.push({ id, userId: u.id, batchId: batch.id, status, enrolledAt: nowIso(), batasSelesai: status === "ongoing" ? batasSelesai : undefined, lastActiveAt: nowIso() });
    if (status === "pending") notify(d, u.id, "Pengajuan enroll terkirim", `Pengajuan Anda untuk ${course.judul} menunggu persetujuan admin.`, `${BASE}/dashboard`);
    const first = activeMaterials(batch)[0];
    return { ok: true as const, status, enrollmentId: id, materialId: first?.id };
  });
}

function enrollmentFor(d: PortalState, userId: string, batchId: string) {
  return d.enrollments.find((e) => e.userId === userId && e.batchId === batchId && e.status !== "rejected");
}

function locate(d: PortalState, materialId: string) {
  for (const batch of d.batches) for (const m of batch.modules) {
    const material = m.materials.find((x) => x.id === materialId);
    if (material) return { batch, module: m, material };
  }
  return undefined;
}

/** Server-side access check for a material (403 material_locked / enrollment_expired). */
function guardMaterial(d: PortalState, materialId: string) {
  const u = requireUser(d);
  if (!u) return { error: fail("Silakan login.", "unauthenticated") };
  const loc = locate(d, materialId);
  if (!loc) return { error: fail("Materi tidak ditemukan.", "not_found") };
  const e = enrollmentFor(d, u.id, loc.batch.id);
  if (!e || e.status === "pending") return { error: fail("Anda belum terdaftar di angkatan ini.", "not_enrolled") };
  if (e.status === "expired") return { error: fail("Batas waktu angkatan sudah lewat. Hubungi admin untuk perpanjangan.", "enrollment_expired") };
  const pmap = progressMap(d, u.id);
  if (e.status !== "completed" && materialState(loc.batch, materialId, pmap) === "terkunci")
    return { error: fail("Materi masih terkunci. Selesaikan materi sebelumnya.", "material_locked") };
  return { u, e, ...loc };
}

function upsertProgress(d: PortalState, userId: string, materialId: string) {
  let p = d.progress.find((x) => x.userId === userId && x.materialId === materialId);
  if (!p) {
    p = { userId, materialId, status: "berjalan" };
    d.progress.push(p);
  }
  return p;
}

export function openMaterial(materialId: string): ActionResult {
  return update((d) => {
    const g = guardMaterial(d, materialId);
    if ("error" in g) return g.error!;
    const p = upsertProgress(d, g.u.id, materialId);
    p.dibukaAt = nowIso();
    g.e.lastMaterialId = materialId;
    g.e.lastActiveAt = nowIso();
    return { ok: true as const };
  });
}

/** Learning heartbeat (F-09): ≤ 30 s of active time per beat. */
export function heartbeat(materialId: string, detik: number) {
  update((d) => {
    const u = requireUser(d);
    if (!u) return;
    const day = wibDayKey(Date.now());
    const add = Math.max(0, Math.min(30, Math.round(detik)));
    const row = d.activity.find((a) => a.userId === u.id && a.tanggal === day);
    if (row) row.detik += add;
    else d.activity.push({ userId: u.id, tanggal: day, detik: add });
    const loc = locate(d, materialId);
    const e = loc && enrollmentFor(d, u.id, loc.batch.id);
    if (e) e.lastActiveAt = nowIso();
  });
}

export function saveScroll(materialId: string, ratio: number) {
  update((d) => {
    const u = requireUser(d);
    if (!u) return;
    const p = d.progress.find((x) => x.userId === u.id && x.materialId === materialId);
    if (p && p.status !== "selesai") p.posisiScroll = Math.max(0, Math.min(1, ratio));
  });
}

function markComplete(d: PortalState, userId: string, materialId: string) {
  const p = upsertProgress(d, userId, materialId);
  if (p.status !== "selesai") {
    p.status = "selesai";
    p.completedAt = nowIso();
  }
  checkCourseCompletion(d, userId, materialId);
}

/** BR-06: complete when every active material is done (+ evaluation if required). */
function checkCourseCompletion(d: PortalState, userId: string, materialId: string) {
  const loc = locate(d, materialId);
  if (!loc) return;
  const e = enrollmentFor(d, userId, loc.batch.id);
  if (!e || e.status !== "ongoing") return;
  const pmap = progressMap(d, userId);
  const allDone = activeMaterials(loc.batch).every((m) => pmap[m.id]?.status === "selesai");
  if (!allDone) return;
  if (loc.batch.wajibEvaluasi && !e.evaluasi) return; // evaluation form shows in the learning room
  e.status = "completed";
  e.completedAt = nowIso();
  const course = d.courses.find((c) => c.id === loc.batch.courseId)!;
  issueCertificate(d, { userId, sourceType: "course", sourceId: course.id, kode: course.kode, judul: course.judul, jp: course.jp, batchId: loc.batch.id });
}

export function completeReading(materialId: string): ActionResult {
  return update((d) => {
    const g = guardMaterial(d, materialId);
    if ("error" in g) return g.error!;
    if (g.material.tipe !== "reading") return fail("Bukan materi bacaan.");
    markComplete(d, g.u.id, materialId);
    return { ok: true as const };
  });
}

/** Video heartbeat (F-11) with server-side range validation. */
export function videoProgress(materialId: string, position: number, ranges: Range[], elapsedSec: number): ActionResult<{ completed: boolean; anomaly: boolean; ranges: Range[] }> {
  return update((d) => {
    const g = guardMaterial(d, materialId);
    if ("error" in g) return g.error!;
    const v = g.material.video;
    if (!v) return fail("Bukan materi video.");
    const p = upsertProgress(d, g.u.id, materialId);
    const res = acceptVideoHeartbeat(p.watchedRanges ?? [], ranges, elapsedSec, v.durasiDetik);
    if (res.ignored) return { ok: true as const, completed: p.status === "selesai", anomaly: false, ranges: p.watchedRanges ?? [] };
    p.watchedRanges = res.ranges;
    p.posisi = Math.min(position, v.durasiDetik);
    if (res.anomaly) p.anomali = (p.anomali ?? 0) + 1;
    const done = isVideoComplete(res.ranges, v.durasiDetik, v.ambang);
    if (done) markComplete(d, g.u.id, materialId);
    return { ok: true as const, completed: done || p.status === "selesai", anomaly: res.anomaly, ranges: res.ranges };
  });
}

export function submitCourseEvaluation(batchId: string, rating: number, saran?: string): ActionResult {
  return update((d) => {
    const u = requireUser(d);
    if (!u) return fail("Silakan login.");
    const e = enrollmentFor(d, u.id, batchId);
    if (!e) return fail("Enrollment tidak ditemukan.");
    e.evaluasi = { rating, saran, at: nowIso() };
    const batch = d.batches.find((b) => b.id === batchId)!;
    const last = activeMaterials(batch).at(-1);
    if (last) checkCourseCompletion(d, u.id, last.id);
    return { ok: true as const };
  });
}

// ------------------------------------------------------------------ Quiz

/** Simulates the scheduled job that auto-submits attempts whose time ran out. */
export function sweepExpiredAttempts() {
  const due = getState().attempts.some((a) => a.status === "berjalan" && a.batasAt && Date.parse(a.batasAt) <= Date.now());
  if (!due) return false;
  return update((d) => {
    let changed = false;
    for (const a of d.attempts) {
      if (a.status === "berjalan" && a.batasAt && Date.parse(a.batasAt) <= Date.now()) {
        finalizeAttempt(d, a, "habis_waktu");
        changed = true;
      }
    }
    return changed;
  });
}

export function startQuiz(materialId: string): ActionResult<{ attemptId: string }> {
  return update((d) => {
    const g = guardMaterial(d, materialId);
    if ("error" in g) return g.error!;
    const quiz = g.material.quiz;
    if (!quiz) return fail("Bukan quiz.");
    const mine = d.attempts.filter((a) => a.userId === g.u.id && a.materialId === materialId);
    const status = quizStatus({
      material: g.material,
      module: g.module,
      kkm: g.batch.kkm,
      attempts: mine,
      grants: d.grants.filter((x) => x.userId === g.u.id && x.materialId === materialId),
      progress: progressMap(d, g.u.id),
      now: Date.now(),
    });
    if (status.ongoing) return { ok: true as const, attemptId: status.ongoing.id }; // same attempt across tabs
    if (!status.canStart) return fail(status.blockReason ?? "Quiz tidak bisa dimulai.", status.inRemedial ? "cooldown_active" : "quiz_locked");
    const seedNum = Date.now() % 2147483647;
    const ids = quiz.questionIds.filter((id) => d.questions.find((q) => q.id === id)?.aktif !== false);
    const order = quiz.acakSoal ? seededShuffle(ids, seedNum) : ids;
    const opsiOrder: Record<string, number[]> = {};
    for (const qid of order) {
      const q = d.questions.find((x) => x.id === qid)!;
      const idx = q.opsi.map((_, i) => i);
      opsiOrder[qid] = quiz.acakOpsi && q.tipe === "pg" ? seededShuffle(idx, seedNum + qid.length * 31 + idx.length) : idx;
    }
    const attempt: QuizAttempt = {
      id: newId("att"),
      userId: g.u.id,
      materialId,
      percobaanKe: mine.length + 1,
      siklusRemedial: status.nextCycle,
      status: "berjalan",
      mulaiAt: nowIso(),
      batasAt: quiz.waktuMenit ? new Date(Date.now() + quiz.waktuMenit * 6e4).toISOString() : undefined,
      order,
      opsiOrder,
      jawaban: {},
      ragu: [],
    };
    d.attempts.push(attempt);
    return { ok: true as const, attemptId: attempt.id };
  });
}

/** Autosave per answer (PUT /attempts/{id}/answers). */
export function answerQuestion(attemptId: string, questionId: string, optionIndex: number) {
  update((d) => {
    const a = d.attempts.find((x) => x.id === attemptId);
    if (!a || a.status !== "berjalan") return;
    if (a.batasAt && Date.parse(a.batasAt) <= Date.now()) return finalizeAttempt(d, a, "habis_waktu");
    a.jawaban[questionId] = optionIndex;
  });
}

export function toggleRagu(attemptId: string, questionId: string) {
  update((d) => {
    const a = d.attempts.find((x) => x.id === attemptId);
    if (!a || a.status !== "berjalan") return;
    a.ragu = a.ragu.includes(questionId) ? a.ragu.filter((x) => x !== questionId) : [...a.ragu, questionId];
  });
}

function finalizeAttempt(d: PortalState, a: QuizAttempt, status: "disubmit" | "habis_waktu") {
  const loc = locate(d, a.materialId)!;
  const qs = a.order.map((id) => d.questions.find((q) => q.id === id)!).filter(Boolean);
  a.nilai = scoreQuiz(qs, a.jawaban);
  a.status = status;
  a.submittedAt = nowIso();
  const quiz = loc.material.quiz!;
  if (quiz.jenis === "pre" || a.nilai >= loc.batch.kkm) markComplete(d, a.userId, a.materialId);
}

export function submitQuiz(attemptId: string): ActionResult<{ nilai: number; lulus: boolean }> {
  return update((d) => {
    const a = d.attempts.find((x) => x.id === attemptId);
    if (!a) return fail("Percobaan tidak ditemukan.");
    if (a.status === "berjalan") finalizeAttempt(d, a, a.batasAt && Date.parse(a.batasAt) <= Date.now() ? "habis_waktu" : "disubmit");
    const loc = locate(d, a.materialId)!;
    const lulus = loc.material.quiz!.jenis === "pre" || (a.nilai ?? 0) >= loc.batch.kkm;
    return { ok: true as const, nilai: a.nilai ?? 0, lulus };
  });
}

export { ADMIN_GRANT_CYCLE };

// =============================================================== Webinar

export function registerWebinar(webinarId: string): ActionResult<{ status: "terdaftar" | "waitlist"; urutan?: number }> {
  return update((d) => {
    const u = requireUser(d);
    if (!u) return fail("Silakan login untuk mendaftar.", "unauthenticated");
    if (!u.profilLengkapAt) return fail("Lengkapi profil dulu untuk melanjutkan.", "profile_incomplete");
    const w = d.webinars.find((x) => x.id === webinarId && x.status === "published");
    if (!w) return fail("Webinar tidak ditemukan.");
    const existing = d.registrations.find((r) => r.webinarId === w.id && r.userId === u.id && r.status !== "batal");
    if (existing) return { ok: true as const, status: existing.status === "waitlist" ? "waitlist" : "terdaftar", urutan: existing.urutanWaitlist };
    const counts = webinarCounts(d, w.id);
    const st = webinarStatus(w, counts.terdaftar, Date.now());
    if (st === "done") return fail("Webinar sudah selesai.");
    const full = w.kuota != null && counts.terdaftar >= w.kuota;
    // Re-use a cancelled row to keep (webinar_id, user_id) unique.
    const old = d.registrations.find((r) => r.webinarId === w.id && r.userId === u.id);
    const row = old ?? { id: newId("r"), webinarId: w.id, userId: u.id, status: "terdaftar" as const, registeredAt: nowIso() };
    if (!old) d.registrations.push(row);
    row.registeredAt = nowIso();
    if (full) {
      const urutan = counts.waitlist + 1;
      Object.assign(row, { status: "waitlist", urutanWaitlist: urutan });
      notify(d, u.id, "Anda masuk waitlist", `${w.judul} penuh. Anda di urutan ${urutan} waitlist.`, `${BASE}/dashboard/webinar`);
      return { ok: true as const, status: "waitlist" as const, urutan };
    }
    Object.assign(row, { status: "terdaftar", urutanWaitlist: undefined });
    notify(d, u.id, "Pendaftaran webinar berhasil", `Anda terdaftar di ${w.judul}. Pengingat dikirim H-1 dan 1 jam sebelum mulai.`, `${BASE}/dashboard/webinar`);
    return { ok: true as const, status: "terdaftar" as const };
  });
}

export function cancelWebinar(webinarId: string): ActionResult {
  return update((d) => {
    const u = requireUser(d);
    if (!u) return fail("Silakan login.");
    const w = d.webinars.find((x) => x.id === webinarId)!;
    const row = d.registrations.find((r) => r.webinarId === webinarId && r.userId === u.id && r.status !== "batal");
    if (!row) return fail("Anda tidak terdaftar.");
    if (!canCancelRegistration(w, Date.now())) return fail("Pembatalan hanya bisa sampai 1 jam sebelum mulai.");
    const wasSeat = row.status === "terdaftar";
    row.status = "batal";
    row.urutanWaitlist = undefined;
    // Re-number waitlist; promote the head if a seat opened (stops 1 h before start).
    const queue = d.registrations.filter((r) => r.webinarId === webinarId && r.status === "waitlist").sort((a, b) => (a.urutanWaitlist ?? 0) - (b.urutanWaitlist ?? 0));
    if (wasSeat && queue.length && canCancelRegistration(w, Date.now())) {
      const head = queue.shift()!;
      head.status = "terdaftar";
      head.urutanWaitlist = undefined;
      notify(d, head.userId, "Anda dapat kursi webinar", `Kursi ${w.judul} tersedia untuk Anda dari waitlist.`, `${BASE}/dashboard/webinar`);
    }
    queue.forEach((r, i) => (r.urutanWaitlist = i + 1));
    return { ok: true as const };
  });
}

export function joinWebinar(webinarId: string): ActionResult<{ link: string }> {
  return update((d) => {
    const u = requireUser(d);
    if (!u) return fail("Silakan login.");
    const w = d.webinars.find((x) => x.id === webinarId)!;
    const row = d.registrations.find((r) => r.webinarId === webinarId && r.userId === u.id && (r.status === "terdaftar" || r.status === "hadir"));
    if (!row) return fail("Link meeting hanya untuk peserta terdaftar.");
    if (webinarStatus(w, 0, Date.now()) !== "live") return fail("Tombol Gabung aktif saat webinar berlangsung.");
    row.joinAt ??= nowIso();
    return { ok: true as const, link: w.linkMeeting };
  });
}

export function submitAttendance(webinarId: string, tahap: "awal" | "akhir", kode: string): ActionResult<{ hadir: boolean }> {
  return update((d) => {
    const u = requireUser(d);
    if (!u) return fail("Silakan login.");
    const w = d.webinars.find((x) => x.id === webinarId)!;
    const row = d.registrations.find((r) => r.webinarId === webinarId && r.userId === u.id && (r.status === "terdaftar" || r.status === "hadir"));
    if (!row) return fail("Anda tidak terdaftar.");
    if (!row.joinAt) return fail("Buka tombol Gabung terlebih dahulu (syarat presensi).");
    const win = presensiWindow(w, tahap);
    const now = Date.now();
    if (now < win.start || now > win.end) return fail(`Presensi ${tahap} ditutup atau belum dibuka.`);
    const expected = tahap === "awal" ? w.kodeAwal : w.kodeAkhir;
    if (kode.trim().toUpperCase() !== expected) return fail("Kode presensi salah.");
    if (tahap === "awal") row.presensiAwalAt ??= nowIso();
    else row.presensiAkhirAt ??= nowIso();
    const hadir = !!(row.presensiAwalAt && row.presensiAkhirAt);
    if (hadir) {
      row.status = "hadir";
      maybeIssueWebinarCert(d, row.userId, w.id);
    }
    return { ok: true as const, hadir };
  });
}

function maybeIssueWebinarCert(d: PortalState, userId: string, webinarId: string) {
  const w = d.webinars.find((x) => x.id === webinarId)!;
  const row = d.registrations.find((r) => r.webinarId === webinarId && r.userId === userId)!;
  if (row.status !== "hadir" || !w.certTemplateId) return;
  if (w.wajibEvaluasi && !row.evaluasi) return;
  issueCertificate(d, { userId, sourceType: "webinar", sourceId: w.id, kode: w.kode, judul: w.judul, jp: w.jp ?? 0 });
}

export function evaluateWebinar(webinarId: string, rating: number, saran?: string): ActionResult {
  return update((d) => {
    const u = requireUser(d);
    if (!u) return fail("Silakan login.");
    const row = d.registrations.find((r) => r.webinarId === webinarId && r.userId === u.id);
    if (!row) return fail("Anda tidak terdaftar.");
    row.evaluasi = { rating, saran, at: nowIso() };
    maybeIssueWebinarCert(d, u.id, webinarId);
    return { ok: true as const };
  });
}

// ===================================================== Profile & notifs

export function markAllNotificationsRead() {
  update((d) => {
    const u = sessionUser(d);
    if (!u) return;
    for (const n of d.notifications) if (n.userId === u.id && !n.readAt) n.readAt = nowIso();
  });
}

export function markNotificationRead(id: string) {
  update((d) => {
    const n = d.notifications.find((x) => x.id === id);
    if (n && !n.readAt) n.readAt = nowIso();
  });
}

export function updateProfile(input: { nama: string; noHp?: string; jabatan?: string; instansiId?: string; notifEmailOpsional?: boolean }): ActionResult {
  return update((d) => {
    const u = sessionUser(d);
    if (!u) return fail("Silakan login.");
    if (input.nama.trim().length < 3 || input.nama.trim().length > 100) return fail("Nama 3–100 karakter.");
    Object.assign(u, { ...input, nama: input.nama.trim() });
    return { ok: true as const };
  });
}

export function changePassword(oldPw: string, newPw: string): ActionResult {
  return update((d) => {
    const u = sessionUser(d);
    if (!u) return fail("Silakan login.");
    if (u.password !== oldPw) return fail("Password lama salah.");
    if (!isStrongPassword(newPw)) return fail("Password minimal 8 karakter dengan huruf besar, huruf kecil, dan angka.");
    u.password = newPw;
    return { ok: true as const };
  });
}

export function requestAccountDeletion(password: string, alasan?: string): ActionResult {
  return update((d) => {
    const u = sessionUser(d);
    if (!u) return fail("Silakan login.");
    if (u.password !== password) return fail("Password salah.");
    u.deletionRequest = { status: "pending", alasan, at: nowIso() };
    return { ok: true as const };
  });
}

/** Personal-data export (UU PDP subject-access right). */
export function exportMyData(d: PortalState) {
  const u = d.session && d.users.find((x) => x.id === d.session!.userId);
  if (!u) return null;
  const { password: _pw, ...profile } = u;
  void _pw;
  return {
    diekspor: nowIso(),
    profil: { ...profile, instansi: d.instansi.find((i) => i.id === u.instansiId)?.nama },
    enrollment: d.enrollments.filter((e) => e.userId === u.id),
    webinar: d.registrations.filter((r) => r.userId === u.id),
    sertifikat: d.certificates.filter((c) => c.userId === u.id).map(({ token: _t, ...c }) => c),
    aktivitas: d.activity.filter((a) => a.userId === u.id),
  };
}

// =============================================================== Contact

export function sendContactMessage(input: Omit<ContactMessage, "id" | "status" | "at">): ActionResult {
  return update((d) => {
    const recent = d.messages.filter((m) => m.email === input.email && Date.now() - Date.parse(m.at) < 36e5).length;
    if (recent >= 3) return fail("Terlalu banyak pesan. Coba lagi dalam satu jam.", "rate_limited");
    d.messages.unshift({ ...input, id: newId("msg"), status: "baru", at: nowIso() });
    return { ok: true as const };
  });
}

/** Re-exported for pages that need to reason about module-level remedial rules. */
export { moduleOf };
