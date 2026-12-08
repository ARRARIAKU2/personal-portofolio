// Derived views over PortalState for the learner area. Dashboard, course list
// and progress detail all read from here so their numbers always agree.
import { activeMaterials, courseProgress, materialState, nextOpenMaterial } from "@/lib/portofolio-c/rules";
import { BASE, batchById, courseById, progressMap, quizStatusFor } from "@/stores/portofolio-c/selectors";
import type { Course, CourseBatch, Enrollment, Material, PortalState } from "@/types/portofolio-c";

export interface EnrollmentView {
  e: Enrollment;
  course: Course;
  batch: CourseBatch;
  progress: number;
  next?: Material;
  daysLeft?: number;
  remedial: boolean;
  quizLocked: boolean;
  quizzesPassed: number;
  quizzesTotal: number;
  href: string;
}

export function materialHref(course: Course, materialId: string) {
  return `${BASE}/belajar/${course.slug}/${materialId}`;
}

export function enrollmentView(s: PortalState, e: Enrollment, now = Date.now()): EnrollmentView | undefined {
  const batch = batchById(s, e.batchId);
  const course = batch && courseById(s, batch.courseId);
  if (!batch || !course) return undefined;
  const pmap = progressMap(s, e.userId);
  const mats = activeMaterials(batch);
  const quizzes = mats.filter((m) => m.quiz && m.quiz.jenis !== "pre");
  let remedial = false;
  let quizLocked = false;
  let passed = 0;
  for (const q of quizzes) {
    const st = quizStatusFor(s, e.userId, q.id, now);
    if (st?.passed) passed++;
    if (st?.inRemedial) remedial = true;
    if (st?.locked) quizLocked = true;
  }
  const next = nextOpenMaterial(batch, pmap);
  const target = e.lastMaterialId && mats.some((m) => m.id === e.lastMaterialId) && pmap[e.lastMaterialId]?.status !== "selesai" ? e.lastMaterialId : next?.id ?? mats[0]?.id;
  return {
    e,
    course,
    batch,
    progress: courseProgress(batch, pmap),
    next: next ?? mats.find((m) => m.id === target),
    daysLeft: e.batasSelesai ? Math.ceil((Date.parse(e.batasSelesai) - now) / 864e5) : undefined,
    remedial,
    quizLocked,
    quizzesPassed: passed,
    quizzesTotal: quizzes.length,
    href: target ? materialHref(course, target) : `${BASE}/pelatihan/${course.slug}`,
  };
}

export function myEnrollments(s: PortalState, userId: string, now = Date.now()): EnrollmentView[] {
  return s.enrollments
    .filter((e) => e.userId === userId && e.status !== "rejected")
    .map((e) => enrollmentView(s, e, now))
    .filter((x): x is EnrollmentView => !!x)
    .sort((a, b) => Date.parse(b.e.lastActiveAt ?? b.e.enrolledAt) - Date.parse(a.e.lastActiveAt ?? a.e.enrolledAt));
}

/** What still blocks the certificate of an enrollment (F-14 "Belum memenuhi syarat"). */
export function missingRequirements(s: PortalState, v: EnrollmentView): string[] {
  const pmap = progressMap(s, v.e.userId);
  const mats = activeMaterials(v.batch);
  const out: string[] = [];
  const undone = mats.filter((m) => !m.quiz && pmap[m.id]?.status !== "selesai").length;
  if (undone) out.push(`${undone} materi bacaan/video belum selesai`);
  const quizLeft = mats.filter((m) => m.quiz && pmap[m.id]?.status !== "selesai");
  if (quizLeft.length) out.push(`${quizLeft.length} quiz belum ${quizLeft.every((q) => q.quiz!.jenis === "pre") ? "dikerjakan" : "lulus"}`);
  if (v.batch.wajibEvaluasi && !v.e.evaluasi) out.push("Evaluasi kursus belum diisi");
  if (v.e.status === "expired") out.push("Batas waktu angkatan sudah lewat");
  return out;
}

export function statusMaterialLabel(st: ReturnType<typeof materialState>) {
  return { terkunci: "Terkunci", belum_mulai: "Belum mulai", berjalan: "Berjalan", selesai: "Selesai" }[st];
}

export const ENROLL_STATUS: Record<Enrollment["status"], { label: string; tone: "teal" | "amber" | "emerald" | "rose" | "neutral" }> = {
  ongoing: { label: "Berjalan", tone: "teal" },
  pending: { label: "Menunggu persetujuan", tone: "amber" },
  completed: { label: "Selesai", tone: "emerald" },
  expired: { label: "Kedaluwarsa", tone: "rose" },
  rejected: { label: "Ditolak", tone: "neutral" },
};

export const QUIZ_JENIS: Record<string, string> = { pre: "Pre-test", post: "Post-test", modul: "Kuis modul" };

/** Seconds of active learning for a user on a set of days (all time if omitted). */
export function totalLearningSeconds(s: PortalState, userId: string) {
  return s.activity.filter((a) => a.userId === userId).reduce((t, a) => t + a.detik, 0);
}
