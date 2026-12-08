import { describe, expect, it } from "vitest";
import {
  acceptVideoHeartbeat,
  certificateNumber,
  courseProgress,
  furthestWatched,
  isStrongPassword,
  learnerFlag,
  maskId,
  materialState,
  mergeRanges,
  presensiWindow,
  quizStatus,
  scoreQuiz,
  uniqueSeconds,
  webinarStatus,
  ADMIN_GRANT_CYCLE,
} from "../rules";
import type { Material, Module, QuizAttempt, Question } from "@/types/portofolio-c";

const H = 36e5;

const mat = (id: string, tipe: Material["tipe"] = "reading", aktif = true): Material => ({ id, tipe, judul: id, estimasiMenit: 1, aktif });
const batch = (modeUrutan: "berurutan" | "bebas" = "berurutan") => ({
  modeUrutan,
  modules: [
    { id: "m1", judul: "", deskripsi: "", materials: [mat("a"), mat("b"), mat("x", "reading", false)] },
    { id: "m2", judul: "", deskripsi: "", materials: [mat("c")] },
  ],
});
const done = (id: string) => ({ userId: "u", materialId: id, status: "selesai" as const });

describe("video ranges (F-11 / BR-03)", () => {
  it("merges overlapping and touching ranges", () => {
    expect(mergeRanges([[30, 60], [0, 10], [10, 20], [55, 90]])).toEqual([[0, 20], [30, 90]]);
    expect(uniqueSeconds([[0, 10], [5, 15]])).toBe(15);
  });

  it("only lets the learner seek to the end of the contiguous block from 0", () => {
    expect(furthestWatched([[0, 40], [60, 100]])).toBe(40);
    expect(furthestWatched([[10, 40]])).toBe(0);
  });

  it("ignores heartbeats faster than 10 s", () => {
    expect(acceptVideoHeartbeat([[0, 10]], [[0, 20]], 5, 100).ignored).toBe(true);
  });

  it("caps new unique seconds at elapsed × 2 + 5 and flags the anomaly", () => {
    // Sending [[0, duration]] in one request must not complete the video.
    const res = acceptVideoHeartbeat([], [[0, 600]], 15, 600);
    expect(res.anomaly).toBe(true);
    expect(uniqueSeconds(res.ranges)).toBe(35);
  });

  it("accepts 2× playback within the allowance", () => {
    const res = acceptVideoHeartbeat([[0, 30]], [[30, 60]], 15, 600);
    expect(res.anomaly).toBe(false);
    expect(res.ranges).toEqual([[0, 60]]);
  });

  it("clips ranges outside 0..duration", () => {
    expect(acceptVideoHeartbeat([], [[-5, 12]], 15, 100).ranges).toEqual([[0, 12]]);
  });
});

describe("course progress (BR-05 / BR-01)", () => {
  it("counts only active materials", () => {
    expect(courseProgress(batch(), { a: done("a"), b: done("b") })).toBe(67);
  });

  it("locks later materials in sequential mode", () => {
    expect(materialState(batch(), "b", {})).toBe("terkunci");
    expect(materialState(batch(), "b", { a: done("a") })).toBe("belum_mulai");
    expect(materialState(batch(), "c", { a: done("a"), b: done("b") })).toBe("belum_mulai");
  });

  it("opens everything in free mode", () => {
    expect(materialState(batch("bebas"), "c", {})).toBe("belum_mulai");
  });
});

describe("quiz scoring & remedial (F-12 / BR-04 / BR-14)", () => {
  const qs: Question[] = [
    { id: "q1", tipe: "pg", pertanyaan: "", opsi: ["a", "b"], kunci: 0, bobot: 1, kategori: "", kesulitan: "mudah", aktif: true },
    { id: "q2", tipe: "pg", pertanyaan: "", opsi: ["a", "b"], kunci: 1, bobot: 2, kategori: "", kesulitan: "mudah", aktif: true },
  ];

  it("weights answers and rounds to 2 decimals", () => {
    expect(scoreQuiz(qs, { q1: 0, q2: 0 })).toBe(33.33);
    expect(scoreQuiz(qs, { q1: 0, q2: 1 })).toBe(100);
  });

  const quizMat: Material = {
    ...mat("quiz", "quiz"),
    quiz: { jenis: "post", waktuMenit: 15, maksPercobaan: 3, questionIds: ["q1", "q2"], acakSoal: true, acakOpsi: true, remedialAktif: true, cooldownJam: 24, siklusRemedial: 2, tampilPembahasan: true },
  };
  const mod: Module = { id: "m", judul: "", deskripsi: "", materials: [mat("read"), quizMat] };
  const attempt = (n: number, at: number, siklus = 0, nilai = 40): QuizAttempt => ({
    id: `t${n}`, userId: "u", materialId: "quiz", percobaanKe: n, siklusRemedial: siklus, status: "disubmit",
    mulaiAt: new Date(at).toISOString(), submittedAt: new Date(at).toISOString(), order: [], opsiOrder: {}, jawaban: {}, ragu: [], nilai,
  });
  const base = { material: quizMat, module: mod, kkm: 70, grants: [], progress: {} };

  it("allows the regular attempts first", () => {
    const s = quizStatus({ ...base, attempts: [attempt(1, 0)], now: 1 });
    expect(s.canStart).toBe(true);
    expect(s.sisaReguler).toBe(2);
  });

  it("enters remedial after attempts run out: cooldown and re-open required", () => {
    const t = Date.parse("2026-12-01T00:00:00Z");
    const attempts = [attempt(1, t), attempt(2, t), attempt(3, t)];
    const early = quizStatus({ ...base, attempts, now: t + H });
    expect(early.inRemedial).toBe(true);
    expect(early.canStart).toBe(false);
    expect(early.needsReopen).toEqual(["read"]);

    const reopened = { read: { userId: "u", materialId: "read", status: "selesai" as const, dibukaAt: new Date(t + 2 * H).toISOString() } };
    expect(quizStatus({ ...base, attempts, progress: reopened, now: t + 23 * H }).canStart).toBe(false);
    const ready = quizStatus({ ...base, attempts, progress: reopened, now: t + 25 * H });
    expect(ready.canStart).toBe(true);
    expect(ready.nextCycle).toBe(1);
  });

  it("locks after two remedial cycles until an admin grants an attempt", () => {
    const attempts = [attempt(1, 0), attempt(2, 0), attempt(3, 0), attempt(4, 0, 1), attempt(5, 0, 2)];
    expect(quizStatus({ ...base, attempts, now: 9e12 }).locked).toBe(true);
    const granted = quizStatus({ ...base, attempts, grants: [{ userId: "u", materialId: "quiz", tambahan: 1, at: "" }], now: 9e12 });
    expect(granted.canStart).toBe(true);
    expect(granted.nextCycle).toBe(ADMIN_GRANT_CYCLE);
  });

  it("treats a pre-test as done once submitted, regardless of score", () => {
    const pre = { ...quizMat, quiz: { ...quizMat.quiz!, jenis: "pre" as const, maksPercobaan: 1 } };
    const s = quizStatus({ ...base, material: pre, attempts: [attempt(1, 0, 0, 10)], now: 1 });
    expect(s.passed).toBe(true);
    expect(s.canStart).toBe(false);
  });
});

describe("webinar (F-04 / BR-12)", () => {
  const w = { mulaiAt: "2026-12-10T02:00:00Z", selesaiAt: "2026-12-10T04:00:00Z", kuota: 2 };
  it("derives status from time and quota", () => {
    expect(webinarStatus(w, 0, Date.parse("2026-12-09T00:00:00Z"))).toBe("open");
    expect(webinarStatus(w, 2, Date.parse("2026-12-09T00:00:00Z"))).toBe("full");
    expect(webinarStatus(w, 2, Date.parse("2026-12-10T03:00:00Z"))).toBe("live");
    expect(webinarStatus(w, 0, Date.parse("2026-12-10T04:00:00Z"))).toBe("done");
  });

  it("uses separate windows for the opening and closing codes", () => {
    const awal = presensiWindow(w, "awal");
    const akhir = presensiWindow(w, "akhir");
    expect(awal.end - awal.start).toBe(30 * 6e4);
    expect(akhir.start).toBe(Date.parse(w.selesaiAt) - 15 * 6e4);
    expect(akhir.end).toBe(Date.parse(w.selesaiAt) + 30 * 6e4);
  });
});

describe("misc rules", () => {
  it("formats certificate numbers (BR-07)", () => {
    expect(certificateNumber("DISKOMINFO", "LIT-DIG", 2026, 142)).toBe("DISKOMINFO/LIT-DIG/2026/00142");
  });

  it("masks identifiers like 3201********0001", () => {
    expect(maskId("3201123456780001")).toBe("3201********0001");
  });

  it("checks password strength (F-06)", () => {
    expect(isStrongPassword("Belajar123")).toBe(true);
    expect(isStrongPassword("belajar123")).toBe(false);
  });

  it("flags learners at risk (F-18)", () => {
    const now = Date.parse("2026-12-20T00:00:00Z");
    const base = { status: "ongoing" as const, quizLocked: false, inRemedial: false, now };
    expect(learnerFlag({ ...base, progress: 50, lastActiveAt: "2026-12-01T00:00:00Z" })).toBe("berisiko");
    expect(learnerFlag({ ...base, progress: 50, lastActiveAt: "2026-12-19T00:00:00Z", batasSelesai: "2026-12-24T00:00:00Z" })).toBe("berisiko");
    expect(learnerFlag({ ...base, progress: 80, lastActiveAt: "2026-12-19T00:00:00Z", batasSelesai: "2026-12-24T00:00:00Z" })).toBe("berjalan");
  });
});
