import { describe, expect, it } from "vitest";
import { seed } from "@/mocks/portofolio-c/seed";
import { webinarStatus } from "../rules";

describe("demo seed invariants", () => {
  const s = seed(Date.parse("2026-12-08T03:00:00Z"));

  it("keeps the unique constraints from the data model", () => {
    const regs = s.registrations.map((r) => `${r.webinarId}:${r.userId}`);
    expect(new Set(regs).size).toBe(regs.length);
    const enrol = s.enrollments.map((e) => `${e.userId}:${e.batchId}`);
    expect(new Set(enrol).size).toBe(enrol.length);
    const certs = s.certificates.map((c) => `${c.userId}:${c.sourceType}:${c.sourceId}`);
    expect(new Set(certs).size).toBe(certs.length);
    expect(new Set(s.certificates.map((c) => c.nomor)).size).toBe(s.certificates.length);
    expect(new Set(s.users.map((u) => u.email)).size).toBe(s.users.length);
  });

  it("has exactly one open batch per course", () => {
    for (const c of s.courses) expect(s.batches.filter((b) => b.courseId === c.id && b.status === "open")).toHaveLength(1);
  });

  it("has one live webinar and one full webinar", () => {
    const now = Date.parse(s.seededAt);
    const counted = (id: string) => s.registrations.filter((r) => r.webinarId === id && r.status !== "batal" && r.status !== "waitlist").length;
    const statuses = s.webinars.filter((w) => w.status === "published").map((w) => webinarStatus(w, counted(w.id), now));
    expect(statuses.filter((x) => x === "live")).toHaveLength(1);
    expect(statuses).toContain("full");
  });
});
