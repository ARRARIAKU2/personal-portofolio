"use client";
// F-18 Dashboard progress pembelajaran user.
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { LuDownload, LuSend } from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { Button } from "@/components/portofolio-c/ui/Button";
import { Segmented } from "@/components/portofolio-c/ui/form";
import { Avatar, Badge, Card, CardHeader, PageHeader, ProgressBar, Stat } from "@/components/portofolio-c/ui/primitives";
import { toast } from "@/components/portofolio-c/ui/toast";
import { fmtScore, fmtShortDate, relativeTime, wibYear } from "@/lib/portofolio-c/format";
import { activeMaterials, maskId } from "@/lib/portofolio-c/rules";
import { logExport, reminderAllowed, sendReminders } from "@/stores/portofolio-c/actions-admin";
import { batchesOf, openBatch } from "@/stores/portofolio-c/selectors";
import { useNow } from "@/stores/portofolio-c/store";
import { jpRecap, learnerRows, progressIndex, type LearnerRow } from "./analytics";
import { UserDetailDrawer } from "./UserDetailDrawer";
import { downloadCsv, EmptyRow, FLAG_META, MiniSelect, SearchBox, StatusBadge, TableCard, Td, Th } from "./ui";

const BUCKETS = [
  { label: "0–25%", min: 0, max: 25 },
  { label: "26–50%", min: 26, max: 50 },
  { label: "51–75%", min: 51, max: 75 },
  { label: "76–99%", min: 76, max: 99 },
  { label: "100%", min: 100, max: 100 },
];

export function ProgressView() {
  const { s } = useApp();
  const params = useSearchParams();
  const now = useNow(60_000);
  const [tab, setTab] = useState<"kursus" | "instansi">("kursus");
  const [courseId, setCourseId] = useState(s.courses[0]?.id ?? "");
  const batches = batchesOf(s, courseId);
  const [batchId, setBatchId] = useState(openBatch(s, courseId)?.id ?? batches[0]?.id ?? "");
  const batch = s.batches.find((b) => b.id === batchId) ?? batches[0];
  const [status, setStatus] = useState(params.get("status") ?? "semua");
  const [instansi, setInstansi] = useState("semua");
  const [range, setRange] = useState("semua");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [detail, setDetail] = useState<string>();

  // When arriving from "Perlu tindakan → quiz terkunci", jump to a course that has one.
  useMemo(() => {
    if (params.get("status") !== "quiz_terkunci") return;
    for (const b of s.batches) {
      if (learnerRows(s, b, now).some((r) => r.flag === "quiz_terkunci")) {
        setCourseId(b.courseId);
        setBatchId(b.id);
        return;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rows = useMemo(() => (batch ? learnerRows(s, batch, now) : []), [s, batch, now]);

  const summary = useMemo(() => {
    if (!batch) return null;
    const counted = rows.filter((r) => r.enrollment.status !== "pending");
    const done = rows.filter((r) => r.enrollment.status === "completed");
    const mats = activeMaterials(batch);
    const pIdx = progressIndex(s);
    const funnel = mats.map((m) => ({
      judul: m.judul,
      tipe: m.tipe,
      selesai: counted.filter((r) => pIdx.get(r.user.id)?.[m.id]?.status === "selesai").length,
    }));
    const quizMats = mats.filter((m) => m.quiz && m.quiz.jenis !== "pre");
    const pre = mats.find((m) => m.quiz?.jenis === "pre");
    const post = mats.find((m) => m.quiz?.jenis === "post");
    const attemptsOf = (mid: string) => s.attempts.filter((a) => a.materialId === mid && a.status !== "berjalan" && counted.some((r) => r.user.id === a.userId));
    let firstTotal = 0;
    let firstPass = 0;
    const allScores: number[] = [];
    for (const m of quizMats) {
      const at = attemptsOf(m.id);
      for (const a of at) {
        allScores.push(a.nilai ?? 0);
        if (a.percobaanKe === 1) {
          firstTotal++;
          if ((a.nilai ?? 0) >= batch.kkm) firstPass++;
        }
      }
    }
    const avg = (xs: number[]) => (xs.length ? xs.reduce((t, x) => t + x, 0) / xs.length : undefined);
    const bestPer = (mid?: string) => {
      if (!mid) return [];
      const best = new Map<string, number>();
      for (const a of attemptsOf(mid)) best.set(a.userId, Math.max(best.get(a.userId) ?? 0, a.nilai ?? 0));
      return [...best.values()];
    };
    const preAvg = avg(bestPer(pre?.id));
    const postAvg = avg(bestPer(post?.id));
    // Questions answered correctly < 40%.
    const qStats = new Map<string, { benar: number; total: number }>();
    for (const m of quizMats) for (const a of attemptsOf(m.id)) for (const [qid, ans] of Object.entries(a.jawaban)) {
      const qq = s.questions.find((x) => x.id === qid);
      if (!qq) continue;
      const st = qStats.get(qid) ?? { benar: 0, total: 0 };
      st.total++;
      if (ans === qq.kunci) st.benar++;
      qStats.set(qid, st);
    }
    const hard = [...qStats.entries()].filter(([, v]) => v.total >= 3 && v.benar / v.total < 0.4).map(([id, v]) => ({ q: s.questions.find((x) => x.id === id)!, pct: Math.round((v.benar / v.total) * 100) }));
    const durations = done.filter((r) => r.enrollment.completedAt).map((r) => (Date.parse(r.enrollment.completedAt!) - Date.parse(r.enrollment.enrolledAt)) / 864e5);
    return {
      enroll: rows.length,
      pending: rows.filter((r) => r.enrollment.status === "pending").length,
      berjalan: rows.filter((r) => r.enrollment.status === "ongoing").length,
      selesai: done.length,
      expired: rows.filter((r) => r.enrollment.status === "expired").length,
      rate: counted.length ? Math.round((done.length / counted.length) * 100) : 0,
      avgQuiz: avg(allScores),
      avgDays: avg(durations),
      funnel,
      firstPassRate: firstTotal ? Math.round((firstPass / firstTotal) * 100) : undefined,
      remedial: rows.filter((r) => r.inRemedial || r.quizLocked).length,
      preAvg,
      postAvg,
      hard,
      dist: BUCKETS.map((b) => ({ rentang: b.label, peserta: counted.filter((r) => r.progress >= b.min && r.progress <= b.max).length })),
    };
  }, [s, batch, rows]);

  const instansiOptions = useMemo(() => [...new Set(rows.map((r) => r.instansi))].sort(), [rows]);
  const filtered = rows.filter((r) => {
    if (status !== "semua" && r.flag !== status) return false;
    if (instansi !== "semua" && r.instansi !== instansi) return false;
    if (range !== "semua") {
      const b = BUCKETS[Number(range)]!;
      if (r.progress < b.min || r.progress > b.max) return false;
    }
    if (q && !`${r.user.nama} ${r.user.nip ?? ""} ${r.user.email}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  const toggle = (id: string) => setSelected((prev) => {
    const n = new Set(prev);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  });
  const allChecked = filtered.length > 0 && filtered.every((r) => selected.has(r.user.id));

  const remind = () => {
    if (!batch) return;
    const ids = [...selected];
    const res = sendReminders(ids, batch.courseId);
    if (!res.ok) return toast(res.error, "error");
    toast(`${res.sent} pengingat terkirim${res.skipped ? `, ${res.skipped} dilewati (maks 1× per 3 hari)` : ""}.`);
    setSelected(new Set());
  };

  const exportCsv = (list: LearnerRow[]) => {
    const course = s.courses.find((c) => c.id === batch?.courseId);
    const quizCols = list[0]?.bestScores.map((b) => b.judul) ?? [];
    downloadCsv(`progress-${course?.kode ?? "kursus"}-${batch?.versi ?? ""}.csv`, [
      ["Nama", "NIP", "Instansi", "Progress (%)", ...quizCols, "Terakhir aktif", "Status"],
      ...list.map((r) => [r.user.nama, r.user.nip ?? "", r.instansi, r.progress, ...r.bestScores.map((b) => b.best ?? ""), r.enrollment.lastActiveAt ? fmtShortDate(r.enrollment.lastActiveAt) : "", FLAG_META[r.flag]?.label]),
    ]);
    logExport(`progress-${course?.kode}`, list.length);
  };

  const agencies = useMemo(() => {
    const year = wibYear(now);
    const jp = jpRecap(s, year);
    const map = new Map<string, { peserta: Set<string>; selesai: number; jp: number }>();
    for (const e of s.enrollments) {
      if (e.status === "rejected" || e.status === "pending") continue;
      const u = s.users.find((x) => x.id === e.userId);
      if (!u) continue;
      const name = s.instansi.find((i) => i.id === u.instansiId)?.nama ?? "Tanpa instansi";
      const row = map.get(name) ?? { peserta: new Set<string>(), selesai: 0, jp: 0 };
      if (!row.peserta.has(u.id)) row.jp += jp.get(u.id) ?? 0;
      row.peserta.add(u.id);
      if (e.status === "completed") row.selesai++;
      map.set(name, row);
    }
    return [...map.entries()].map(([nama, v]) => ({ nama, peserta: v.peserta.size, selesai: v.selesai, jp: v.jp, rata: v.peserta.size ? v.jp / v.peserta.size : 0 })).sort((a, b) => b.jp - a.jp);
  }, [s, now]);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="F-18 · Progress"
        title="Progress pembelajaran"
        description="Pantau kemajuan peserta, temukan materi tempat peserta berhenti, dan tindak lanjuti yang tertinggal."
        actions={<Segmented size="sm" value={tab} onChange={setTab} options={[{ value: "kursus", label: "Per kursus" }, { value: "instansi", label: "Per instansi" }]} />}
      />

      {tab === "instansi" ? (
        <TableCard
          toolbar={
            <>
              <p className="text-[13px] text-stone-600">Rekap tahun {wibYear(now)} — untuk laporan ke BKD.</p>
              <Button size="sm" variant="secondary" className="ml-auto" onClick={() => { downloadCsv(`rekap-instansi-${wibYear(now)}.csv`, [["Instansi", "Peserta", "Kursus selesai", "Total JP"], ...agencies.map((a) => [a.nama, a.peserta, a.selesai, a.jp])]); logExport("rekap-instansi", agencies.length); }}>
                <LuDownload className="size-3.5" /> Export
              </Button>
            </>
          }
        >
          <thead><tr><Th>Instansi / unit kerja</Th><Th className="text-right">Peserta</Th><Th className="text-right">Kursus selesai</Th><Th className="text-right">Total JP</Th><Th className="text-right">Rata-rata JP</Th></tr></thead>
          <tbody>
            {agencies.length === 0 && <EmptyRow cols={5} />}
            {agencies.map((a) => (
              <tr key={a.nama} className="hover:bg-stone-50">
                <Td className="font-medium text-stone-900">{a.nama}</Td>
                <Td className="text-right font-mono tabular-nums">{a.peserta}</Td>
                <Td className="text-right font-mono tabular-nums">{a.selesai}</Td>
                <Td className="text-right font-mono tabular-nums">{a.jp}</Td>
                <Td className="text-right font-mono tabular-nums">{a.rata.toFixed(1)}</Td>
              </tr>
            ))}
          </tbody>
        </TableCard>
      ) : (
        <>
          <Card className="flex flex-wrap items-center gap-2 p-3">
            <MiniSelect
              label="Kursus"
              value={courseId}
              onChange={(v) => {
                setCourseId(v);
                setBatchId(openBatch(s, v)?.id ?? batchesOf(s, v)[0]?.id ?? "");
                setSelected(new Set());
              }}
              options={s.courses.map((c) => ({ value: c.id, label: c.judul }))}
              className="[&_select]:max-w-[340px]"
            />
            <MiniSelect label="Angkatan" value={batch?.id ?? ""} onChange={(v) => { setBatchId(v); setSelected(new Set()); }} options={batches.map((b) => ({ value: b.id, label: `${b.label} (${b.status})` }))} />
          </Card>

          {summary && batch && (
            <>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
                <Stat label="Enroll" value={summary.enroll} />
                <Stat label="Menunggu" value={summary.pending} />
                <Stat label="Berjalan" value={summary.berjalan} />
                <Stat label="Selesai" value={summary.selesai} />
                <Stat label="Kedaluwarsa" value={summary.expired} />
                <Stat label="Completion" value={`${summary.rate}%`} />
                <Stat label="Rata-rata nilai" value={fmtScore(summary.avgQuiz ? Math.round(summary.avgQuiz * 10) / 10 : undefined)} />
                <Stat label="Waktu selesai" value={summary.avgDays ? `${summary.avgDays.toFixed(1)} h` : "—"} hint="rata-rata hari" />
              </div>

              <div className="grid gap-4 xl:grid-cols-5">
                <Card className="xl:col-span-3">
                  <CardHeader title="Funnel materi" description="Jumlah peserta yang menyelesaikan tiap materi secara berurutan" />
                  <ol className="space-y-2 px-5 pb-5 pt-4">
                    {summary.funnel.map((f, i) => {
                      const base = summary.funnel[0]?.selesai || 1;
                      const prev = i > 0 ? summary.funnel[i - 1]!.selesai : f.selesai;
                      const drop = prev - f.selesai;
                      return (
                        <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 text-[13px]">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="w-5 font-mono text-[11px] text-stone-400">{i + 1}</span>
                              <span className="truncate text-stone-700">{f.judul}</span>
                              <Badge tone="stone" className="hidden sm:inline-flex">{f.tipe === "reading" ? "Bacaan" : f.tipe === "video" ? "Video" : "Quiz"}</Badge>
                            </div>
                            <div className="ml-7 mt-1 h-2 rounded-full bg-stone-100">
                              <div className="h-2 rounded-full bg-teal-600" style={{ width: `${(f.selesai / base) * 100}%` }} />
                            </div>
                          </div>
                          <span className="text-right font-mono tabular-nums text-stone-700">
                            {f.selesai}
                            {drop > 0 && i > 0 && <span className="ml-1.5 text-[11px] text-rose-600">−{drop}</span>}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </Card>
                <div className="grid gap-4 xl:col-span-2">
                  <Card>
                    <CardHeader title="Distribusi progress" />
                    <div className="h-44 px-2 pb-3">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={summary.dist} margin={{ top: 10, right: 10, left: -24, bottom: 0 }}>
                          <CartesianGrid stroke="#e7e5df" vertical={false} />
                          <XAxis dataKey="rentang" tick={{ fontSize: 11, fill: "#78716c" }} tickLine={false} axisLine={false} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#78716c" }} tickLine={false} axisLine={false} />
                          <Tooltip cursor={{ fill: "#f5f5f4" }} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                          <Bar dataKey="peserta" name="Peserta" fill="#0f766e" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                  <Card>
                    <CardHeader title="Analisis quiz" />
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-5 pb-4 pt-3 text-[13px]">
                      <div><dt className="text-stone-500">Lulus percobaan pertama</dt><dd className="font-mono text-lg font-semibold">{summary.firstPassRate != null ? `${summary.firstPassRate}%` : "—"}</dd></div>
                      <div><dt className="text-stone-500">Masuk remedial</dt><dd className="font-mono text-lg font-semibold">{summary.remedial}</dd></div>
                      <div><dt className="text-stone-500">Pre-test → post-test</dt><dd className="font-mono text-lg font-semibold">{fmtScore(summary.preAvg && Math.round(summary.preAvg))} → {fmtScore(summary.postAvg && Math.round(summary.postAvg))}</dd></div>
                      <div><dt className="text-stone-500">Kenaikan</dt><dd className="font-mono text-lg font-semibold text-emerald-700">{summary.preAvg != null && summary.postAvg != null ? `+${Math.round(summary.postAvg - summary.preAvg)}` : "—"}</dd></div>
                    </dl>
                    <div className="border-t border-stone-100 px-5 py-3 text-[12.5px]">
                      <p className="font-semibold text-stone-700">Soal dengan jawaban benar &lt; 40%</p>
                      {summary.hard.length === 0 ? <p className="mt-1 text-stone-500">Belum ada (atau data jawaban belum cukup).</p> : (
                        <ul className="mt-1 space-y-1">{summary.hard.map((h) => <li key={h.q.id} className="flex justify-between gap-2"><span className="truncate">{h.q.pertanyaan}</span><span className="font-mono text-rose-600">{h.pct}%</span></li>)}</ul>
                      )}
                    </div>
                  </Card>
                </div>
              </div>

              <TableCard
                toolbar={
                  <>
                    <SearchBox value={q} onChange={setQ} placeholder="Cari nama / NIP / email" />
                    <MiniSelect label="Status" value={status} onChange={setStatus} options={[{ value: "semua", label: "Semua status" }, ...Object.entries(FLAG_META).map(([v, m]) => ({ value: v, label: m.label }))]} />
                    <MiniSelect label="Instansi" value={instansi} onChange={setInstansi} options={[{ value: "semua", label: "Semua instansi" }, ...instansiOptions.map((i) => ({ value: i, label: i }))]} />
                    <MiniSelect label="Rentang progress" value={range} onChange={setRange} options={[{ value: "semua", label: "Semua progress" }, ...BUCKETS.map((b, i) => ({ value: String(i), label: b.label }))]} />
                  </>
                }
                footer={
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>{filtered.length} peserta · {selected.size} dipilih</span>
                    <span className="flex gap-2">
                      <Button size="sm" variant="secondary" disabled={!selected.size} onClick={remind}><LuSend className="size-3.5" /> Kirim pengingat</Button>
                      <Button size="sm" variant="secondary" onClick={() => exportCsv(selected.size ? filtered.filter((r) => selected.has(r.user.id)) : filtered)}><LuDownload className="size-3.5" /> Export Excel</Button>
                    </span>
                  </div>
                }
              >
                <thead>
                  <tr>
                    <Th className="w-10"><input type="checkbox" aria-label="Pilih semua" checked={allChecked} onChange={() => setSelected(allChecked ? new Set() : new Set(filtered.map((r) => r.user.id)))} className="size-4 accent-teal-700" /></Th>
                    <Th>Peserta</Th><Th>Instansi</Th><Th>Progress</Th><Th>Nilai quiz</Th><Th>Terakhir aktif</Th><Th>Status</Th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 && <EmptyRow cols={7} />}
                  {filtered.map((r) => (
                    <tr key={r.enrollment.id} className="hover:bg-stone-50">
                      <Td><input type="checkbox" aria-label={`Pilih ${r.user.nama}`} checked={selected.has(r.user.id)} onChange={() => toggle(r.user.id)} className="size-4 accent-teal-700" /></Td>
                      <Td>
                        <button type="button" onClick={() => setDetail(r.user.id)} className="flex items-center gap-2.5 text-left">
                          <Avatar name={r.user.nama} size={28} />
                          <span>
                            <span className="block font-semibold text-stone-900 hover:text-teal-800">{r.user.nama}</span>
                            <span className="block font-mono text-[11.5px] text-stone-500">{r.user.nip ? maskId(r.user.nip) : "Non-ASN"}</span>
                          </span>
                        </button>
                      </Td>
                      <Td className="max-w-[180px] truncate text-[12.5px]">{r.instansi}</Td>
                      <Td><div className="flex w-36 items-center gap-2"><ProgressBar value={r.progress} label={`Progress ${r.user.nama}`} /><span className="w-9 text-right font-mono text-[12px] tabular-nums">{r.progress}%</span></div></Td>
                      <Td className="font-mono text-[12px]">{r.bestScores.filter((b) => b.best != null).map((b) => fmtScore(b.best)).join(" · ") || "—"}</Td>
                      <Td className="whitespace-nowrap text-[12.5px]">
                        {relativeTime(r.enrollment.lastActiveAt, now)}
                        {!reminderAllowed(r.user.id, batch.courseId, now) && <span className="ml-1 text-[11px] text-teal-700">· diingatkan</span>}
                      </Td>
                      <Td><StatusBadge status={r.flag} map={FLAG_META} /></Td>
                    </tr>
                  ))}
                </tbody>
              </TableCard>
            </>
          )}
        </>
      )}
      <UserDetailDrawer userId={detail} onClose={() => setDetail(undefined)} />
    </div>
  );
}
