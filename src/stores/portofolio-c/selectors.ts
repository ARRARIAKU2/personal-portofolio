// Read-side helpers shared by every area. All are pure functions of PortalState.
import { wibYear } from "@/lib/portofolio-c/format";
import {
  activeMaterials,
  courseProgress,
  moduleOf,
  quizStatus,
  webinarStatus,
  type ProgressMap,
} from "@/lib/portofolio-c/rules";
import type {
  Course,
  CourseBatch,
  Enrollment,
  Material,
  PortalState,
  User,
  Webinar,
} from "@/types/portofolio-c";

export const BASE = "/portofolio-c";

export function currentUser(s: PortalState): User | undefined {
  return s.session ? s.users.find((u) => u.id === s.session!.userId) : undefined;
}

export function isAdmin(u?: Pick<User, "role">): boolean {
  return u?.role === "admin_konten" || u?.role === "super_admin";
}

export function instansiName(s: PortalState, id?: string): string {
  return s.instansi.find((i) => i.id === id)?.nama ?? "—";
}

export function progressMap(s: PortalState, userId: string): ProgressMap {
  const map: ProgressMap = {};
  for (const p of s.progress) if (p.userId === userId) map[p.materialId] = p;
  return map;
}

export function courseById(s: PortalState, id: string): Course | undefined {
  return s.courses.find((c) => c.id === id);
}

export function courseBySlug(s: PortalState, slug: string): Course | undefined {
  return s.courses.find((c) => c.slug === slug);
}

export function batchById(s: PortalState, id: string): CourseBatch | undefined {
  return s.batches.find((b) => b.id === id);
}

/** The single open batch of a course (F-21: only one open at a time). */
export function openBatch(s: PortalState, courseId: string): CourseBatch | undefined {
  return s.batches.find((b) => b.courseId === courseId && b.status === "open");
}

export function batchesOf(s: PortalState, courseId: string): CourseBatch[] {
  return s.batches.filter((b) => b.courseId === courseId).sort((a, b) => b.versi - a.versi);
}

/** The learner's most relevant enrollment in any batch of a course. */
export function enrollmentForCourse(s: PortalState, userId: string, courseId: string): Enrollment | undefined {
  const batchIds = new Set(s.batches.filter((b) => b.courseId === courseId).map((b) => b.id));
  const mine = s.enrollments.filter((e) => e.userId === userId && batchIds.has(e.batchId) && e.status !== "rejected");
  return mine.sort((a, b) => Date.parse(b.enrolledAt) - Date.parse(a.enrolledAt))[0];
}

export function findMaterial(s: PortalState, materialId: string): { batch: CourseBatch; material: Material } | undefined {
  for (const batch of s.batches) {
    for (const m of batch.modules) {
      const material = m.materials.find((x) => x.id === materialId);
      if (material) return { batch, material };
    }
  }
  return undefined;
}

export function enrollmentProgress(s: PortalState, e: Enrollment): number {
  const batch = batchById(s, e.batchId);
  if (!batch) return 0;
  return courseProgress(batch, progressMap(s, e.userId));
}

export function courseStats(s: PortalState, courseId: string) {
  const batchIds = new Set(s.batches.filter((b) => b.courseId === courseId).map((b) => b.id));
  const es = s.enrollments.filter((e) => batchIds.has(e.batchId));
  const peserta = es.filter((e) => e.status !== "rejected" && e.status !== "pending").length;
  const selesai = es.filter((e) => e.status === "completed").length;
  const batch = openBatch(s, courseId) ?? batchesOf(s, courseId)[0];
  const mats = batch ? activeMaterials(batch) : [];
  return {
    peserta,
    selesai,
    completionRate: peserta ? Math.round((selesai / peserta) * 100) : 0,
    modul: batch?.modules.length ?? 0,
    materi: mats.length,
    menit: mats.reduce((t, m) => t + m.estimasiMenit, 0),
  };
}

export function webinarCounts(s: PortalState, webinarId: string) {
  const regs = s.registrations.filter((r) => r.webinarId === webinarId);
  return {
    terdaftar: regs.filter((r) => r.status === "terdaftar" || r.status === "hadir" || r.status === "tidak_hadir").length,
    waitlist: regs.filter((r) => r.status === "waitlist").length,
    hadir: regs.filter((r) => r.status === "hadir").length,
  };
}

export function webinarPublicStatus(s: PortalState, w: Webinar, now = Date.now()) {
  return webinarStatus(w, webinarCounts(s, w.id).terdaftar, now);
}

export function quizStatusFor(s: PortalState, userId: string, materialId: string, now = Date.now()) {
  const found = findMaterial(s, materialId);
  if (!found?.material.quiz) return undefined;
  const module = moduleOf(found.batch, materialId)!;
  return quizStatus({
    material: found.material,
    module,
    kkm: found.batch.kkm,
    attempts: s.attempts.filter((a) => a.userId === userId && a.materialId === materialId),
    grants: s.grants.filter((g) => g.userId === userId && g.materialId === materialId),
    progress: progressMap(s, userId),
    now,
  });
}

/** JP this (WIB) year = completed courses + attended webinars (F-08). */
export function jpThisYear(s: PortalState, userId: string, now = Date.now()): number {
  const year = wibYear(now);
  return s.certificates
    .filter((c) => c.userId === userId && c.status === "sah" && wibYear(c.issuedAt) === year)
    .reduce((t, c) => t + c.snapshot.jp, 0);
}

export function unreadCount(s: PortalState, userId: string): number {
  return s.notifications.filter((n) => n.userId === userId && !n.readAt).length;
}

export function publishedNews(s: PortalState, now = Date.now()) {
  return s.news
    .filter((n) => n.status === "published" || (n.status === "scheduled" && n.scheduledAt && Date.parse(n.scheduledAt) <= now))
    .sort((a, b) => Date.parse(b.publishedAt ?? b.scheduledAt ?? "") - Date.parse(a.publishedAt ?? a.scheduledAt ?? ""));
}
