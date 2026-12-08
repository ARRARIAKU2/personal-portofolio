// Read-side computations for the admin dashboards (F-17/F-18/F-26).
import { wibYear } from "@/lib/portofolio-c/format";
import {
  activeMaterials,
  courseProgress,
  learnerFlag,
  moduleOf,
  quizStatus,
  type LearnerFlag,
  type ProgressMap,
} from "@/lib/portofolio-c/rules";
import { instansiName } from "@/stores/portofolio-c/selectors";
import type { CourseBatch, Enrollment, PortalState, QuizAttempt, User } from "@/types/portofolio-c";

const DAY = 864e5;

export function progressIndex(s: PortalState): Map<string, ProgressMap> {
  const idx = new Map<string, ProgressMap>();
  for (const p of s.progress) {
    let m = idx.get(p.userId);
    if (!m) idx.set(p.userId, (m = {}));
    m[p.materialId] = p;
  }
  return idx;
}

export function attemptIndex(s: PortalState): Map<string, QuizAttempt[]> {
  const idx = new Map<string, QuizAttempt[]>();
  for (const a of s.attempts) {
    const k = `${a.userId}:${a.materialId}`;
    const list = idx.get(k);
    if (list) list.push(a);
    else idx.set(k, [a]);
  }
  return idx;
}

export interface LearnerRow {
  enrollment: Enrollment;
  user: User;
  instansi: string;
  progress: number;
  bestScores: { materialId: string; judul: string; best?: number }[];
  quizLocked: boolean;
  inRemedial: boolean;
  flag: LearnerFlag;
  lockedMaterials: string[];
}

export function learnerRows(s: PortalState, batch: CourseBatch, now = Date.now()): LearnerRow[] {
  const pIdx = progressIndex(s);
  const aIdx = attemptIndex(s);
  const quizzes = activeMaterials(batch).filter((m) => m.quiz);
  return s.enrollments
    .filter((e) => e.batchId === batch.id && e.status !== "rejected")
    .map((e) => {
      const user = s.users.find((u) => u.id === e.userId)!;
      const pmap = pIdx.get(e.userId) ?? {};
      let quizLocked = false;
      let inRemedial = false;
      const lockedMaterials: string[] = [];
      const bestScores = quizzes.map((m) => {
        const attempts = aIdx.get(`${e.userId}:${m.id}`) ?? [];
        const qs = quizStatus({
          material: m,
          module: moduleOf(batch, m.id)!,
          kkm: batch.kkm,
          attempts,
          grants: s.grants.filter((g) => g.userId === e.userId && g.materialId === m.id),
          progress: pmap,
          now,
        });
        if (qs.locked) {
          quizLocked = true;
          lockedMaterials.push(m.id);
        }
        if (qs.inRemedial) inRemedial = true;
        return { materialId: m.id, judul: m.judul, best: qs.best };
      });
      const progress = courseProgress(batch, pmap);
      return {
        enrollment: e,
        user,
        instansi: instansiName(s, user?.instansiId),
        progress,
        bestScores,
        quizLocked,
        inRemedial,
        lockedMaterials,
        flag: learnerFlag({ status: e.status, progress, lastActiveAt: e.lastActiveAt, batasSelesai: e.batasSelesai, quizLocked, inRemedial, now }),
      };
    })
    .filter((r) => r.user);
}

/** All (user, quiz) pairs locked after remedial cycles — "Perlu tindakan". */
export function lockedQuizzes(s: PortalState, now = Date.now()) {
  const out: { user: User; batch: CourseBatch; materialId: string; judul: string }[] = [];
  for (const b of s.batches) {
    if (!s.enrollments.some((e) => e.batchId === b.id && e.status === "ongoing")) continue;
    for (const r of learnerRows(s, b, now)) {
      if (r.enrollment.status !== "ongoing") continue;
      for (const mid of r.lockedMaterials) out.push({ user: r.user, batch: b, materialId: mid, judul: r.bestScores.find((x) => x.materialId === mid)?.judul ?? "" });
    }
  }
  return out;
}

export function weeklySeries(s: PortalState, weeks = 12, now = Date.now()) {
  const start = now - weeks * 7 * DAY;
  const buckets = Array.from({ length: weeks }, (_, i) => ({
    minggu: new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" }).format(new Date(start + i * 7 * DAY)),
    pendaftaran: 0,
    enroll: 0,
  }));
  const idx = (iso: string) => Math.floor((Date.parse(iso) - start) / (7 * DAY));
  for (const u of s.users) {
    const i = idx(u.createdAt);
    if (i >= 0 && i < weeks) buckets[i]!.pendaftaran++;
  }
  for (const e of s.enrollments) {
    const i = idx(e.enrolledAt);
    if (i >= 0 && i < weeks) buckets[i]!.enroll++;
  }
  return buckets;
}

export function inRange(iso: string | undefined, from: number, to: number) {
  if (!iso) return false;
  const t = Date.parse(iso);
  return t >= from && t < to;
}

export function delta(cur: number, prev: number): number | undefined {
  // A percentage over a tiny base (e.g. 3 → 76) is noise, not a trend — hide it.
  if (prev < 5) return undefined;
  return Math.round(((cur - prev) / prev) * 100);
}

/** JP per user for a year (completed courses + attended webinars, via valid certificates). */
export function jpRecap(s: PortalState, year: number) {
  const map = new Map<string, number>();
  for (const c of s.certificates) {
    if (c.status !== "sah" || wibYear(c.issuedAt) !== year) continue;
    map.set(c.userId, (map.get(c.userId) ?? 0) + c.snapshot.jp);
  }
  return map;
}

/** Deterministic mock numbers for the self-hosted analytics widget. */
export function visitStats(days: number, seedAt: string) {
  let h = Date.parse(seedAt) % 9973;
  const rnd = () => ((h = (h * 16807) % 2147483647) % 1000) / 1000;
  const series = Array.from({ length: days }, (_, i) => ({ hari: i, kunjungan: Math.round(380 + rnd() * 260 + (i % 7 < 5 ? 120 : -80)) }));
  const total = series.reduce((t, x) => t + x.kunjungan, 0);
  const pages = [
    { path: "/pelatihan", label: "Katalog pelatihan", share: 0.27 },
    { path: "/", label: "Beranda", share: 0.24 },
    { path: "/webinar", label: "Webinar", share: 0.18 },
    { path: "/verifikasi", label: "Verifikasi sertifikat", share: 0.12 },
    { path: "/berita", label: "Berita", share: 0.1 },
  ].map((p) => ({ ...p, kunjungan: Math.round(total * p.share) }));
  return { total, unik: Math.round(total * 0.62), series, pages };
}
