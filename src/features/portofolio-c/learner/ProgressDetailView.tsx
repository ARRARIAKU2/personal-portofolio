"use client";
import Link from "next/link";
import { useMemo } from "react";
import { LuArrowLeft, LuArrowRight, LuBookOpen, LuCircleCheck, LuCircleDot, LuFileQuestion, LuLock, LuCircle, LuVideo } from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { ButtonLink } from "@/components/portofolio-c/ui/Button";
import { Badge, Callout, Card, CardHeader, EmptyState, PageHeader, ProgressBar, Stat } from "@/components/portofolio-c/ui/primitives";
import { fmtDate, fmtDateTime, fmtScore } from "@/lib/portofolio-c/format";
import { ADMIN_GRANT_CYCLE, materialState, moduleProgress } from "@/lib/portofolio-c/rules";
import { BASE, progressMap } from "@/stores/portofolio-c/selectors";
import { useNow } from "@/stores/portofolio-c/store";
import { ENROLL_STATUS, QUIZ_JENIS, enrollmentView, materialHref, missingRequirements, statusMaterialLabel } from "./helpers";

const TYPE_ICON = { reading: LuBookOpen, video: LuVideo, quiz: LuFileQuestion };

export function ProgressDetailView({ enrollmentId }: { enrollmentId: string }) {
  const { s, user } = useApp();
  const now = useNow(60_000);
  const e = s.enrollments.find((x) => x.id === enrollmentId && x.userId === user.id);
  const v = e && enrollmentView(s, e, now);
  const pmap = useMemo(() => progressMap(s, user.id), [s, user.id]);

  if (!v) return <EmptyState title="Kursus tidak ditemukan" action={<ButtonLink href={`${BASE}/dashboard/kursus`}>Kembali</ButtonLink>} />;

  const matIds = new Set(v.batch.modules.flatMap((m) => m.materials.map((x) => x.id)));
  const attempts = s.attempts.filter((a) => a.userId === user.id && matIds.has(a.materialId) && a.status !== "berjalan").sort((a, b) => Date.parse(b.submittedAt ?? b.mulaiAt) - Date.parse(a.submittedAt ?? a.mulaiAt));
  // Heartbeat seconds are stored per user per day (not per material) in this
  // demo, so course learning time is estimated from completed materials.
  const minutes = v.batch.modules.flatMap((m) => m.materials).filter((m) => pmap[m.id]?.status === "selesai").reduce((t, m) => t + m.estimasiMenit, 0);
  const missing = missingRequirements(s, v);
  const st = ENROLL_STATUS[v.e.status];

  return (
    <div className="space-y-6">
      <Link href={`${BASE}/dashboard/kursus`} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-stone-500 hover:text-stone-900"><LuArrowLeft className="size-4" /> Kursus saya</Link>
      <PageHeader
        kicker={`${v.course.kode} · ${v.batch.label}`}
        title={v.course.judul}
        description={<span className="inline-flex items-center gap-2"><Badge tone={st.tone} dot>{st.label}</Badge> Mode {v.batch.modeUrutan} · KKM {v.batch.kkm}</span>}
        actions={v.e.status === "ongoing" ? <ButtonLink href={v.href}>Lanjutkan <LuArrowRight className="size-4" /></ButtonLink> : undefined}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Progress kursus" value={`${v.progress}%`} hint={<ProgressBar value={v.progress} className="mt-1 w-24" />} />
        <Stat label="Quiz lulus" value={`${v.quizzesPassed}/${v.quizzesTotal}`} hint="post-test & kuis modul" />
        <Stat label="Waktu belajar" value={`${minutes} mnt`} hint="dari materi selesai" />
        <Stat label="Mulai → selesai" value={<span className="text-base">{fmtDate(v.e.enrolledAt, { day: "numeric", month: "short" })} → {v.e.completedAt ? fmtDate(v.e.completedAt, { day: "numeric", month: "short" }) : "…"}</span>} hint={v.e.batasSelesai ? `batas ${fmtDate(v.e.batasSelesai, { day: "numeric", month: "short", year: "numeric" })}` : "tanpa batas waktu"} />
      </div>

      {v.e.status !== "completed" && missing.length > 0 && (
        <Callout tone={v.e.status === "expired" ? "rose" : "sky"} title="Syarat sertifikat yang belum terpenuhi">
          <ul className="mt-1 list-disc pl-4">{missing.map((m) => <li key={m}>{m}</li>)}</ul>
        </Callout>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5 [&>*]:min-w-0">
        <div className="space-y-4 lg:col-span-3">
          {v.batch.modules.map((mod, mi) => {
            const pct = moduleProgress(mod, pmap);
            return (
              <Card key={mod.id}>
                <div className="flex items-center justify-between gap-4 px-5 pt-5">
                  <div>
                    <p className="text-[12px] font-semibold text-stone-500">Modul {mi + 1}</p>
                    <h3 className="font-semibold text-stone-900">{mod.judul}</h3>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums text-stone-800">{pct}%</span>
                </div>
                <ProgressBar value={pct} className="mx-5 mt-2 w-auto" />
                <ul className="mt-3 divide-y divide-stone-100 border-t border-stone-100">
                  {mod.materials.filter((m) => m.aktif).map((m) => {
                    const ms = materialState(v.batch, m.id, pmap);
                    const Icon = TYPE_ICON[m.tipe];
                    const StIcon = ms === "selesai" ? LuCircleCheck : ms === "terkunci" ? LuLock : ms === "berjalan" ? LuCircleDot : LuCircle;
                    const open = ms !== "terkunci" && v.e.status !== "pending" && v.e.status !== "expired";
                    const row = (
                      <>
                        <Icon className="size-4 shrink-0 text-stone-400" />
                        <span className="min-w-0 flex-1 truncate text-[14px] text-stone-800">{m.judul}{m.quiz && <span className="ml-1.5 text-[12px] text-stone-500">· {QUIZ_JENIS[m.quiz.jenis]}</span>}</span>
                        <span className={`flex items-center gap-1 text-[12.5px] font-medium ${ms === "selesai" ? "text-emerald-700" : ms === "berjalan" ? "text-teal-700" : "text-stone-400"}`}>
                          <StIcon className="size-3.5" /> {statusMaterialLabel(ms)}
                        </span>
                      </>
                    );
                    return (
                      <li key={m.id}>
                        {open ? <Link href={materialHref(v.course, m.id)} className="flex items-center gap-3 px-5 py-3 hover:bg-stone-50">{row}</Link> : <div className="flex items-center gap-3 px-5 py-3">{row}</div>}
                      </li>
                    );
                  })}
                </ul>
              </Card>
            );
          })}
        </div>

        <Card className="h-fit lg:col-span-2">
          <CardHeader title="Riwayat percobaan quiz" description="Nilai tertinggi yang dicatat" />
          <div className="overflow-x-auto p-5 pt-3">
            {attempts.length === 0 ? (
              <p className="py-4 text-center text-sm text-stone-500">Belum ada percobaan.</p>
            ) : (
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="text-left text-[11.5px] uppercase tracking-wide text-stone-500">
                    <th className="pb-2 font-semibold">Quiz</th>
                    <th className="pb-2 font-semibold">Tanggal</th>
                    <th className="pb-2 text-right font-semibold">Nilai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {attempts.map((a) => {
                    const mat = v.batch.modules.flatMap((m) => m.materials).find((m) => m.id === a.materialId)!;
                    const pre = mat.quiz?.jenis === "pre";
                    const lulus = pre || (a.nilai ?? 0) >= v.batch.kkm;
                    return (
                      <tr key={a.id}>
                        <td className="py-2 pr-2">
                          <p className="font-medium text-stone-800">{mat.judul}</p>
                          <p className="text-[11.5px] text-stone-500">
                            Percobaan {a.percobaanKe}
                            {a.siklusRemedial > 0 && (a.siklusRemedial === ADMIN_GRANT_CYCLE ? " · tambahan admin" : ` · remedial ${a.siklusRemedial}`)}
                            {a.status === "habis_waktu" && " · waktu habis"}
                          </p>
                        </td>
                        <td className="whitespace-nowrap py-2 pr-2 text-stone-500">{fmtDateTime(a.submittedAt)}</td>
                        <td className="py-2 text-right">
                          <span className="font-mono font-semibold tabular-nums">{fmtScore(a.nilai)}</span>
                          <span className={`block text-[11.5px] font-semibold ${pre ? "text-stone-500" : lulus ? "text-emerald-700" : "text-rose-600"}`}>{pre ? "Pre-test" : lulus ? "Lulus" : "Tidak lulus"}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
