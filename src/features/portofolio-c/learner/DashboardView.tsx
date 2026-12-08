"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { LuArrowRight, LuAward, LuBookOpen, LuCircleCheck, LuDownload, LuGraduationCap, LuSearch, LuTarget, LuUserRound, LuVideo } from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { CoverArt } from "@/components/portofolio-c/ui/art";
import { Button, ButtonLink } from "@/components/portofolio-c/ui/Button";
import { Segmented } from "@/components/portofolio-c/ui/form";
import { Badge, Callout, Card, CardHeader, EmptyState, PageHeader, ProgressBar, ProgressRing, Stat } from "@/components/portofolio-c/ui/primitives";
import { toast } from "@/components/portofolio-c/ui/toast";
import { CompleteProfileModal } from "@/features/portofolio-c/shared/CompleteProfileModal";
import { countdown, fmtDate, fmtDateTime, fmtScore, fmtShortDate, wibDayKey } from "@/lib/portofolio-c/format";
import { joinWebinar } from "@/stores/portofolio-c/actions";
import { BASE, findMaterial, jpThisYear, webinarPublicStatus } from "@/stores/portofolio-c/selectors";
import { useNow } from "@/stores/portofolio-c/store";
import type { Enrollment } from "@/types/portofolio-c";
import { CourseCard } from "./CourseCard";
import { QUIZ_JENIS, myEnrollments } from "./helpers";

type Tab = "ongoing" | "pending" | "completed" | "expired";

export function DashboardView() {
  const { s, user } = useApp();
  const now = useNow(30_000);
  const [tab, setTab] = useState<Tab>("ongoing");
  const [profileOpen, setProfileOpen] = useState(false);

  const views = useMemo(() => myEnrollments(s, user.id, now), [s, user.id, now]);
  const certs = useMemo(() => s.certificates.filter((c) => c.userId === user.id).sort((a, b) => Date.parse(b.issuedAt) - Date.parse(a.issuedAt)), [s.certificates, user.id]);
  const jp = jpThisYear(s, user.id, now);
  const target = s.settings.pembelajaran.targetJp;
  const cont = views.find((v) => v.e.status === "ongoing");

  const activity = useMemo(() => {
    const mine = new Map(s.activity.filter((a) => a.userId === user.id).map((a) => [a.tanggal, a.detik]));
    return Array.from({ length: 28 }, (_, i) => {
      const ts = now - (27 - i) * 864e5;
      const key = wibDayKey(ts);
      return { key, label: fmtDate(new Date(ts).toISOString(), { day: "numeric", month: "short" }), menit: Math.round((mine.get(key) ?? 0) / 60) };
    });
  }, [s.activity, user.id, now]);
  const totalMin = activity.reduce((t, d) => t + d.menit, 0);
  const activeDays = activity.filter((d) => d.menit > 0).length;

  const scores = useMemo(() => {
    const byMat = new Map<string, { best: number; last: number }>();
    for (const a of s.attempts) {
      if (a.userId !== user.id || a.status === "berjalan") continue;
      const cur = byMat.get(a.materialId);
      const t = Date.parse(a.submittedAt ?? a.mulaiAt);
      byMat.set(a.materialId, { best: Math.max(cur?.best ?? 0, a.nilai ?? 0), last: Math.max(cur?.last ?? 0, t) });
    }
    return [...byMat.entries()]
      .sort((a, b) => b[1].last - a[1].last)
      .slice(0, 5)
      .map(([mid, v]) => {
        const f = findMaterial(s, mid);
        const course = f && s.courses.find((c) => c.id === f.batch.courseId);
        const pre = f?.material.quiz?.jenis === "pre";
        return { mid, judul: f?.material.judul ?? "Quiz", course: course?.judul ?? "", best: v.best, kkm: f?.batch.kkm ?? 70, pre, lulus: pre || v.best >= (f?.batch.kkm ?? 70), jenis: QUIZ_JENIS[f?.material.quiz?.jenis ?? "post"] };
      });
  }, [s, user.id]);

  const webinars = useMemo(
    () =>
      s.registrations
        .filter((r) => r.userId === user.id && (r.status === "terdaftar" || r.status === "waitlist" || r.status === "hadir"))
        .map((r) => ({ r, w: s.webinars.find((w) => w.id === r.webinarId)! }))
        .filter(({ w }) => w && Date.parse(w.selesaiAt) > now)
        .sort((a, b) => Date.parse(a.w.mulaiAt) - Date.parse(b.w.mulaiAt))
        .slice(0, 3),
    [s.registrations, s.webinars, user.id, now],
  );

  const tabs: { value: Tab; label: string; count: number }[] = (
    [
      ["ongoing", "Berjalan"],
      ["pending", "Menunggu persetujuan"],
      ["completed", "Selesai"],
      ["expired", "Kedaluwarsa"],
    ] as [Enrollment["status"], string][]
  ).map(([value, label]) => ({ value: value as Tab, label, count: views.filter((v) => v.e.status === value).length }));
  const listed = views.filter((v) => v.e.status === tab);

  const gabung = (webinarId: string) => {
    const res = joinWebinar(webinarId);
    if (!res.ok) return toast(res.error, "error");
    window.open(res.link, "_blank", "noopener,noreferrer");
    toast("Kehadiran Gabung tercatat. Jangan lupa isi presensi.", "info");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={fmtDate(new Date(now).toISOString(), { weekday: "long", day: "numeric", month: "long" })}
        title={`Halo, ${user.nama.split(" ")[0]}`}
        description="Posisi belajar Anda, apa yang perlu dilanjutkan, dan apa yang sudah dicapai."
        actions={<ButtonLink href={`${BASE}/pelatihan`} variant="secondary"><LuSearch className="size-4" /> Jelajahi katalog</ButtonLink>}
      />

      {!user.profilLengkapAt && (
        <Callout tone="amber" icon={<LuUserRound />} title="Profil Anda belum lengkap">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>Lengkapi kategori peserta, instansi, dan no. HP sebelum enroll pelatihan atau mendaftar webinar pertama.</span>
            <Button size="sm" variant="accent" onClick={() => setProfileOpen(true)}>Lengkapi sekarang</Button>
          </div>
        </Callout>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Kursus diikuti" value={views.filter((v) => v.e.status !== "pending").length} icon={<LuBookOpen />} hint={`${views.filter((v) => v.e.status === "pending").length} menunggu persetujuan`} />
        <Stat label="Kursus selesai" value={views.filter((v) => v.e.status === "completed").length} icon={<LuCircleCheck />} />
        <Stat label="Sertifikat" value={certs.filter((c) => c.status === "sah").length} icon={<LuAward />} />
        <Stat label="Total JP tahun ini" value={jp} icon={<LuGraduationCap />} hint={`target ${target} JP`} />
      </div>

      {views.length === 0 ? (
        <EmptyState icon={<LuBookOpen />} title="Belum ada pelatihan. Jelajahi katalog" description="Pilih pelatihan daring yang sesuai kebutuhan jabatan Anda. Semua gratis dan berbobot JP." action={<ButtonLink href={`${BASE}/pelatihan`}>Buka katalog pelatihan</ButtonLink>} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {cont ? (
            <Card className="overflow-hidden lg:col-span-2">
              <div className="grid sm:grid-cols-[200px_1fr]">
                <CoverArt hue={cont.course.hue} seed={cont.course.kode} label={cont.course.kode} className="h-32 sm:h-full" />
                <div className="p-5">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-teal-700">Lanjutkan belajar</p>
                  <h2 className="mt-1 text-lg font-bold tracking-tight text-stone-900">{cont.course.judul}</h2>
                  <p className="mt-1 text-[13.5px] text-stone-600">
                    Berikutnya: <span className="font-semibold text-stone-800">{cont.next?.judul ?? "—"}</span>
                  </p>
                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-[12.5px] text-stone-500">
                      <span>{cont.batch.label}</span>
                      <span className="font-mono font-semibold tabular-nums text-stone-800">{cont.progress}%</span>
                    </div>
                    <ProgressBar value={cont.progress} label="Progress kursus" />
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    {cont.daysLeft != null ? (
                      <Badge tone={cont.daysLeft <= 7 ? "rose" : "neutral"}>Sisa {cont.daysLeft} hari menuju batas waktu</Badge>
                    ) : (
                      <span />
                    )}
                    <ButtonLink href={cont.href}>Lanjutkan <LuArrowRight className="size-4" /></ButtonLink>
                  </div>
                </div>
              </div>
            </Card>
          ) : (
            <Card className="grid place-items-center p-6 text-center lg:col-span-2">
              <div>
                <p className="font-semibold text-stone-900">Tidak ada kursus berjalan</p>
                <p className="mt-1 text-sm text-stone-500">Ambil pelatihan baru untuk menambah JP tahun ini.</p>
                <ButtonLink href={`${BASE}/pelatihan`} className="mt-4" variant="subtle">Lihat katalog</ButtonLink>
              </div>
            </Card>
          )}
          <Card className="flex flex-col items-center p-5 text-center">
            <p className="flex items-center gap-1.5 self-start text-[15px] font-semibold text-stone-900"><LuTarget className="text-teal-700" /> Target JP {new Date(now).getFullYear()}</p>
            <div className="my-3">
              <ProgressRing value={(jp / target) * 100} label={`${jp} dari ${target} JP`}>
                <span className="font-mono text-2xl font-bold tabular-nums text-stone-900">{jp}</span>
                <span className="-mt-1 block text-[12px] text-stone-500">dari {target} JP</span>
              </ProgressRing>
            </div>
            <p className="text-[13px] text-stone-500">{jp >= target ? "Target tahunan tercapai. Luar biasa!" : `Kurang ${target - jp} JP dari kursus selesai & webinar hadir.`}</p>
          </Card>
        </div>
      )}

      {views.length > 0 && (
        <section aria-labelledby="kursus-saya" className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 id="kursus-saya" className="text-[17px] font-bold tracking-tight text-stone-900">Kursus saya</h2>
            <Segmented value={tab} onChange={setTab} options={tabs} size="sm" />
          </div>
          {listed.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{listed.map((v) => <CourseCard key={v.e.id} v={v} />)}</div>
          ) : (
            <p className="rounded-2xl border border-dashed border-stone-300 px-4 py-8 text-center text-sm text-stone-500">Tidak ada kursus di tab ini.</p>
          )}
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Aktivitas belajar" description="Menit belajar per hari, 4 minggu terakhir" action={<span className="text-right text-[12.5px] text-stone-500"><span className="font-mono font-semibold tabular-nums text-stone-900">{totalMin}</span> menit · {activeDays} hari aktif</span>} />
          <div className="h-56 px-2 pb-3 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activity} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#ece9e2" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#78716c" }} tickLine={false} axisLine={false} interval={6} />
                <YAxis tick={{ fontSize: 11, fill: "#78716c" }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip cursor={{ fill: "#f0fdfa" }} contentStyle={{ borderRadius: 12, border: "1px solid #e7e5e4", fontSize: 12 }} formatter={(v) => [`${v} menit`, "Belajar"]} />
                <Bar dataKey="menit" fill="#0f766e" radius={[4, 4, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="Nilai quiz" description="5 quiz terakhir · nilai tertinggi" />
          <ul className="divide-y divide-stone-100 px-5 pb-3 pt-2">
            {scores.length === 0 && <li className="py-6 text-center text-sm text-stone-500">Belum ada quiz dikerjakan.</li>}
            {scores.map((q) => (
              <li key={q.mid} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-semibold text-stone-900">{q.judul}</p>
                  <p className="truncate text-[12px] text-stone-500">{q.jenis} · {q.course}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-mono text-[15px] font-semibold tabular-nums text-stone-900">{fmtScore(q.best)}</p>
                  {q.pre ? <Badge tone="neutral">tanpa KKM</Badge> : <Badge tone={q.lulus ? "emerald" : "rose"}>{q.lulus ? "Lulus" : "Belum lulus"} · KKM {q.kkm}</Badge>}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Webinar mendatang" description="Yang sudah Anda daftari" action={<Link href={`${BASE}/dashboard/webinar`} className="text-[13px] font-semibold text-teal-800 hover:underline">Semua</Link>} />
          <ul className="space-y-2 p-5 pt-3">
            {webinars.length === 0 && (
              <li className="rounded-xl bg-stone-50 px-4 py-6 text-center text-sm text-stone-500">
                Belum ada webinar terdaftar. <Link href={`${BASE}/webinar`} className="font-semibold text-teal-800 hover:underline">Lihat jadwal</Link>
              </li>
            )}
            {webinars.map(({ r, w }) => {
              const st = webinarPublicStatus(s, w, now);
              return (
                <li key={r.id} className="flex items-center gap-3 rounded-xl border border-stone-200 p-3">
                  <CoverArt hue={w.hue} seed={w.kode} variant="webinar" className="size-12 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-[13.5px] font-semibold text-stone-900">{w.judul}</p>
                    <p className="text-[12px] text-stone-500">
                      {st === "live" ? <span className="font-semibold text-rose-600">● Sedang berlangsung</span> : `${fmtDateTime(w.mulaiAt)} · mulai ${countdown(w.mulaiAt, now)} lagi`}
                    </p>
                  </div>
                  {r.status === "waitlist" ? (
                    <Badge tone="amber">Waitlist #{r.urutanWaitlist}</Badge>
                  ) : st === "live" ? (
                    <Button size="sm" onClick={() => gabung(w.id)}><LuVideo className="size-3.5" /> Gabung</Button>
                  ) : (
                    <Badge tone="teal">Terdaftar</Badge>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Sertifikat terbaru" action={<Link href={`${BASE}/dashboard/sertifikat`} className="text-[13px] font-semibold text-teal-800 hover:underline">Semua</Link>} />
          <ul className="space-y-2 p-5 pt-3">
            {certs.length === 0 && <li className="rounded-xl bg-stone-50 px-4 py-6 text-center text-sm text-stone-500">Sertifikat terbit otomatis saat kursus selesai atau webinar dihadiri.</li>}
            {certs.slice(0, 3).map((c) => (
              <li key={c.id} className="flex items-center gap-3 rounded-xl border border-stone-200 p-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-700"><LuAward className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-[13.5px] font-semibold text-stone-900">{c.snapshot.judul}</p>
                  <p className="text-[12px] text-stone-500">{c.snapshot.jp} JP · {fmtShortDate(c.issuedAt)}</p>
                </div>
                {c.status === "dicabut" ? (
                  <Badge tone="rose">Dicabut</Badge>
                ) : (
                  <ButtonLink href={`${BASE}/sertifikat/${c.id}/cetak`} size="sm" variant="secondary" aria-label={`Unduh sertifikat ${c.snapshot.judul}`}><LuDownload className="size-3.5" /> Unduh</ButtonLink>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <CompleteProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} onDone={() => { setProfileOpen(false); toast("Profil tersimpan. Anda sudah bisa enroll dan mendaftar webinar."); }} />
    </div>
  );
}
