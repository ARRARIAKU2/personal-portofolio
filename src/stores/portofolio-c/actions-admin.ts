"use client";
// Write-side for the admin panel (F-17–F-27). Every action checks the access
// matrix server-style (admin session with 2FA; super_admin where required) and
// appends an audit entry (F-26, append-only).
import { activeMaterials, slugify } from "@/lib/portofolio-c/rules";
import type {
  Album,
  AuditAction,
  Banner,
  CertTemplate,
  ContactMessage,
  ContentStatus,
  Course,
  CourseBatch,
  Material,
  MaterialType,
  News,
  Official,
  Page,
  PortalState,
  Question,
  Role,
  Settings,
  User,
  Webinar,
} from "@/types/portofolio-c";
import { issueCertificate } from "./actions";
import { BASE } from "./selectors";
import { type ActionResult, audit, fail, newId, notify, sessionUser, update } from "./store";

const nowIso = () => new Date().toISOString();
type Fail = { ok: false; error: string; code?: string };

function guard(d: PortalState, superOnly = false): User | Fail {
  const u = sessionUser(d);
  if (!u || !d.session?.twoFactorPassed || (u.role !== "admin_konten" && u.role !== "super_admin"))
    return fail("Sesi admin tidak valid. Login ulang dengan 2FA.", "forbidden");
  if (superOnly && u.role !== "super_admin") return fail("Hanya Super Admin yang dapat melakukan aksi ini.", "forbidden");
  return u;
}
const isFail = (x: unknown): x is Fail => typeof x === "object" && x !== null && (x as Fail).ok === false;

/** Run an admin write: guard, mutate, audit. */
function adminWrite<T extends object = object>(
  superOnly: boolean,
  fn: (d: PortalState, admin: User) => ActionResult<T>,
): ActionResult<T> {
  return update((d) => {
    const g = guard(d, superOnly);
    if (isFail(g)) return g;
    return fn(d, g);
  });
}

const ok = <T extends object>(x?: T) => ({ ok: true as const, ...(x ?? ({} as T)) });

export function batchHasLearners(d: PortalState, batchId: string) {
  return d.enrollments.some((e) => e.batchId === batchId && e.status !== "rejected");
}

// ================================================================ Users (F-19)

export interface UserInput {
  nama: string;
  email: string;
  role: Role;
  kategori?: "asn" | "non_asn";
  nip?: string;
  instansiId?: string;
  noHp?: string;
  jabatan?: string;
}

function validateUser(d: PortalState, input: UserInput, selfId?: string): string | undefined {
  if (input.nama.trim().length < 3 || input.nama.trim().length > 100) return "Nama 3–100 karakter.";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.email)) return "Format email tidak valid.";
  if (d.users.some((u) => u.id !== selfId && u.status !== "anonymized" && u.email.toLowerCase() === input.email.toLowerCase())) return "Email sudah dipakai.";
  if (input.kategori === "asn") {
    if (!/^\d{18}$/.test(input.nip ?? "")) return "NIP wajib 18 digit untuk ASN.";
    if (d.users.some((u) => u.id !== selfId && u.nip === input.nip)) return "NIP sudah dipakai.";
  }
  return undefined;
}

export function createUser(input: UserInput) {
  return adminWrite(true, (d) => {
    const err = validateUser(d, input);
    if (err) return fail(err);
    const id = newId("u");
    const temp = `Arunika${Math.floor(1000 + Math.random() * 9000)}`;
    const user: User = {
      id,
      nama: input.nama.trim(),
      email: input.email.trim().toLowerCase(),
      password: temp,
      role: input.role,
      status: "active",
      kategori: input.kategori,
      nip: input.kategori === "asn" ? input.nip : undefined,
      instansiId: input.instansiId,
      noHp: input.noHp,
      jabatan: input.jabatan,
      profilLengkapAt: input.kategori && input.instansiId && input.noHp ? nowIso() : undefined,
      twoFactorEnabled: false,
      createdAt: nowIso(),
      failedLogins: 0,
      loginHistory: [],
      notifEmailOpsional: true,
    };
    d.users.push(user);
    audit(d, "create", "user", id, `Menambah pengguna ${user.nama} (${user.role})`, undefined, { email: user.email, role: user.role });
    return ok({ tempPassword: temp });
  });
}

export function editUser(id: string, input: UserInput) {
  return adminWrite(true, (d, admin) => {
    const u = d.users.find((x) => x.id === id);
    if (!u) return fail("Pengguna tidak ditemukan.");
    const err = validateUser(d, input, id);
    if (err) return fail(err);
    if (input.role !== u.role) {
      const r = roleChangeError(d, admin, u, input.role);
      if (r) return fail(r);
    }
    const before = { nama: u.nama, email: u.email, role: u.role, nip: u.nip, instansiId: u.instansiId };
    Object.assign(u, { ...input, nama: input.nama.trim(), email: input.email.trim().toLowerCase(), nip: input.kategori === "asn" ? input.nip : undefined });
    audit(d, "update", "user", id, `Mengubah data ${u.nama}`, before, { nama: u.nama, email: u.email, role: u.role, nip: u.nip, instansiId: u.instansiId });
    return ok();
  });
}

function roleChangeError(d: PortalState, admin: User, u: User, role: Role): string | undefined {
  if (u.id === admin.id) return "Tidak bisa mengubah role akun sendiri.";
  if (u.role === "super_admin" && role !== "super_admin") {
    const others = d.users.filter((x) => x.role === "super_admin" && x.status === "active" && x.id !== u.id);
    if (!others.length) return "Sistem harus menyisakan minimal satu Super Admin aktif.";
  }
  return undefined;
}

export function setRole(id: string, role: Role) {
  return adminWrite(true, (d, admin) => {
    const u = d.users.find((x) => x.id === id);
    if (!u) return fail("Pengguna tidak ditemukan.");
    const err = roleChangeError(d, admin, u, role);
    if (err) return fail(err);
    const before = u.role;
    u.role = role;
    if (role !== "user") u.twoFactorEnabled = false; // must set up 2FA on next login
    audit(d, "update", "user", id, `Mengubah role ${u.nama}: ${before} → ${role}`, { role: before }, { role });
    return ok();
  });
}

export function resetPassword(id: string) {
  return adminWrite(true, (d) => {
    const u = d.users.find((x) => x.id === id);
    if (!u) return fail("Pengguna tidak ditemukan.");
    audit(d, "update", "user", id, `Mengirim link reset password ke ${u.email}`);
    return ok();
  });
}

export function reset2fa(id: string) {
  return adminWrite(true, (d) => {
    const u = d.users.find((x) => x.id === id);
    if (!u) return fail("Pengguna tidak ditemukan.");
    u.twoFactorEnabled = false;
    audit(d, "reset_2fa", "user", id, `Reset 2FA ${u.nama}`);
    return ok();
  });
}

export function setUserActive(id: string, active: boolean) {
  return adminWrite(true, (d, admin) => {
    const u = d.users.find((x) => x.id === id);
    if (!u || u.status === "anonymized") return fail("Pengguna tidak ditemukan.");
    if (u.id === admin.id) return fail("Tidak bisa menonaktifkan akun sendiri.");
    if (!active && u.role === "super_admin" && !d.users.some((x) => x.id !== id && x.role === "super_admin" && x.status === "active"))
      return fail("Sistem harus menyisakan minimal satu Super Admin aktif.");
    const before = u.status;
    u.status = active ? "active" : "inactive";
    audit(d, "update", "user", id, `${active ? "Mengaktifkan" : "Menonaktifkan"} ${u.nama}`, { status: before }, { status: u.status });
    return ok();
  });
}

export function viewNik(id: string) {
  return adminWrite(true, (d) => {
    const u = d.users.find((x) => x.id === id);
    if (!u) return fail("Pengguna tidak ditemukan.");
    audit(d, "view_nik", "user", id, `Melihat NIP/NIK lengkap ${u.nama}`);
    return ok({ value: u.nip ?? "" });
  });
}

export function grantQuizAttempt(userId: string, materialId: string, tambahan = 1) {
  return adminWrite(false, (d) => {
    d.grants.push({ userId, materialId, tambahan, at: nowIso() });
    notify(d, userId, "Percobaan quiz ditambah", `Admin menambah ${tambahan} percobaan quiz untuk Anda.`, `${BASE}/dashboard/kursus`);
    audit(d, "update", "quiz_attempt", `${userId}:${materialId}`, `Menambah ${tambahan} percobaan quiz`);
    return ok();
  });
}

export function revokeCertificate(id: string, alasan: string) {
  return adminWrite(true, (d) => {
    const c = d.certificates.find((x) => x.id === id);
    if (!c) return fail("Sertifikat tidak ditemukan.");
    if (alasan.trim().length < 5) return fail("Alasan pencabutan wajib diisi.");
    c.status = "dicabut";
    c.alasanCabut = alasan.trim();
    c.revokedAt = nowIso();
    notify(d, c.userId, "Sertifikat dicabut", `Sertifikat ${c.snapshot.judul} dicabut: ${c.alasanCabut}`, `${BASE}/dashboard/sertifikat`);
    audit(d, "revoke_cert", "certificate", c.nomor, `Mencabut sertifikat ${c.nomor}: ${c.alasanCabut}`, { status: "sah" }, { status: "dicabut", alasan: c.alasanCabut });
    return ok();
  });
}

export function restoreCertificate(id: string, alasan: string) {
  return adminWrite(true, (d) => {
    const c = d.certificates.find((x) => x.id === id);
    if (!c) return fail("Sertifikat tidak ditemukan.");
    if (alasan.trim().length < 5) return fail("Alasan pemulihan wajib diisi.");
    c.status = "sah";
    c.alasanCabut = undefined;
    c.revokedAt = undefined;
    audit(d, "update", "certificate", c.nomor, `Memulihkan sertifikat ${c.nomor}: ${alasan.trim()}`, { status: "dicabut" }, { status: "sah" });
    return ok();
  });
}

/** Re-issue after a name correction: same number & QR token, version + 1. */
export function reissueCertificate(id: string) {
  return adminWrite(false, (d) => {
    const c = d.certificates.find((x) => x.id === id);
    if (!c) return fail("Sertifikat tidak ditemukan.");
    const u = d.users.find((x) => x.id === c.userId);
    if (!u || u.status === "anonymized") return fail("Akun pemilik sudah dianonimisasi.");
    const before = { ...c.snapshot, versi: c.versi };
    c.versi += 1;
    c.snapshot = { ...c.snapshot, nama: u.nama, nipMasked: u.nip ? `${u.nip.slice(0, 4)}${"*".repeat(u.nip.length - 8)}${u.nip.slice(-4)}` : undefined };
    notify(d, u.id, "Sertifikat diterbitkan ulang", `Sertifikat ${c.snapshot.judul} versi ${c.versi} tersedia.`, `${BASE}/dashboard/sertifikat`);
    audit(d, "update", "certificate", c.nomor, `Menerbitkan ulang ${c.nomor} (versi ${c.versi})`, before, { ...c.snapshot, versi: c.versi });
    return ok();
  });
}

export function processDeletion(userId: string, approve: boolean, alasanTolak?: string) {
  return adminWrite(true, (d) => {
    const u = d.users.find((x) => x.id === userId);
    if (!u?.deletionRequest || u.deletionRequest.status !== "pending") return fail("Tidak ada permintaan yang menunggu.");
    if (!approve) {
      if (!alasanTolak?.trim()) return fail("Alasan penolakan wajib diisi.");
      u.deletionRequest = { ...u.deletionRequest, status: "rejected", alasanTolak: alasanTolak.trim() };
      audit(d, "update", "user", userId, `Menolak permintaan hapus akun ${u.nama}`);
      return ok();
    }
    const nama = u.nama;
    // Anonymise: certificate snapshots stay intact for third-party verification.
    Object.assign(u, {
      nama: `Pengguna anonim ${u.id.slice(-4)}`,
      email: `anon-${u.id}@anonim.invalid`,
      noHp: undefined,
      nip: undefined,
      jabatan: undefined,
      loginHistory: [],
      status: "anonymized",
      deletionRequest: { ...u.deletionRequest, status: "approved" },
    });
    if (d.session?.userId === u.id) d.session = null;
    audit(d, "anonymize", "user", userId, `Menganonimisasi akun ${nama}`);
    return ok();
  });
}

export function hasLearningActivity(d: PortalState, userId: string) {
  return (
    d.enrollments.some((e) => e.userId === userId) ||
    d.progress.some((p) => p.userId === userId) ||
    d.registrations.some((r) => r.userId === userId) ||
    d.certificates.some((c) => c.userId === userId)
  );
}

export function deleteUser(id: string, confirmName: string) {
  return adminWrite(true, (d, admin) => {
    const u = d.users.find((x) => x.id === id);
    if (!u) return fail("Pengguna tidak ditemukan.");
    if (u.id === admin.id) return fail("Tidak bisa menghapus akun sendiri.");
    if (confirmName.trim() !== u.nama) return fail("Ketik nama pengguna persis untuk konfirmasi.");
    if (hasLearningActivity(d, id)) return fail("Pengguna punya aktivitas belajar — nonaktifkan saja.");
    if (u.role === "super_admin" && !d.users.some((x) => x.id !== id && x.role === "super_admin" && x.status === "active"))
      return fail("Sistem harus menyisakan minimal satu Super Admin aktif.");
    d.users = d.users.filter((x) => x.id !== id);
    audit(d, "delete", "user", id, `Menghapus pengguna ${u.nama}`, { email: u.email });
    return ok();
  });
}

export interface ImportRow {
  line: number;
  nama: string;
  email: string;
  kategori: string;
  nip: string;
  instansi: string;
  noHp: string;
  errors: string[];
}

/** Dry-run parser for the bulk user import (max 1.000 rows). */
export function parseUserImport(d: PortalState, text: string): ImportRow[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines[0]?.toLowerCase().startsWith("nama")) lines.shift();
  const seenEmail = new Set<string>();
  const seenNip = new Set<string>();
  return lines.slice(0, 1000).map((l, i) => {
    const [nama = "", email = "", kategori = "", nip = "", instansi = "", noHp = ""] = l.split(/[;,\t]/).map((x) => x.trim());
    const errors: string[] = [];
    if (nama.length < 3) errors.push("nama < 3 karakter");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.push("email tidak valid");
    else if (seenEmail.has(email.toLowerCase()) || d.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) errors.push("email duplikat");
    const kat = kategori.toLowerCase().replace("-", "_");
    if (kat !== "asn" && kat !== "non_asn") errors.push("kategori harus ASN / Non-ASN");
    if (kat === "asn") {
      if (!/^\d{18}$/.test(nip)) errors.push("NIP 18 digit");
      else if (seenNip.has(nip) || d.users.some((u) => u.nip === nip)) errors.push("NIP duplikat");
    }
    if (noHp && !/^(\+62|08)\d{8,13}$/.test(noHp)) errors.push("No. HP tidak valid");
    seenEmail.add(email.toLowerCase());
    if (nip) seenNip.add(nip);
    return { line: i + 1, nama, email, kategori: kat, nip, instansi, noHp, errors };
  });
}

export function importUsers(rows: ImportRow[]) {
  return adminWrite(true, (d) => {
    const valid = rows.filter((r) => !r.errors.length);
    for (const r of valid) {
      let ins = d.instansi.find((i) => i.nama.toLowerCase() === r.instansi.toLowerCase());
      if (!ins && r.instansi) {
        ins = { id: newId("ins"), nama: r.instansi };
        d.instansi.push(ins);
      }
      d.users.push({
        id: newId("u"),
        nama: r.nama,
        email: r.email.toLowerCase(),
        password: `Arunika${Math.floor(1000 + Math.random() * 9000)}`,
        role: "user",
        status: "active",
        kategori: r.kategori as "asn" | "non_asn",
        nip: r.kategori === "asn" ? r.nip : undefined,
        instansiId: ins?.id,
        noHp: r.noHp || undefined,
        profilLengkapAt: ins && r.noHp ? nowIso() : undefined,
        twoFactorEnabled: false,
        createdAt: nowIso(),
        failedLogins: 0,
        loginHistory: [],
        notifEmailOpsional: true,
      });
    }
    audit(d, "create", "user", "import", `Import ${valid.length} pengguna dari Excel`);
    return ok({ count: valid.length });
  });
}

// ======================================================= Enrollment (F-21/18)

export function approveEnrollments(ids: string[]) {
  return adminWrite(false, (d) => {
    let n = 0;
    for (const id of ids) {
      const e = d.enrollments.find((x) => x.id === id && x.status === "pending");
      if (!e) continue;
      const batch = d.batches.find((b) => b.id === e.batchId)!;
      const course = d.courses.find((c) => c.id === batch.courseId)!;
      e.status = "ongoing";
      e.batasSelesai = batch.batasSelesai ?? (batch.batasHari ? new Date(Date.now() + batch.batasHari * 864e5).toISOString() : undefined);
      e.lastActiveAt = nowIso();
      notify(d, e.userId, "Pengajuan enroll disetujui", `Anda sudah bisa mulai belajar ${course.judul}.`, `${BASE}/dashboard`);
      n++;
    }
    audit(d, "approve_enroll", "enrollment", ids.join(","), `Menyetujui ${n} pengajuan enroll`);
    return ok({ count: n });
  });
}

export function rejectEnrollments(ids: string[], alasan: string) {
  return adminWrite(false, (d) => {
    if (alasan.trim().length < 5) return fail("Alasan penolakan wajib diisi.");
    let n = 0;
    for (const id of ids) {
      const e = d.enrollments.find((x) => x.id === id && x.status === "pending");
      if (!e) continue;
      const batch = d.batches.find((b) => b.id === e.batchId)!;
      const course = d.courses.find((c) => c.id === batch.courseId)!;
      e.status = "rejected";
      e.alasanTolak = alasan.trim();
      notify(d, e.userId, "Pengajuan enroll ditolak", `${course.judul}: ${e.alasanTolak}`);
      n++;
    }
    audit(d, "reject_enroll", "enrollment", ids.join(","), `Menolak ${n} pengajuan enroll: ${alasan.trim()}`);
    return ok({ count: n });
  });
}

export function extendEnrollment(id: string, batasSelesai: string) {
  return adminWrite(false, (d) => {
    const e = d.enrollments.find((x) => x.id === id);
    if (!e) return fail("Enrollment tidak ditemukan.");
    if (Date.parse(batasSelesai) <= Date.now()) return fail("Batas baru harus di masa depan.");
    const before = { status: e.status, batasSelesai: e.batasSelesai };
    e.batasSelesai = batasSelesai;
    if (e.status === "expired") e.status = "ongoing";
    notify(d, e.userId, "Batas waktu diperpanjang", "Admin memperpanjang batas waktu kursus Anda.", `${BASE}/dashboard`);
    audit(d, "update", "enrollment", id, "Memperpanjang batas waktu peserta", before, { status: e.status, batasSelesai });
    return ok();
  });
}

/** Last reminder per `${userId}:${courseId}` — 1× per user per course per 3 days. */
const reminderLog = new Map<string, number>();

export function reminderAllowed(userId: string, courseId: string, now = Date.now()) {
  const last = reminderLog.get(`${userId}:${courseId}`);
  return !last || now - last >= 3 * 864e5;
}

export function sendReminders(userIds: string[], courseId: string) {
  return adminWrite(false, (d) => {
    const course = d.courses.find((c) => c.id === courseId);
    if (!course) return fail("Kursus tidak ditemukan.");
    let sent = 0;
    let skipped = 0;
    for (const uid of userIds) {
      if (!reminderAllowed(uid, courseId)) {
        skipped++;
        continue;
      }
      reminderLog.set(`${uid}:${courseId}`, Date.now());
      notify(d, uid, "Pengingat belajar", `Yuk lanjutkan ${course.judul} sebelum batas waktu angkatan.`, `${BASE}/dashboard`);
      sent++;
    }
    audit(d, "update", "reminder", courseId, `Mengirim ${sent} pengingat email (${skipped} dilewati)`);
    return ok({ sent, skipped });
  });
}

// ================================================================ Content (F-20)

export function savePage(slug: Page["slug"], patch: Pick<Page, "judul" | "konten" | "metaDescription" | "status">) {
  return adminWrite(false, (d) => {
    const p = d.pages.find((x) => x.slug === slug);
    if (!p) return fail("Halaman tidak ditemukan.");
    if (!patch.judul.trim()) return fail("Judul wajib diisi.");
    const before = { judul: p.judul, status: p.status };
    Object.assign(p, patch, { updatedAt: nowIso() });
    audit(d, patch.status === "published" && before.status !== "published" ? "publish" : "update", "page", slug, `Menyimpan halaman ${p.judul}`, before, { judul: p.judul, status: p.status });
    return ok();
  });
}

export type NewsInput = Omit<News, "id" | "publishedAt"> & { id?: string };

export function saveNews(input: NewsInput) {
  return adminWrite(false, (d) => {
    if (input.judul.trim().length < 5) return fail("Judul minimal 5 karakter.");
    const slug = slugify(input.slug || input.judul);
    if (!slug) return fail("Slug tidak valid.");
    if (d.news.some((n) => n.slug === slug && n.id !== input.id)) return fail("Slug sudah dipakai berita lain.");
    if (input.status === "scheduled" && (!input.scheduledAt || Date.parse(input.scheduledAt) <= Date.now())) return fail("Tanggal tayang harus di masa depan.");
    const existing = input.id ? d.news.find((n) => n.id === input.id) : undefined;
    const publishedAt = input.status === "published" ? existing?.publishedAt ?? nowIso() : existing?.publishedAt;
    if (existing) {
      const before = { judul: existing.judul, status: existing.status };
      Object.assign(existing, { ...input, slug, publishedAt });
      audit(d, input.status === "published" && before.status !== "published" ? "publish" : "update", "news", existing.id, `Menyimpan berita: ${existing.judul}`, before, { judul: existing.judul, status: existing.status });
      return ok({ id: existing.id });
    }
    const id = newId("news");
    d.news.unshift({ ...input, id, slug, publishedAt });
    audit(d, input.status === "published" ? "publish" : "create", "news", id, `Membuat berita: ${input.judul}`);
    return ok({ id });
  });
}

export function setNewsStatus(id: string, status: ContentStatus, scheduledAt?: string) {
  return adminWrite(false, (d) => {
    const n = d.news.find((x) => x.id === id);
    if (!n) return fail("Berita tidak ditemukan.");
    if (status === "scheduled" && (!scheduledAt || Date.parse(scheduledAt) <= Date.now())) return fail("Tanggal tayang harus di masa depan.");
    const before = n.status;
    n.status = status;
    if (status === "scheduled") n.scheduledAt = scheduledAt;
    if (status === "published") n.publishedAt = nowIso();
    audit(d, status === "published" ? "publish" : "update", "news", id, `Status berita "${n.judul}": ${before} → ${status}`, { status: before }, { status });
    return ok();
  });
}

export function deleteNews(id: string) {
  return adminWrite(false, (d) => {
    const n = d.news.find((x) => x.id === id);
    if (!n) return fail("Berita tidak ditemukan.");
    d.news = d.news.filter((x) => x.id !== id);
    audit(d, "delete", "news", id, `Menghapus berita: ${n.judul}`);
    return ok();
  });
}

export function saveBanner(input: Omit<Banner, "id" | "urutan"> & { id?: string }) {
  return adminWrite(false, (d) => {
    if (!input.judul.trim()) return fail("Judul banner wajib diisi.");
    const activeOthers = d.banners.filter((b) => b.aktif && b.id !== input.id).length;
    if (input.aktif && activeOthers >= 5) return fail("Maksimal 5 banner aktif.");
    const ex = input.id ? d.banners.find((b) => b.id === input.id) : undefined;
    if (ex) Object.assign(ex, input);
    else d.banners.push({ ...input, id: newId("bn"), urutan: d.banners.length + 1 });
    audit(d, ex ? "update" : "create", "banner", ex?.id ?? "baru", `${ex ? "Mengubah" : "Menambah"} banner: ${input.judul}`);
    return ok();
  });
}

export function moveBanner(id: string, dir: -1 | 1) {
  return adminWrite(false, (d) => {
    const list = [...d.banners].sort((a, b) => a.urutan - b.urutan);
    const i = list.findIndex((b) => b.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return ok();
    [list[i], list[j]] = [list[j]!, list[i]!];
    list.forEach((b, k) => (d.banners.find((x) => x.id === b.id)!.urutan = k + 1));
    audit(d, "update", "banner", id, "Mengubah urutan banner");
    return ok();
  });
}

export function deleteBanner(id: string) {
  return adminWrite(false, (d) => {
    const b = d.banners.find((x) => x.id === id);
    d.banners = d.banners.filter((x) => x.id !== id);
    audit(d, "delete", "banner", id, `Menghapus banner: ${b?.judul ?? id}`);
    return ok();
  });
}

export function saveOfficial(input: Omit<Official, "id"> & { id?: string }) {
  return adminWrite(false, (d) => {
    if (input.nama.trim().length < 3 || !input.jabatan.trim()) return fail("Nama dan jabatan wajib diisi.");
    if (!/^\d{18}$/.test(input.nip)) return fail("NIP 18 digit.");
    const ex = input.id ? d.officials.find((o) => o.id === input.id) : undefined;
    if (ex) Object.assign(ex, input);
    else d.officials.push({ ...input, id: newId("o") });
    audit(d, ex ? "update" : "create", "official", ex?.id ?? "baru", `${ex ? "Mengubah" : "Menambah"} pejabat: ${input.nama}`);
    return ok();
  });
}

export function deleteOfficial(id: string) {
  return adminWrite(false, (d) => {
    const o = d.officials.find((x) => x.id === id);
    d.officials = d.officials.filter((x) => x.id !== id).map((x) => (x.parentId === id ? { ...x, parentId: o?.parentId } : x));
    audit(d, "delete", "official", id, `Menghapus pejabat: ${o?.nama ?? id}`);
    return ok();
  });
}

export function saveAlbum(input: Omit<Album, "id"> & { id?: string }) {
  return adminWrite(false, (d) => {
    if (input.nama.trim().length < 3) return fail("Nama album wajib diisi.");
    const ex = input.id ? d.albums.find((a) => a.id === input.id) : undefined;
    if (ex) Object.assign(ex, input);
    else d.albums.unshift({ ...input, id: newId("al") });
    audit(d, ex ? "update" : "create", "album", ex?.id ?? "baru", `${ex ? "Mengubah" : "Menambah"} album: ${input.nama}`);
    return ok();
  });
}

export function deleteAlbum(id: string) {
  return adminWrite(false, (d) => {
    const a = d.albums.find((x) => x.id === id);
    d.albums = d.albums.filter((x) => x.id !== id);
    audit(d, "delete", "album", id, `Menghapus album: ${a?.nama ?? id}`);
    return ok();
  });
}

export function updateMessage(id: string, patch: Partial<Pick<ContactMessage, "status" | "catatan">>) {
  return adminWrite(false, (d) => {
    const m = d.messages.find((x) => x.id === id);
    if (!m) return fail("Pesan tidak ditemukan.");
    const before = { status: m.status };
    Object.assign(m, patch);
    audit(d, "update", "contact_message", id, `Memperbarui pesan dari ${m.nama}`, before, patch);
    return ok();
  });
}

export function replyMessage(id: string, balasan: string) {
  return adminWrite(false, (d) => {
    const m = d.messages.find((x) => x.id === id);
    if (!m) return fail("Pesan tidak ditemukan.");
    if (balasan.trim().length < 5) return fail("Balasan terlalu pendek.");
    m.status = "dibalas";
    m.catatan = `${m.catatan ? `${m.catatan}\n` : ""}Dibalas: ${balasan.trim()}`;
    audit(d, "update", "contact_message", id, `Membalas pesan ${m.nama} lewat email`);
    return ok();
  });
}

// ========================================================= Courses (F-21/22)

export type CourseInput = Omit<Course, "id" | "createdAt" | "status" | "slug"> & { id?: string };

export function saveCourse(input: CourseInput) {
  return adminWrite(false, (d) => {
    const judul = input.judul.trim();
    if (judul.length < 5 || judul.length > 150) return fail("Judul 5–150 karakter.");
    if (!/^[A-Z0-9]+(-[A-Z0-9]+)*$/.test(input.kode)) return fail("Kode hanya huruf besar, angka, dan tanda hubung.");
    if (d.courses.some((c) => c.kode === input.kode && c.id !== input.id)) return fail("Kode kursus sudah dipakai.");
    if (!Number.isInteger(input.jp) || input.jp < 1 || input.jp > 100) return fail("JP 1–100.");
    if (!input.deskripsi.trim() || !input.tujuan.length) return fail("Deskripsi dan tujuan pembelajaran wajib diisi.");
    const ex = input.id ? d.courses.find((c) => c.id === input.id) : undefined;
    if (ex) {
      const hasCert = d.certificates.some((c) => c.sourceType === "course" && c.sourceId === ex.id);
      if (hasCert && ex.kode !== input.kode) return fail("Kode kursus tidak bisa diubah setelah ada sertifikat terbit.");
      const before = { judul: ex.judul, kode: ex.kode, jp: ex.jp };
      Object.assign(ex, { ...input, judul });
      audit(d, "update", "course", ex.id, `Mengubah kursus ${judul}`, before, { judul, kode: input.kode, jp: input.jp });
      return ok({ id: ex.id });
    }
    let slug = slugify(judul);
    if (d.courses.some((c) => c.slug === slug)) slug = `${slug}-${d.courses.length + 1}`;
    const id = newId("c");
    d.courses.push({ ...input, judul, id, slug, status: "published", createdAt: nowIso() });
    d.batches.push(emptyBatch(d, id, 1));
    audit(d, "create", "course", id, `Membuat kursus ${judul}`);
    return ok({ id });
  });
}

function emptyBatch(d: PortalState, courseId: string, versi: number): CourseBatch {
  return {
    id: newId("b"),
    courseId,
    versi,
    label: `Angkatan ${versi} · ${new Date().getFullYear()}`,
    status: "draft",
    modeUrutan: "berurutan",
    kkm: d.settings.pembelajaran.kkm,
    target: "semua",
    approvalEnroll: false,
    wajibEvaluasi: false,
    modules: [],
  };
}

export function setCourseStatus(id: string, status: Course["status"]) {
  return adminWrite(false, (d) => {
    const c = d.courses.find((x) => x.id === id);
    if (!c) return fail("Kursus tidak ditemukan.");
    const before = c.status;
    c.status = status;
    if (status === "archived") d.batches.filter((b) => b.courseId === id && b.status === "open").forEach((b) => (b.status = "closed"));
    audit(d, status === "published" ? "publish" : "update", "course", id, `Status kursus ${c.judul}: ${before} → ${status}`, { status: before }, { status });
    return ok();
  });
}

export function deleteCourse(id: string) {
  return adminWrite(false, (d) => {
    const c = d.courses.find((x) => x.id === id);
    if (!c) return fail("Kursus tidak ditemukan.");
    const batchIds = d.batches.filter((b) => b.courseId === id).map((b) => b.id);
    if (batchIds.some((b) => batchHasLearners(d, b))) return fail("Kursus sudah punya peserta — hanya bisa diarsipkan.", "batch_has_learners");
    d.courses = d.courses.filter((x) => x.id !== id);
    d.batches = d.batches.filter((b) => b.courseId !== id);
    audit(d, "delete", "course", id, `Menghapus kursus ${c.judul}`);
    return ok();
  });
}

export function toggleFeatured(id: string) {
  return adminWrite(false, (d) => {
    const c = d.courses.find((x) => x.id === id);
    if (!c) return fail("Kursus tidak ditemukan.");
    c.unggulan = !c.unggulan;
    audit(d, "update", "course", id, `${c.unggulan ? "Menandai" : "Melepas"} unggulan: ${c.judul}`);
    return ok();
  });
}

export type BatchSettings = Pick<
  CourseBatch,
  "label" | "kkm" | "modeUrutan" | "target" | "approvalEnroll" | "daftarMulai" | "daftarSelesai" | "batasSelesai" | "batasHari" | "kuota" | "wajibEvaluasi" | "certTemplateId"
>;

export function saveBatchSettings(batchId: string, patch: BatchSettings) {
  return adminWrite(false, (d) => {
    const b = d.batches.find((x) => x.id === batchId);
    if (!b) return fail("Angkatan tidak ditemukan.");
    if (!patch.label.trim()) return fail("Label angkatan wajib diisi.");
    if (patch.kkm < 0 || patch.kkm > 100) return fail("KKM 0–100.");
    if (patch.daftarMulai && patch.daftarSelesai && Date.parse(patch.daftarSelesai) <= Date.parse(patch.daftarMulai)) return fail("Akhir pendaftaran harus setelah awal.");
    const taken = d.enrollments.filter((e) => e.batchId === batchId && e.status !== "rejected").length;
    if (patch.kuota != null && patch.kuota < taken) return fail(`Kuota tidak bisa di bawah jumlah peserta (${taken}).`);
    const before = { ...b, modules: undefined };
    Object.assign(b, patch);
    audit(d, "update", "batch", batchId, `Mengubah pengaturan ${b.label}`, before, { ...b, modules: undefined });
    return ok();
  });
}

/** F-21 publish requirements; returns the unmet list. */
export function publishIssues(d: PortalState, b: CourseBatch): string[] {
  const issues: string[] = [];
  const mats = activeMaterials(b);
  if (!b.modules.length) issues.push("Minimal 1 modul.");
  if (!mats.length) issues.push("Minimal 1 materi aktif.");
  for (const m of mats) if (m.quiz && !m.quiz.questionIds.length) issues.push(`Quiz "${m.judul}" belum punya soal.`);
  for (const m of mats) if (m.video && m.video.durasiDetik <= 0) issues.push(`Video "${m.judul}" belum siap (durasi kosong).`);
  if (!b.certTemplateId) issues.push("Template sertifikat belum dipilih.");
  return issues;
}

export function publishBatch(batchId: string) {
  return adminWrite(false, (d) => {
    const b = d.batches.find((x) => x.id === batchId);
    if (!b) return fail("Angkatan tidak ditemukan.");
    const issues = publishIssues(d, b);
    if (issues.length) return fail(`Publish gagal: ${issues.join(" ")}`, "publish_requirements");
    // Only one open batch per course; the old one keeps running until its deadline.
    d.batches.filter((x) => x.courseId === b.courseId && x.status === "open" && x.id !== b.id).forEach((x) => (x.status = "closed"));
    b.status = "open";
    const course = d.courses.find((c) => c.id === b.courseId)!;
    if (course.status === "draft") course.status = "published";
    audit(d, "publish", "batch", batchId, `Publish ${b.label} · ${course.judul}`);
    return ok();
  });
}

export function setBatchStatus(batchId: string, status: "closed" | "archived") {
  return adminWrite(false, (d) => {
    const b = d.batches.find((x) => x.id === batchId);
    if (!b) return fail("Angkatan tidak ditemukan.");
    const before = b.status;
    b.status = status;
    audit(d, "update", "batch", batchId, `Status ${b.label}: ${before} → ${status}`, { status: before }, { status });
    return ok();
  });
}

export function duplicateBatch(batchId: string) {
  return adminWrite(false, (d) => {
    const b = d.batches.find((x) => x.id === batchId);
    if (!b) return fail("Angkatan tidak ditemukan.");
    const versi = Math.max(...d.batches.filter((x) => x.courseId === b.courseId).map((x) => x.versi)) + 1;
    const copy: CourseBatch = structuredClone(b);
    copy.id = newId("b");
    copy.versi = versi;
    copy.label = `Angkatan ${versi} · ${new Date().getFullYear()}`;
    copy.status = "draft";
    copy.daftarMulai = undefined;
    copy.daftarSelesai = undefined;
    copy.modules = copy.modules.map((m) => ({ ...m, id: newId("mod"), materials: m.materials.map((x) => ({ ...x, id: newId("m") })) }));
    d.batches.push(copy);
    audit(d, "create", "batch", copy.id, `Membuat ${copy.label} dari ${b.label}`);
    return ok({ id: copy.id });
  });
}

function structural(d: PortalState, batchId: string): CourseBatch | Fail {
  const b = d.batches.find((x) => x.id === batchId);
  if (!b) return fail("Angkatan tidak ditemukan.");
  if (batchHasLearners(d, batchId)) return fail("Angkatan sudah punya peserta. Tambah/hapus materi lewat angkatan baru.", "batch_has_learners");
  return b;
}

export function addModule(batchId: string, judul: string) {
  return adminWrite(false, (d) => {
    const b = structural(d, batchId);
    if (isFail(b)) return b;
    if (!judul.trim()) return fail("Judul modul wajib diisi.");
    b.modules.push({ id: newId("mod"), judul: judul.trim(), deskripsi: "", materials: [] });
    audit(d, "create", "module", batchId, `Menambah modul "${judul.trim()}" di ${b.label}`);
    return ok();
  });
}

export function updateModule(batchId: string, moduleId: string, patch: { judul: string; deskripsi: string }) {
  return adminWrite(false, (d) => {
    const m = d.batches.find((x) => x.id === batchId)?.modules.find((x) => x.id === moduleId);
    if (!m) return fail("Modul tidak ditemukan.");
    if (!patch.judul.trim()) return fail("Judul wajib diisi.");
    Object.assign(m, patch);
    audit(d, "update", "module", moduleId, `Mengubah modul "${patch.judul}"`);
    return ok();
  });
}

export function deleteModule(batchId: string, moduleId: string) {
  return adminWrite(false, (d) => {
    const b = structural(d, batchId);
    if (isFail(b)) return b;
    const m = b.modules.find((x) => x.id === moduleId);
    b.modules = b.modules.filter((x) => x.id !== moduleId);
    audit(d, "delete", "module", moduleId, `Menghapus modul "${m?.judul}"`);
    return ok();
  });
}

export function addMaterial(batchId: string, moduleId: string, tipe: MaterialType, judul: string) {
  return adminWrite(false, (d) => {
    const b = structural(d, batchId);
    if (isFail(b)) return b;
    const m = b.modules.find((x) => x.id === moduleId);
    if (!m) return fail("Modul tidak ditemukan.");
    if (!judul.trim()) return fail("Judul materi wajib diisi.");
    const p = d.settings.pembelajaran;
    const mat: Material = { id: newId("m"), tipe, judul: judul.trim(), estimasiMenit: tipe === "quiz" ? 15 : 5, aktif: true };
    if (tipe === "reading") mat.reading = { format: "rich", blocks: ["## Judul bagian", "Tulis isi materi di sini."] };
    if (tipe === "video") mat.video = { sumber: "youtube", durasiDetik: 180, ambang: p.ambangVideo, subtitle: false, bab: [{ at: 0, judul: "Pembuka" }] };
    if (tipe === "quiz")
      mat.quiz = { jenis: "post", waktuMenit: 30, maksPercobaan: p.maksPercobaan, questionIds: [], acakSoal: true, acakOpsi: true, remedialAktif: true, cooldownJam: p.cooldownJam, siklusRemedial: p.siklusRemedial, tampilPembahasan: true };
    m.materials.push(mat);
    audit(d, "create", "material", mat.id, `Menambah materi ${tipe} "${mat.judul}"`);
    return ok({ id: mat.id });
  });
}

/** Content fixes are allowed on live batches (F-21); structure changes are not. */
export function updateMaterial(batchId: string, materialId: string, patch: Partial<Material>) {
  return adminWrite(false, (d) => {
    const b = d.batches.find((x) => x.id === batchId);
    const mat = b?.modules.flatMap((m) => m.materials).find((x) => x.id === materialId);
    if (!b || !mat) return fail("Materi tidak ditemukan.");
    if (patch.judul !== undefined && !patch.judul.trim()) return fail("Judul wajib diisi.");
    if (patch.video && (patch.video.ambang < 50 || patch.video.ambang > 100)) return fail("Ambang selesai 50–100%.");
    if (patch.quiz) {
      const q = patch.quiz;
      if (q.jenis === "pre") Object.assign(q, { maksPercobaan: 1, remedialAktif: false });
      if (q.maksPercobaan < 1) return fail("Maks percobaan minimal 1.");
    }
    const before = structuredClone(mat);
    Object.assign(mat, patch);
    audit(d, "update", "material", materialId, `Mengubah materi "${mat.judul}"`, { judul: before.judul, quiz: before.quiz, video: before.video }, { judul: mat.judul, quiz: mat.quiz, video: mat.video });
    return ok();
  });
}

/** Deactivating is always allowed — it removes the material from progress maths. */
export function toggleMaterialActive(batchId: string, materialId: string) {
  return adminWrite(false, (d) => {
    const mat = d.batches.find((x) => x.id === batchId)?.modules.flatMap((m) => m.materials).find((x) => x.id === materialId);
    if (!mat) return fail("Materi tidak ditemukan.");
    mat.aktif = !mat.aktif;
    audit(d, "update", "material", materialId, `${mat.aktif ? "Mengaktifkan" : "Menonaktifkan"} materi "${mat.judul}"`);
    return ok();
  });
}

export function deleteMaterial(batchId: string, materialId: string) {
  return adminWrite(false, (d) => {
    const b = structural(d, batchId);
    if (isFail(b)) return b;
    for (const m of b.modules) m.materials = m.materials.filter((x) => x.id !== materialId);
    audit(d, "delete", "material", materialId, "Menghapus materi");
    return ok();
  });
}

export function reorderModules(batchId: string, moduleIds: string[]) {
  return adminWrite(false, (d) => {
    const b = structural(d, batchId);
    if (isFail(b)) return b;
    b.modules = moduleIds.map((id) => b.modules.find((m) => m.id === id)!).filter(Boolean);
    audit(d, "update", "batch", batchId, "Mengubah urutan modul");
    return ok();
  });
}

export function reorderMaterials(batchId: string, moduleId: string, materialIds: string[]) {
  return adminWrite(false, (d) => {
    const b = structural(d, batchId);
    if (isFail(b)) return b;
    const m = b.modules.find((x) => x.id === moduleId);
    if (!m) return fail("Modul tidak ditemukan.");
    m.materials = materialIds.map((id) => m.materials.find((x) => x.id === id)!).filter(Boolean);
    audit(d, "update", "module", moduleId, `Mengubah urutan materi di "${m.judul}"`);
    return ok();
  });
}

// =========================================================== Questions (F-23)

export type QuestionInput = Omit<Question, "id" | "aktif"> & { id?: string; aktif?: boolean };

function questionError(q: QuestionInput): string | undefined {
  if (q.pertanyaan.trim().length < 5) return "Pertanyaan wajib diisi.";
  if (!q.kategori.trim()) return "Kategori wajib diisi.";
  if (q.bobot < 1 || q.bobot > 10) return "Bobot 1–10.";
  if (q.tipe === "bs" && q.opsi.length !== 2) return "Benar/salah harus 2 opsi.";
  if (q.tipe === "pg" && (q.opsi.length < 2 || q.opsi.length > 5)) return "Pilihan ganda 2–5 opsi.";
  if (q.opsi.some((o) => !o.trim())) return "Semua opsi wajib diisi.";
  if (q.kunci < 0 || q.kunci >= q.opsi.length) return "Pilih tepat 1 kunci jawaban.";
  return undefined;
}

export function saveQuestion(input: QuestionInput) {
  return adminWrite(false, (d) => {
    const err = questionError(input);
    if (err) return fail(err);
    const ex = input.id ? d.questions.find((q) => q.id === input.id) : undefined;
    if (ex) {
      const before = { kunci: ex.kunci, opsi: ex.opsi, pertanyaan: ex.pertanyaan };
      Object.assign(ex, input, { aktif: input.aktif ?? ex.aktif });
      audit(d, "update", "question", ex.id, `Mengubah soal ${ex.id}${before.kunci !== ex.kunci ? " (kunci berubah, nilai lama tidak dihitung ulang)" : ""}`, before, { kunci: ex.kunci, opsi: ex.opsi, pertanyaan: ex.pertanyaan });
      return ok({ id: ex.id });
    }
    const id = `q-${d.questions.length + 1}-${newId("x").slice(-4)}`;
    d.questions.push({ ...input, id, aktif: true });
    audit(d, "create", "question", id, `Menambah soal kategori ${input.kategori}`);
    return ok({ id });
  });
}

export function questionUsed(d: PortalState, id: string) {
  return d.attempts.some((a) => a.order.includes(id));
}

export function setQuestionActive(id: string, aktif: boolean) {
  return adminWrite(false, (d) => {
    const q = d.questions.find((x) => x.id === id);
    if (!q) return fail("Soal tidak ditemukan.");
    q.aktif = aktif;
    audit(d, "update", "question", id, `${aktif ? "Mengaktifkan" : "Menonaktifkan"} soal ${id}`);
    return ok();
  });
}

export function deleteQuestion(id: string) {
  return adminWrite(false, (d) => {
    if (questionUsed(d, id)) return fail("Soal sudah dipakai di percobaan — hanya bisa dinonaktifkan.");
    d.questions = d.questions.filter((q) => q.id !== id);
    for (const b of d.batches) for (const m of b.modules) for (const x of m.materials) if (x.quiz) x.quiz.questionIds = x.quiz.questionIds.filter((q) => q !== id);
    audit(d, "delete", "question", id, `Menghapus soal ${id}`);
    return ok();
  });
}

export interface QuestionImportRow {
  line: number;
  q?: QuestionInput;
  raw: string;
  errors: string[];
}

/** Columns: tipe;pertanyaan;opsi_a;opsi_b;opsi_c;opsi_d;opsi_e;kunci(a-e);bobot;kategori;kesulitan;pembahasan */
export function parseQuestionImport(text: string): QuestionImportRow[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines[0]?.toLowerCase().startsWith("tipe")) lines.shift();
  return lines.map((raw, i) => {
    const c = raw.split(/[;\t]/).map((x) => x.trim());
    const tipe = c[0]?.toLowerCase() === "bs" ? "bs" : c[0]?.toLowerCase() === "pg" ? "pg" : undefined;
    const opsi = tipe === "bs" ? ["Benar", "Salah"] : c.slice(2, 7).filter(Boolean);
    const kunci = "abcde".indexOf((c[7] ?? "").toLowerCase());
    const kesulitan = (["mudah", "sedang", "sulit"] as const).find((k) => k === (c[10] ?? "").toLowerCase()) ?? "sedang";
    const q: QuestionInput = { tipe: tipe ?? "pg", pertanyaan: c[1] ?? "", opsi, kunci, bobot: Number(c[8] || 1), kategori: c[9] ?? "", kesulitan, pembahasan: c[11] || undefined };
    const errors: string[] = [];
    if (!tipe) errors.push("tipe harus pg/bs");
    const e = questionError(q);
    if (e) errors.push(e);
    return { line: i + 1, raw, q, errors };
  });
}

export function importQuestions(rows: QuestionImportRow[]) {
  return adminWrite(false, (d) => {
    const valid = rows.filter((r) => !r.errors.length && r.q);
    for (const r of valid) d.questions.push({ ...r.q!, id: `q-${d.questions.length + 1}-${newId("x").slice(-4)}`, aktif: true });
    audit(d, "create", "question", "import", `Import ${valid.length} soal dari Excel`);
    return ok({ count: valid.length });
  });
}

// ============================================================ Webinar (F-24)

export type WebinarInput = Omit<Webinar, "id" | "kodeAwal" | "kodeAkhir" | "slug"> & { id?: string; slug?: string };

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const genCode = () => Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");

export function saveWebinar(input: WebinarInput) {
  return adminWrite(false, (d) => {
    if (input.judul.trim().length < 5) return fail("Judul wajib diisi.");
    if (!input.deskripsi.trim()) return fail("Deskripsi wajib diisi.");
    if (!/^[A-Z0-9]+(-[A-Z0-9]+)*$/.test(input.kode)) return fail("Kode hanya huruf besar, angka, dan tanda hubung.");
    if (d.webinars.some((w) => w.kode === input.kode && w.id !== input.id)) return fail("Kode webinar sudah dipakai.");
    if (!input.narasumber.length || input.narasumber.length > 5 || input.narasumber.some((n) => !n.nama.trim())) return fail("Narasumber 1–5 orang.");
    if (Date.parse(input.selesaiAt) <= Date.parse(input.mulaiAt)) return fail("Waktu selesai harus setelah mulai.");
    if (input.linkMeeting && !/^https?:\/\/\S+\.\S+/.test(input.linkMeeting)) return fail("Link meeting harus URL valid.");
    if (input.status === "published" && !input.linkMeeting) return fail("Link meeting wajib sebelum publish.");
    if (input.certTemplateId && !(input.jp && input.jp > 0)) return fail("JP wajib diisi jika ada sertifikat.");
    const ex = input.id ? d.webinars.find((w) => w.id === input.id) : undefined;
    if (ex) {
      const registered = d.registrations.filter((r) => r.webinarId === ex.id && r.status !== "batal" && r.status !== "waitlist").length;
      if (input.kuota != null && input.kuota < registered) return fail(`Kuota tidak bisa di bawah jumlah pendaftar (${registered}).`);
      const hasCert = d.certificates.some((c) => c.sourceType === "webinar" && c.sourceId === ex.id);
      if (hasCert && ex.kode !== input.kode) return fail("Kode webinar tidak bisa diubah setelah ada sertifikat terbit.");
      const scheduleChanged = ex.mulaiAt !== input.mulaiAt || ex.selesaiAt !== input.selesaiAt;
      const before = { judul: ex.judul, mulaiAt: ex.mulaiAt, selesaiAt: ex.selesaiAt, kuota: ex.kuota, linkMeeting: ex.linkMeeting, status: ex.status };
      Object.assign(ex, { ...input, slug: input.slug || ex.slug });
      if (scheduleChanged)
        d.registrations.filter((r) => r.webinarId === ex.id && r.status !== "batal").forEach((r) => notify(d, r.userId, "Jadwal webinar berubah", `${ex.judul} dijadwalkan ulang. Cek jadwal terbaru.`, `${BASE}/dashboard/webinar`));
      audit(d, input.status === "published" && before.status !== "published" ? "publish" : "update", "webinar", ex.id, `Mengubah webinar ${ex.judul}${scheduleChanged ? " (jadwal berubah, email terkirim)" : ""}`, before, { judul: ex.judul, mulaiAt: ex.mulaiAt, selesaiAt: ex.selesaiAt, kuota: ex.kuota, linkMeeting: ex.linkMeeting, status: ex.status });
      return ok({ id: ex.id });
    }
    let slug = slugify(input.slug || input.judul);
    if (d.webinars.some((w) => w.slug === slug)) slug = `${slug}-${d.webinars.length + 1}`;
    const id = newId("w");
    d.webinars.push({ ...input, id, slug, kodeAwal: genCode(), kodeAkhir: genCode() });
    audit(d, "create", "webinar", id, `Membuat webinar ${input.judul}`);
    return ok({ id });
  });
}

export function regenerateAttendanceCode(webinarId: string, tahap: "awal" | "akhir") {
  return adminWrite(false, (d) => {
    const w = d.webinars.find((x) => x.id === webinarId);
    if (!w) return fail("Webinar tidak ditemukan.");
    if (tahap === "awal") w.kodeAwal = genCode();
    else w.kodeAkhir = genCode();
    audit(d, "update", "webinar", webinarId, `Membuat ulang kode presensi ${tahap}`);
    return ok();
  });
}

export function markAttendanceManual(webinarId: string, userId: string, alasan: string) {
  return adminWrite(false, (d, admin) => {
    if (alasan.trim().length < 5) return fail("Alasan wajib diisi.");
    const w = d.webinars.find((x) => x.id === webinarId);
    const r = d.registrations.find((x) => x.webinarId === webinarId && x.userId === userId);
    if (!w || !r || r.status === "batal" || r.status === "waitlist") return fail("Peserta tidak terdaftar.");
    const before = r.status;
    r.status = "hadir";
    r.hadirManual = { by: admin.nama, alasan: alasan.trim() };
    if (w.certTemplateId && (!w.wajibEvaluasi || r.evaluasi)) issueCertificate(d, { userId, sourceType: "webinar", sourceId: w.id, kode: w.kode, judul: w.judul, jp: w.jp ?? 0 });
    audit(d, "update", "webinar_registration", r.id, `Tandai hadir manual: ${alasan.trim()}`, { status: before }, { status: "hadir" });
    return ok();
  });
}

export function broadcastWebinar(webinarId: string, judul: string, isi: string) {
  return adminWrite(false, (d) => {
    const w = d.webinars.find((x) => x.id === webinarId);
    if (!w) return fail("Webinar tidak ditemukan.");
    if (!judul.trim() || !isi.trim()) return fail("Judul dan isi wajib diisi.");
    const regs = d.registrations.filter((r) => r.webinarId === webinarId && r.status !== "batal");
    regs.forEach((r) => notify(d, r.userId, judul.trim(), isi.trim(), `${BASE}/dashboard/webinar`));
    audit(d, "update", "webinar", webinarId, `Broadcast email ke ${regs.length} pendaftar: ${judul.trim()}`);
    return ok({ count: regs.length });
  });
}

export function issueWebinarCertificates(webinarId: string) {
  return adminWrite(false, (d) => {
    const w = d.webinars.find((x) => x.id === webinarId);
    if (!w) return fail("Webinar tidak ditemukan.");
    if (!w.certTemplateId) return fail("Webinar ini tanpa sertifikat (template kosong).");
    let n = 0;
    for (const r of d.registrations.filter((x) => x.webinarId === webinarId && x.status === "hadir")) {
      if (w.wajibEvaluasi && !r.evaluasi) continue;
      const had = d.certificates.some((c) => c.userId === r.userId && c.sourceType === "webinar" && c.sourceId === w.id);
      issueCertificate(d, { userId: r.userId, sourceType: "webinar", sourceId: w.id, kode: w.kode, judul: w.judul, jp: w.jp ?? 0 });
      if (!had) n++;
    }
    audit(d, "create", "certificate", w.kode, `Terbit massal ${n} sertifikat webinar ${w.judul}`);
    return ok({ count: n });
  });
}

export function deleteWebinar(id: string) {
  return adminWrite(false, (d) => {
    const w = d.webinars.find((x) => x.id === id);
    if (!w) return fail("Webinar tidak ditemukan.");
    if (d.registrations.some((r) => r.webinarId === id && r.status !== "batal")) return fail("Webinar sudah punya pendaftar — arsipkan saja.");
    d.webinars = d.webinars.filter((x) => x.id !== id);
    audit(d, "delete", "webinar", id, `Menghapus webinar ${w.judul}`);
    return ok();
  });
}

// ========================================================== Templates (F-25)

export function saveTemplate(input: Omit<CertTemplate, "id" | "updatedAt"> & { id?: string }) {
  return adminWrite(true, (d) => {
    if (input.nama.trim().length < 3) return fail("Nama template wajib diisi.");
    if (!input.penandatangan.nama.trim() || !input.penandatangan.jabatan.trim()) return fail("Data penandatangan wajib diisi.");
    if (!/^\d{18}$/.test(input.penandatangan.nip)) return fail("NIP penandatangan 18 digit.");
    const ex = input.id ? d.templates.find((t) => t.id === input.id) : undefined;
    if (ex) Object.assign(ex, input, { updatedAt: nowIso() });
    else d.templates.push({ ...input, id: newId("t"), updatedAt: nowIso() });
    audit(d, ex ? "update" : "create", "cert_template", ex?.id ?? "baru", `${ex ? "Mengubah" : "Membuat"} template ${input.nama} (sertifikat terbit tidak berubah)`);
    return ok();
  });
}

export function templateInUse(d: PortalState, id: string) {
  return d.batches.some((b) => b.certTemplateId === id && b.status !== "archived") || d.webinars.some((w) => w.certTemplateId === id && w.status !== "archived");
}

export function deleteTemplate(id: string) {
  return adminWrite(true, (d) => {
    if (templateInUse(d, id)) return fail("Template sedang dipakai angkatan atau webinar.");
    const t = d.templates.find((x) => x.id === id);
    d.templates = d.templates.filter((x) => x.id !== id);
    audit(d, "delete", "cert_template", id, `Menghapus template ${t?.nama ?? id}`);
    return ok();
  });
}

// =========================================================== Settings (F-27)

export function saveSettings<K extends keyof Settings>(group: K, value: Settings[K], catatan?: string) {
  return adminWrite(true, (d) => {
    const before = structuredClone(d.settings[group]);
    if (group === "identitas") {
      const v = value as Settings["identitas"];
      if (v.kode !== d.settings.identitas.kode && d.certificates.length) return fail("Kode instansi tidak bisa diubah setelah ada sertifikat terbit.");
      if (!/^[A-Z0-9]+(-[A-Z0-9]+)*$/.test(v.kode)) return fail("Kode instansi huruf besar & tanda hubung.");
    }
    if (group === "registrasi") {
      const v = value as Settings["registrasi"];
      if (v.kumpulkanNik && !d.settings.registrasi.kumpulkanNik && !(catatan && catatan.trim().length >= 10))
        return fail("Isi dasar kebutuhan (min. 10 karakter) untuk mengaktifkan pengumpulan NIK.");
      v.domainDiizinkan = v.domainDiizinkan.map((x) => x.trim().toLowerCase().replace(/^@/, "")).filter(Boolean);
      v.domainAutoApprove = v.domainAutoApprove.map((x) => x.trim().toLowerCase().replace(/^@/, "")).filter(Boolean);
    }
    if (group === "pembelajaran") {
      const v = value as Settings["pembelajaran"];
      if (v.kkm < 0 || v.kkm > 100) return fail("KKM 0–100.");
      if (v.ambangVideo < 50 || v.ambangVideo > 100) return fail("Ambang video 50–100%.");
      if (v.maksPercobaan < 1) return fail("Maks percobaan minimal 1.");
    }
    if (group === "keamanan") {
      const v = value as Settings["keamanan"];
      if (v.sesiUserHari < 1 || v.sesiUserHari > 30) return fail("Umur sesi user 1–30 hari.");
      if (v.sesiAdminJam < 1 || v.sesiAdminJam > 12) return fail("Umur sesi admin maksimal 12 jam.");
      if (v.batasGagal < 3) return fail("Batas gagal login minimal 3.");
    }
    d.settings[group] = value;
    audit(d, "update", "settings", String(group), `Menyimpan pengaturan ${String(group)}${catatan ? ` — ${catatan}` : ""}`, before, value);
    return ok();
  });
}

export function saveInstansiList(names: string[]) {
  return adminWrite(true, (d) => {
    const clean = names.map((n) => n.trim()).filter(Boolean);
    const kept = d.instansi.filter((i) => clean.includes(i.nama) || d.users.some((u) => u.instansiId === i.id));
    for (const n of clean) if (!kept.some((k) => k.nama === n)) kept.push({ id: newId("ins"), nama: n });
    d.instansi = kept;
    audit(d, "update", "settings", "master_data", `Memperbarui daftar instansi (${kept.length})`);
    return ok();
  });
}

// ============================================================ Export / misc

export function logExport(jenis: string, rows: number) {
  return adminWrite(false, (d) => {
    audit(d, "export", "report", jenis, `Export laporan ${jenis} (${rows} baris)`);
    return ok();
  });
}

export function logAudit(aksi: AuditAction, entitas: string, entitasId: string, ringkasan: string) {
  return adminWrite(false, (d) => {
    audit(d, aksi, entitas, entitasId, ringkasan);
    return ok();
  });
}

