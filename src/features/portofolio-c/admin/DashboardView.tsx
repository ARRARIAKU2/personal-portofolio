"use client";
// F-17 Dashboard admin.
import Link from "next/link";
import { useMemo, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { LuArrowRight, LuAward, LuBookOpen, LuGlobe, LuInbox, LuLock, LuUserCheck, LuUserPlus, LuUsers, LuUserX, LuVideo, LuChartLine } from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { Segmented } from "@/components/portofolio-c/ui/form";
import { Card, CardHeader, PageHeader, ProgressBar, Stat } from "@/components/portofolio-c/ui/primitives";
import { fmtDateTime, fmtNumber, relativeTime } from "@/lib/portofolio-c/format";
import { BASE, courseStats, webinarCounts } from "@/stores/portofolio-c/selectors";
import { useNow } from "@/stores/portofolio-c/store";
import { cn } from "@/lib/utils";
import { delta, inRange, lockedQuizzes, visitStats, weeklySeries } from "./analytics";
import { isSuper } from "./ui";

type Range = "7" | "30" | "90" | "ytd";

export function DashboardView() {
  const { s, user } = useApp();
  const now = useNow(60_000);
  const [range, setRange] = useState<Range>("30");
  const superAdmin = isSuper(user);

  const { from, prevFrom, days } = useMemo(() => {
    if (range === "ytd") {
      const y = new Date(now).getUTCFullYear();
      const f = Date.parse(`${y}-01-01T00:00:00+07:00`);
      const len = now - f;
      return { from: f, prevFrom: f - len, days: Math.max(1, Math.round(len / 864e5)) };
    }
    const n = Number(range);
    return { from: now - n * 864e5, prevFrom: now - 2 * n * 864e5, days: n };
  }, [range, now]);

  const kpi = useMemo(() => {
    const learners = s.users.filter((u) => u.role === "user");
    const activeUsers = learners.filter((u) => u.status === "active");
    const activeCur = learners.filter((u) => inRange(u.lastLoginAt, from, now)).length;
    const activePrev = learners.filter((u) => inRange(u.lastLoginAt, prevFrom, from)).length;
    const newCur = learners.filter((u) => inRange(u.createdAt, from, now)).length;
    const newPrev = learners.filter((u) => inRange(u.createdAt, prevFrom, from)).length;
    const certCur = s.certificates.filter((c) => inRange(c.issuedAt, from, now)).length;
    const certPrev = s.certificates.filter((c) => inRange(c.issuedAt, prevFrom, from)).length;
    const month = new Date(now).toISOString().slice(0, 7);
    const prevMonth = new Date(Date.parse(`${month}-01T00:00:00Z`) - 864e5).toISOString().slice(0, 7);
    const webCur = s.webinars.filter((w) => w.status === "published" && w.mulaiAt.startsWith(month)).length;
    const webPrev = s.webinars.filter((w) => w.status === "published" && w.mulaiAt.startsWith(prevMonth)).length;
    const counted = s.enrollments.filter((e) => e.status !== "pending" && e.status !== "rejected");
    const rate = (list: typeof counted) => (list.length ? Math.round((list.filter((e) => e.status === "completed").length / list.length) * 100) : 0);
    const enrCur = counted.filter((e) => inRange(e.enrolledAt, from, now));
    const enrPrev = counted.filter((e) => inRange(e.enrolledAt, prevFrom, from));
    return {
      totalActive: activeUsers.length,
      activeCur,
      activeDelta: delta(activeCur, activePrev),
      newCur,
      newDelta: delta(newCur, newPrev),
      courses: s.courses.filter((c) => c.status === "published").length,
      webCur,
      webDelta: delta(webCur, webPrev),
      certCur,
      certDelta: delta(certCur, certPrev),
      completion: rate(counted),
      completionDelta: rate(enrCur) - rate(enrPrev),
    };
  }, [s, from, prevFrom, now]);

  const actions = useMemo(() => {
    const pending = s.enrollments.filter((e) => e.status === "pending").length;
    const locked = lockedQuizzes(s, now).length;
    const deletions = s.users.filter((u) => u.deletionRequest?.status === "pending").length;
    const messages = s.messages.filter((m) => m.status === "baru").length;
    const noLink = s.webinars.filter((w) => w.status !== "archived" && !w.linkMeeting && Date.parse(w.mulaiAt) - now < 864e5 * 1.5 && Date.parse(w.mulaiAt) > now).length;
    return [
      { label: "Pengajuan enroll menunggu", count: pending, href: `${BASE}/admin/kursus?tab=pengajuan`, icon: LuUserCheck, show: true },
      { label: "Quiz terkunci (remedial habis)", count: locked, href: `${BASE}/admin/progress?status=quiz_terkunci`, icon: LuLock, show: true },
      { label: "Permintaan hapus akun", count: deletions, href: `${BASE}/admin/pengguna?filter=hapus`, icon: LuUserX, show: superAdmin },
      { label: "Pesan kontak baru", count: messages, href: `${BASE}/admin/konten?tab=pesan`, icon: LuInbox, show: true },
      { label: "Webinar tanpa link H-1", count: noLink, href: `${BASE}/admin/webinar?filter=tanpa-link`, icon: LuVideo, show: true },
    ].filter((a) => a.show);
  }, [s, now, superAdmin]);

  const trend = useMemo(() => weeklySeries(s, 12, now), [s, now]);
  const topCourses = useMemo(
    () => s.courses.map((c) => ({ c, st: courseStats(s, c.id) })).sort((a, b) => b.st.peserta - a.st.peserta).slice(0, 5),
    [s],
  );
  const upcoming = useMemo(
    () => s.webinars.filter((w) => w.status === "published" && Date.parse(w.selesaiAt) > now).sort((a, b) => Date.parse(a.mulaiAt) - Date.parse(b.mulaiAt)).slice(0, 3),
    [s.webinars, now],
  );
  const visits = useMemo(() => visitStats(Math.min(days, 90), s.seededAt), [days, s.seededAt]);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="F-17 · Ringkasan"
        title={`Selamat datang, ${user.nama.split(" ")[0]}`}
        description="Kondisi portal dan hal yang perlu ditindaklanjuti hari ini."
        actions={
          <Segmented<Range>
            size="sm"
            value={range}
            onChange={setRange}
            options={[{ value: "7", label: "7 hari" }, { value: "30", label: "30 hari" }, { value: "90", label: "90 hari" }, { value: "ytd", label: "Tahun ini" }]}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {superAdmin && <Stat label="User aktif" value={fmtNumber(kpi.activeCur)} trend={kpi.activeDelta} hint={`dari ${fmtNumber(kpi.totalActive)} akun`} icon={<LuUsers />} />}
        {superAdmin && <Stat label="User baru" value={fmtNumber(kpi.newCur)} trend={kpi.newDelta} hint="vs periode lalu" icon={<LuUserPlus />} />}
        <Stat label="Kursus published" value={kpi.courses} hint="total aktif" icon={<LuBookOpen />} />
        <Stat label="Webinar bulan ini" value={kpi.webCur} trend={kpi.webDelta} hint="vs bulan lalu" icon={<LuVideo />} />
        <Stat label="Sertifikat terbit" value={fmtNumber(kpi.certCur)} trend={kpi.certDelta} hint="vs periode lalu" icon={<LuAward />} />
        <Stat label="Completion rate" value={`${kpi.completion}%`} trend={kpi.completionDelta} hint="poin, enroll periode ini" icon={<LuChartLine />} />
      </div>

      <section aria-labelledby="perlu-tindakan">
        <h2 id="perlu-tindakan" className="mb-3 text-[15px] font-semibold text-stone-900">Perlu tindakan</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {actions.map((a) => (
            <Link
              key={a.label}
              href={a.href}
              className={cn(
                "group flex items-center gap-3 rounded-2xl border bg-white p-4 transition-colors hover:border-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600",
                a.count ? "border-amber-200" : "border-stone-200",
              )}
            >
              <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl text-lg", a.count ? "bg-amber-50 text-amber-700" : "bg-stone-100 text-stone-400")}><a.icon /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-mono text-xl font-semibold tabular-nums text-stone-900">{a.count}</span>
                <span className="block text-[12.5px] leading-tight text-stone-500">{a.label}</span>
              </span>
              <LuArrowRight className="size-4 text-stone-300 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-700" />
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Tren pendaftaran & enroll" description="Per minggu, 12 minggu terakhir" />
          <div className="h-72 px-2 pb-4 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="#e7e5df" vertical={false} />
                <XAxis dataKey="minggu" tick={{ fontSize: 11, fill: "#78716c" }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#78716c" }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e7e5e4", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="pendaftaran" name="Pendaftaran user" stroke="#d97706" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="enroll" name="Enroll kursus" stroke="#0f766e" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="Kunjungan publik" description={`${days} hari · analytics self-hosted (Umami)`} action={<LuGlobe className="text-teal-700" />} />
          <div className="px-5 pb-5 pt-3">
            <div className="flex items-baseline gap-4">
              <p className="font-mono text-3xl font-semibold tabular-nums">{fmtNumber(visits.total)}</p>
              <p className="text-[12.5px] text-stone-500">{fmtNumber(visits.unik)} pengunjung unik</p>
            </div>
            <ul className="mt-4 space-y-3">
              {visits.pages.map((p) => (
                <li key={p.path}>
                  <div className="flex justify-between text-[13px]"><span className="text-stone-700">{p.label}</span><span className="font-mono tabular-nums text-stone-500">{fmtNumber(p.kunjungan)}</span></div>
                  <ProgressBar value={p.share * 100 * 3} className="mt-1" label={p.label} />
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader title="Kursus terpopuler" description="Top 5 berdasarkan enroll" action={<Link href={`${BASE}/admin/kursus`} className="text-[12.5px] font-semibold text-teal-700 hover:underline">Semua</Link>} />
          <ol className="space-y-3 px-5 pb-5 pt-4">
            {topCourses.map(({ c, st }, i) => (
              <li key={c.id} className="flex items-center gap-3">
                <span className="w-4 font-mono text-[12px] text-stone-400">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <Link href={`${BASE}/admin/kursus/${c.id}`} className="block truncate text-[13.5px] font-semibold text-stone-800 hover:text-teal-800">{c.judul}</Link>
                  <div className="mt-1 flex items-center gap-2"><ProgressBar value={st.completionRate} label="completion rate" /><span className="w-10 text-right font-mono text-[11.5px] text-stone-500">{st.completionRate}%</span></div>
                </div>
                <span className="font-mono text-[13px] tabular-nums text-stone-600">{st.peserta}</span>
              </li>
            ))}
          </ol>
        </Card>
        <Card>
          <CardHeader title="Webinar mendatang" description="Pendaftar / kuota" action={<Link href={`${BASE}/admin/webinar`} className="text-[12.5px] font-semibold text-teal-700 hover:underline">Kelola</Link>} />
          <ul className="space-y-4 px-5 pb-5 pt-4">
            {upcoming.length === 0 && <li className="text-sm text-stone-500">Belum ada webinar terjadwal.</li>}
            {upcoming.map((w) => {
              const c = webinarCounts(s, w.id);
              const live = Date.parse(w.mulaiAt) <= now;
              return (
                <li key={w.id}>
                  <Link href={`${BASE}/admin/webinar/${w.id}`} className="block text-[13.5px] font-semibold leading-snug text-stone-800 hover:text-teal-800">{w.judul}</Link>
                  <p className="mt-0.5 text-[12px] text-stone-500">{live ? <span className="font-semibold text-rose-600">● Sedang berlangsung</span> : fmtDateTime(w.mulaiAt)}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <ProgressBar value={w.kuota ? (c.terdaftar / w.kuota) * 100 : 30} tone={w.kuota && c.terdaftar >= w.kuota ? "amber" : "teal"} label="Kuota terisi" />
                    <span className="whitespace-nowrap font-mono text-[11.5px] text-stone-500">{c.terdaftar}/{w.kuota ?? "∞"}{c.waitlist ? ` +${c.waitlist} WL` : ""}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Aktivitas terbaru" description="10 entri audit log" action={superAdmin ? <Link href={`${BASE}/admin/audit`} className="text-[12.5px] font-semibold text-teal-700 hover:underline">Audit log</Link> : undefined} />
          <ul className="divide-y divide-stone-100 px-5 pb-3 pt-2">
            {s.audit.slice(0, 10).map((a) => (
              <li key={a.id} className="py-2.5">
                <p className="text-[13px] leading-snug text-stone-700"><span className="font-semibold text-stone-900">{a.adminNama}</span> · {a.ringkasan}</p>
                <p className="mt-0.5 text-[11.5px] text-stone-400">{relativeTime(a.at, now)} · <span className="font-mono">{a.aksi}</span></p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
