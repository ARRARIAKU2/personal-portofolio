"use client";
// Per-user view (F-18 "Tampilan per user") + certificate/quiz actions from F-19.
import { useMemo, useState } from "react";
import { LuAward, LuPlus, LuRefreshCw, LuShieldOff, LuTriangleAlert } from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { Button } from "@/components/portofolio-c/ui/Button";
import { Avatar, Badge, Card, ProgressBar } from "@/components/portofolio-c/ui/primitives";
import { toast } from "@/components/portofolio-c/ui/toast";
import { fmtDateTime, fmtScore, fmtShortDate, relativeTime, wibYear } from "@/lib/portofolio-c/format";
import { maskEmail, maskId } from "@/lib/portofolio-c/rules";
import { grantQuizAttempt, reissueCertificate, restoreCertificate, revokeCertificate } from "@/stores/portofolio-c/actions-admin";
import { ROLE_LABEL } from "@/features/portofolio-c/shared/nav";
import { batchById, courseById, enrollmentProgress, findMaterial, instansiName } from "@/stores/portofolio-c/selectors";
import { learnerRows } from "./analytics";
import { ConfirmDialog, Drawer, isSuper } from "./ui";

const ENR: Record<string, { label: string; tone: "amber" | "sky" | "emerald" | "neutral" | "rose" }> = {
  pending: { label: "Menunggu", tone: "amber" },
  ongoing: { label: "Berjalan", tone: "sky" },
  completed: { label: "Selesai", tone: "emerald" },
  expired: { label: "Kedaluwarsa", tone: "neutral" },
  rejected: { label: "Ditolak", tone: "rose" },
};

export function UserDetailDrawer({ userId, onClose }: { userId?: string; onClose: () => void }) {
  const { s, user: admin } = useApp();
  const u = s.users.find((x) => x.id === userId);
  const [revoke, setRevoke] = useState<string>();
  const [restore, setRestore] = useState<string>();

  const data = useMemo(() => {
    if (!u) return null;
    const enrollments = s.enrollments.filter((e) => e.userId === u.id);
    const regs = s.registrations.filter((r) => r.userId === u.id);
    const attempts = s.attempts.filter((a) => a.userId === u.id && a.status !== "berjalan").sort((a, b) => Date.parse(b.submittedAt ?? b.mulaiAt) - Date.parse(a.submittedAt ?? a.mulaiAt));
    const certs = s.certificates.filter((c) => c.userId === u.id);
    const jp = new Map<number, number>();
    for (const c of certs) if (c.status === "sah") jp.set(wibYear(c.issuedAt), (jp.get(wibYear(c.issuedAt)) ?? 0) + c.snapshot.jp);
    const anomalies = s.progress.filter((p) => p.userId === u.id).reduce((t, p) => t + (p.anomali ?? 0), 0);
    const locked = enrollments.flatMap((e) => {
      const b = batchById(s, e.batchId);
      if (!b || e.status !== "ongoing") return [];
      const row = learnerRows(s, b).find((r) => r.user.id === u.id);
      return (row?.lockedMaterials ?? []).map((mid) => ({ mid, judul: findMaterial(s, mid)?.material.judul ?? mid }));
    });
    return { enrollments, regs, attempts, certs, jp: [...jp.entries()].sort((a, b) => b[0] - a[0]), anomalies, locked };
  }, [s, u]);

  return (
    <Drawer open={!!u} onClose={onClose} title={u?.nama ?? ""}>
      {u && data && (
        <div className="space-y-5">
          <Card className="flex items-start gap-3 p-4">
            <Avatar name={u.nama} size={44} />
            <div className="min-w-0 text-[13px]">
              <p className="font-semibold text-stone-900">{u.nama}</p>
              <p className="text-stone-500">{maskEmail(u.email)} · {ROLE_LABEL[u.role]}</p>
              <p className="font-mono text-[12px] text-stone-500">{u.nip ? `NIP ${maskId(u.nip)}` : "Non-ASN"} · {instansiName(s, u.instansiId)}</p>
              <p className="mt-1 text-[12px] text-stone-400">Terakhir login {relativeTime(u.lastLoginAt)}</p>
            </div>
          </Card>

          <div className="grid grid-cols-3 gap-2 text-center">
            {data.jp.slice(0, 2).map(([y, jp]) => (
              <Card key={y} className="p-3"><p className="text-[11.5px] text-stone-500">JP {y}</p><p className="font-mono text-xl font-semibold">{jp}</p></Card>
            ))}
            {data.jp.length === 0 && <Card className="p-3"><p className="text-[11.5px] text-stone-500">JP</p><p className="font-mono text-xl font-semibold">0</p></Card>}
            <Card className="p-3"><p className="text-[11.5px] text-stone-500">Anomali video</p><p className={`font-mono text-xl font-semibold ${data.anomalies ? "text-rose-600" : ""}`}>{data.anomalies}</p></Card>
          </div>

          {data.locked.length > 0 && (
            <Card className="border-rose-200 p-4">
              <p className="flex items-center gap-2 text-[13.5px] font-semibold text-rose-700"><LuTriangleAlert /> Quiz terkunci setelah remedial habis</p>
              <ul className="mt-2 space-y-2">
                {data.locked.map((l) => (
                  <li key={l.mid} className="flex items-center justify-between gap-2 text-[13px]">
                    <span>{l.judul}</span>
                    <Button size="sm" variant="secondary" onClick={() => { const r = grantQuizAttempt(u.id, l.mid, 1); toast(r.ok ? "1 percobaan ditambahkan." : r.error, r.ok ? "success" : "error"); }}>
                      <LuPlus className="size-3.5" /> Tambah percobaan
                    </Button>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <section>
            <h3 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-stone-500">Kursus</h3>
            <ul className="space-y-2">
              {data.enrollments.length === 0 && <li className="text-sm text-stone-500">Belum mengikuti kursus.</li>}
              {data.enrollments.map((e) => {
                const b = batchById(s, e.batchId);
                const c = b && courseById(s, b.courseId);
                const p = enrollmentProgress(s, e);
                return (
                  <Card as="li" key={e.id} className="p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-semibold">{c?.judul}</p>
                        <p className="text-[12px] text-stone-500">{b?.label} · mulai {fmtShortDate(e.enrolledAt)}{e.batasSelesai ? ` · batas ${fmtShortDate(e.batasSelesai)}` : ""}</p>
                      </div>
                      <Badge tone={ENR[e.status]!.tone}>{ENR[e.status]!.label}</Badge>
                    </div>
                    <div className="mt-2 flex items-center gap-2"><ProgressBar value={p} /><span className="font-mono text-[12px]">{p}%</span></div>
                  </Card>
                );
              })}
            </ul>
          </section>

          <section>
            <h3 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-stone-500">Riwayat quiz</h3>
            {data.attempts.length === 0 ? <p className="text-sm text-stone-500">Belum ada percobaan.</p> : (
              <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white text-[13px]">
                {data.attempts.slice(0, 12).map((a) => {
                  const f = findMaterial(s, a.materialId);
                  const pass = f?.material.quiz?.jenis === "pre" || (a.nilai ?? 0) >= (f?.batch.kkm ?? 70);
                  return (
                    <li key={a.id} className="flex items-center justify-between gap-2 px-3 py-2">
                      <span className="min-w-0 truncate">{f?.material.judul} <span className="text-stone-400">· #{a.percobaanKe}{a.siklusRemedial ? (a.siklusRemedial === 99 ? " · tambahan admin" : ` · remedial ${a.siklusRemedial}`) : ""}</span></span>
                      <span className={`font-mono ${pass ? "text-emerald-700" : "text-rose-600"}`}>{fmtScore(a.nilai)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section>
            <h3 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-stone-500">Webinar</h3>
            {data.regs.length === 0 ? <p className="text-sm text-stone-500">Belum mendaftar webinar.</p> : (
              <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white text-[13px]">
                {data.regs.map((r) => {
                  const w = s.webinars.find((x) => x.id === r.webinarId);
                  return (
                    <li key={r.id} className="flex items-center justify-between gap-2 px-3 py-2">
                      <span className="min-w-0 truncate">{w?.judul}</span>
                      <Badge tone={r.status === "hadir" ? "emerald" : r.status === "waitlist" ? "amber" : r.status === "tidak_hadir" || r.status === "batal" ? "neutral" : "sky"}>{r.status.replace("_", " ")}</Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section>
            <h3 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-stone-500">Sertifikat</h3>
            {data.certs.length === 0 ? <p className="text-sm text-stone-500">Belum ada sertifikat.</p> : (
              <ul className="space-y-2">
                {data.certs.map((c) => (
                  <Card as="li" key={c.id} className="p-3 text-[13px]">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 font-semibold"><LuAward className="text-amber-600" /> <span className="truncate">{c.snapshot.judul}</span></p>
                        <p className="font-mono text-[11.5px] text-stone-500">{c.nomor} · v{c.versi} · {fmtDateTime(c.issuedAt)}</p>
                        {c.status === "dicabut" && <p className="mt-1 text-[12px] text-rose-600">Dicabut: {c.alasanCabut}</p>}
                      </div>
                      <Badge tone={c.status === "sah" ? "emerald" : "rose"}>{c.status === "sah" ? "Sah" : "Dicabut"}</Badge>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Button size="sm" variant="ghost" onClick={() => { const r = reissueCertificate(c.id); toast(r.ok ? "Sertifikat diterbitkan ulang (nomor & QR tetap)." : r.error, r.ok ? "success" : "error"); }}>
                        <LuRefreshCw className="size-3.5" /> Terbitkan ulang
                      </Button>
                      {isSuper(admin) && (c.status === "sah" ? (
                        <Button size="sm" variant="ghost" className="text-rose-700" onClick={() => setRevoke(c.id)}><LuShieldOff className="size-3.5" /> Cabut</Button>
                      ) : (
                        <Button size="sm" variant="ghost" onClick={() => setRestore(c.id)}>Pulihkan</Button>
                      ))}
                    </div>
                  </Card>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
      <ConfirmDialog
        open={!!revoke}
        onClose={() => setRevoke(undefined)}
        title="Cabut sertifikat"
        danger
        confirmLabel="Cabut sertifikat"
        description="Sertifikat tetap tercatat dan tampil “Tidak sah” beserta alasan di halaman verifikasi publik."
        reason={{ label: "Alasan pencabutan" }}
        onConfirm={(alasan) => { const r = revokeCertificate(revoke!, alasan); toast(r.ok ? "Sertifikat dicabut." : r.error, r.ok ? "success" : "error"); return r.ok; }}
      />
      <ConfirmDialog
        open={!!restore}
        onClose={() => setRestore(undefined)}
        title="Pulihkan sertifikat"
        confirmLabel="Pulihkan"
        reason={{ label: "Alasan pemulihan" }}
        onConfirm={(alasan) => { const r = restoreCertificate(restore!, alasan); toast(r.ok ? "Sertifikat dipulihkan." : r.error, r.ok ? "success" : "error"); return r.ok; }}
      />
    </Drawer>
  );
}
