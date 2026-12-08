// Pure business rules from PRD/FSD v1.1. No React, no store — everything here
// is deterministic given its inputs, so it is unit-tested in __tests__/rules.test.ts.
import type {
  CourseBatch,
  Material,
  MaterialProgress,
  Module,
  QuizAttempt,
  QuizGrant,
  QuizJenis,
  Question,
  Webinar,
} from "@/types/portofolio-c";

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

// ------------------------------------------------------------ Video (F-11)

export type Range = [number, number];

/** Merge overlapping / touching ranges and sort them. */
export function mergeRanges(ranges: Range[]): Range[] {
  const sorted = ranges
    .filter(([a, b]) => b > a)
    .map(([a, b]) => [a, b] as Range)
    .sort((x, y) => x[0] - y[0]);
  const out: Range[] = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else out.push([r[0], r[1]]);
  }
  return out;
}

export function uniqueSeconds(ranges: Range[]): number {
  return mergeRanges(ranges).reduce((s, [a, b]) => s + (b - a), 0);
}

/** Furthest position the learner may seek forward to (BR-03). */
export function furthestWatched(ranges: Range[]): number {
  // Only the contiguous block from 0 counts — gaps cannot be jumped over.
  const merged = mergeRanges(ranges);
  if (!merged.length || merged[0][0] > 1) return 0;
  return merged[0][1];
}

/**
 * Server-side heartbeat validation (F-11 "Validasi server"):
 * - ranges outside 0..duration are clipped;
 * - heartbeats closer than 10 s apart are ignored;
 * - newly added unique seconds may not exceed elapsed × 2 + 5 s tolerance.
 * Returns the accepted ranges and whether the heartbeat was flagged as an anomaly.
 */
export function acceptVideoHeartbeat(
  previous: Range[],
  incoming: Range[],
  elapsedSec: number,
  duration: number,
): { ranges: Range[]; anomaly: boolean; ignored: boolean } {
  if (elapsedSec < 10) return { ranges: previous, anomaly: false, ignored: true };
  const clipped = incoming
    .map(([a, b]) => [Math.max(0, a), Math.min(duration, b)] as Range)
    .filter(([a, b]) => b > a);
  const before = uniqueSeconds(previous);
  const merged = mergeRanges([...previous, ...clipped]);
  const added = uniqueSeconds(merged) - before;
  const allowance = elapsedSec * 2 + 5;
  if (added <= allowance) return { ranges: merged, anomaly: false, ignored: false };

  // Accept only up to the allowance, taken from the earliest new seconds.
  let budget = allowance;
  const accepted: Range[] = [...previous];
  for (const [a, b] of mergeRanges(clipped)) {
    if (budget <= 0) break;
    // subtract parts already covered
    let cursor = a;
    for (const [pa, pb] of mergeRanges(previous)) {
      if (pb <= cursor || pa >= b) continue;
      if (pa > cursor) {
        const take = Math.min(pa - cursor, budget);
        accepted.push([cursor, cursor + take]);
        budget -= take;
      }
      cursor = Math.max(cursor, pb);
      if (budget <= 0) break;
    }
    if (budget > 0 && cursor < b) {
      const take = Math.min(b - cursor, budget);
      accepted.push([cursor, cursor + take]);
      budget -= take;
    }
  }
  return { ranges: mergeRanges(accepted), anomaly: true, ignored: false };
}

export function videoWatchedPercent(ranges: Range[], duration: number): number {
  if (duration <= 0) return 0;
  return Math.min(100, (uniqueSeconds(ranges) / duration) * 100);
}

export function isVideoComplete(ranges: Range[], duration: number, ambang: number): boolean {
  return videoWatchedPercent(ranges, duration) >= ambang;
}

// ---------------------------------------------------------- Reading (F-10)

export function readingMinutes(blocks: string[]): number {
  const words = blocks.join(" ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

// ------------------------------------------------- Course progress (BR-05)

export function activeMaterials(batch: Pick<CourseBatch, "modules">): Material[] {
  return batch.modules.flatMap((m) => m.materials.filter((x) => x.aktif));
}

export function moduleOf(batch: Pick<CourseBatch, "modules">, materialId: string): Module | undefined {
  return batch.modules.find((m) => m.materials.some((x) => x.id === materialId));
}

export type ProgressMap = Record<string, MaterialProgress | undefined>;

export function courseProgress(batch: Pick<CourseBatch, "modules">, progress: ProgressMap): number {
  const mats = activeMaterials(batch);
  if (!mats.length) return 0;
  const done = mats.filter((m) => progress[m.id]?.status === "selesai").length;
  return Math.round((done / mats.length) * 100);
}

export function moduleProgress(module: Module, progress: ProgressMap): number {
  const mats = module.materials.filter((m) => m.aktif);
  if (!mats.length) return 0;
  const done = mats.filter((m) => progress[m.id]?.status === "selesai").length;
  return Math.round((done / mats.length) * 100);
}

export type MaterialState = "terkunci" | "belum_mulai" | "berjalan" | "selesai";

/** BR-01: in sequential mode a material opens only after every earlier one is done. */
export function materialState(
  batch: Pick<CourseBatch, "modules" | "modeUrutan">,
  materialId: string,
  progress: ProgressMap,
): MaterialState {
  const p = progress[materialId];
  if (p?.status === "selesai") return "selesai";
  if (batch.modeUrutan === "berurutan") {
    for (const m of activeMaterials(batch)) {
      if (m.id === materialId) break;
      if (progress[m.id]?.status !== "selesai") return "terkunci";
    }
  }
  return p ? "berjalan" : "belum_mulai";
}

export function nextOpenMaterial(
  batch: Pick<CourseBatch, "modules" | "modeUrutan">,
  progress: ProgressMap,
): Material | undefined {
  return activeMaterials(batch).find((m) => {
    const s = materialState(batch, m.id, progress);
    return s === "belum_mulai" || s === "berjalan";
  });
}

// --------------------------------------------------------------- Quiz (F-12)

/** Nilai = Σ bobot benar ÷ Σ bobot × 100, rounded to 2 decimals. */
export function scoreQuiz(questions: Question[], jawaban: Record<string, number>): number {
  const total = questions.reduce((s, q) => s + q.bobot, 0);
  if (!total) return 0;
  const benar = questions.reduce((s, q) => s + (jawaban[q.id] === q.kunci ? q.bobot : 0), 0);
  return Math.round((benar / total) * 10000) / 100;
}

/** siklusRemedial marker for attempts granted manually by an admin. */
export const ADMIN_GRANT_CYCLE = 99;

export interface QuizStatus {
  jenis: QuizJenis;
  used: number;
  best?: number;
  passed: boolean;
  submittedOnce: boolean;
  /** Attempts still available right now or after remedial conditions are met. */
  sisaReguler: number;
  inRemedial: boolean;
  remedialCycle?: number;
  remedialAvailableAt?: string;
  needsReopen: string[]; // material ids to re-open before the remedial attempt
  grantsLeft: number;
  locked: boolean; // remedial exhausted, awaiting admin
  canStart: boolean;
  nextCycle: number; // value for siklusRemedial of the next attempt
  blockReason?: string;
  ongoing?: QuizAttempt;
}

export function quizStatus(args: {
  material: Material;
  module: Module;
  kkm: number;
  attempts: QuizAttempt[]; // this user's attempts on this material
  grants: QuizGrant[]; // this user's grants on this material
  progress: ProgressMap;
  now: number;
}): QuizStatus {
  const { material, module, kkm, attempts, grants, progress, now } = args;
  const quiz = material.quiz!;
  const finished = attempts.filter((a) => a.status !== "berjalan");
  const ongoing = attempts.find((a) => a.status === "berjalan");
  const scores = finished.map((a) => a.nilai ?? 0);
  const best = scores.length ? Math.max(...scores) : undefined;
  const isPre = quiz.jenis === "pre";
  const passed = isPre ? finished.length > 0 : (best ?? -1) >= kkm;
  const base = isPre ? 1 : quiz.maksPercobaan;
  const regularUsed = finished.filter((a) => a.siklusRemedial === 0).length;
  const remedialUsed = finished.filter((a) => a.siklusRemedial > 0 && a.siklusRemedial !== ADMIN_GRANT_CYCLE).length;
  const grantUsed = finished.filter((a) => a.siklusRemedial === ADMIN_GRANT_CYCLE).length;
  const grantsLeft = Math.max(0, grants.reduce((s, g) => s + g.tambahan, 0) - grantUsed);

  const status: QuizStatus = {
    jenis: quiz.jenis,
    used: finished.length,
    best,
    passed,
    submittedOnce: finished.length > 0,
    sisaReguler: Math.max(0, base - regularUsed),
    inRemedial: false,
    needsReopen: [],
    grantsLeft,
    locked: false,
    canStart: false,
    nextCycle: 0,
    ongoing,
  };

  if (ongoing) return { ...status, canStart: true, nextCycle: ongoing.siklusRemedial };
  if (passed) return { ...status, blockReason: isPre ? "Pre-test sudah dikerjakan." : "Quiz sudah lulus." };
  if (regularUsed < base) return { ...status, canStart: true, nextCycle: 0 };

  // Admin grants are usable as soon as they exist.
  if (grantsLeft > 0) return { ...status, canStart: true, nextCycle: ADMIN_GRANT_CYCLE };

  if (!isPre && quiz.remedialAktif && remedialUsed < quiz.siklusRemedial) {
    const lockAt = Math.max(...finished.map((a) => Date.parse(a.submittedAt ?? a.mulaiAt)));
    const availableAt = lockAt + quiz.cooldownJam * HOUR;
    const needsReopen = module.materials
      .filter((m) => m.aktif && m.tipe !== "quiz")
      .filter((m) => {
        const opened = progress[m.id]?.dibukaAt;
        return !opened || Date.parse(opened) < lockAt;
      })
      .map((m) => m.id);
    const ready = now >= availableAt && needsReopen.length === 0;
    return {
      ...status,
      inRemedial: true,
      remedialCycle: remedialUsed + 1,
      remedialAvailableAt: new Date(availableAt).toISOString(),
      needsReopen,
      canStart: ready,
      nextCycle: remedialUsed + 1,
      blockReason: ready
        ? undefined
        : now < availableAt
          ? "Percobaan remedial belum tersedia (cooldown)."
          : "Buka ulang materi di modul ini sebelum remedial.",
    };
  }

  return {
    ...status,
    locked: !isPre,
    blockReason: isPre ? "Pre-test hanya satu kali." : "Quiz terkunci. Menunggu tindakan admin.",
  };
}

/** Deterministic shuffle (mulberry32) so an attempt can be re-rendered identically. */
export function seededShuffle<T>(items: T[], seed: number): T[] {
  let a = seed >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// --------------------------------------------------------- Webinar (F-04/13)

export type WebinarPublicStatus = "open" | "full" | "live" | "done";

/** Computed from time and quota — never stored (F-04 acceptance criteria). */
export function webinarStatus(w: Pick<Webinar, "mulaiAt" | "selesaiAt" | "kuota">, registered: number, now: number): WebinarPublicStatus {
  const start = Date.parse(w.mulaiAt);
  const end = Date.parse(w.selesaiAt);
  if (now >= end) return "done";
  if (now >= start) return "live";
  if (w.kuota != null && registered >= w.kuota) return "full";
  return "open";
}

/** BR-12 attendance windows (defaults from F-13). */
export function presensiWindow(w: Pick<Webinar, "mulaiAt" | "selesaiAt">, tahap: "awal" | "akhir"): { start: number; end: number } {
  const start = Date.parse(w.mulaiAt);
  const end = Date.parse(w.selesaiAt);
  return tahap === "awal"
    ? { start, end: start + 30 * MIN }
    : { start: end - 15 * MIN, end: end + 30 * MIN };
}

export function canCancelRegistration(w: Pick<Webinar, "mulaiAt">, now: number): boolean {
  return now <= Date.parse(w.mulaiAt) - HOUR;
}

// ------------------------------------------------------ Certificate (BR-07)

export function certificateNumber(kodeInstansi: string, kodeSumber: string, tahun: number, urut: number): string {
  return `${kodeInstansi}/${kodeSumber}/${tahun}/${String(urut).padStart(5, "0")}`;
}

const TOKEN_ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function randomToken(length = 32): string {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (b) => TOKEN_ALPHABET[b % TOKEN_ALPHABET.length]).join("");
}

// ------------------------------------------------------------ Privacy (PDP)

/** 3201********0001 style: keep the first and last 4 characters. */
export function maskId(value?: string): string {
  if (!value) return "—";
  if (value.length <= 8) return value.replace(/.(?=.{2})/g, "*");
  return `${value.slice(0, 4)}${"*".repeat(value.length - 8)}${value.slice(-4)}`;
}

export function maskEmail(email: string): string {
  const [u, d] = email.split("@");
  if (!d) return email;
  return `${u.slice(0, 2)}${"*".repeat(Math.max(1, u.length - 2))}@${d}`;
}

// --------------------------------------------------- Learner risk (F-18)

export type LearnerFlag =
  | "pending"
  | "berjalan"
  | "remedial"
  | "selesai"
  | "kedaluwarsa"
  | "berisiko"
  | "quiz_terkunci";

export function learnerFlag(args: {
  status: "pending" | "ongoing" | "completed" | "expired" | "rejected";
  progress: number;
  lastActiveAt?: string;
  batasSelesai?: string;
  quizLocked: boolean;
  inRemedial: boolean;
  now: number;
}): LearnerFlag {
  const { status, progress, lastActiveAt, batasSelesai, quizLocked, inRemedial, now } = args;
  if (status === "pending") return "pending";
  if (status === "completed") return "selesai";
  if (status === "expired") return "kedaluwarsa";
  if (quizLocked) return "quiz_terkunci";
  const inactive = lastActiveAt ? now - Date.parse(lastActiveAt) >= 14 * DAY : true;
  const nearDeadline = batasSelesai ? Date.parse(batasSelesai) - now <= 7 * DAY && progress < 75 : false;
  if (progress < 100 && (inactive || nearDeadline)) return "berisiko";
  if (inRemedial) return "remedial";
  return "berjalan";
}

// ------------------------------------------------------------------- Misc

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function emailDomain(email: string): string {
  return email.split("@")[1]?.toLowerCase() ?? "";
}

/** Password rule from F-06: ≥ 8 chars with upper, lower and a digit. */
export function isStrongPassword(pw: string): boolean {
  return pw.length >= 8 && /[a-z]/.test(pw) && /[A-Z]/.test(pw) && /\d/.test(pw);
}

export const TIME = { MIN, HOUR, DAY };
