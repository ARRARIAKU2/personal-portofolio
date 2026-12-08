"use client";
// F-26 Laporan & export.
import { useMemo, useState } from "react";
import { LuAward, LuBookOpen, LuChartColumn, LuClock, LuDownload, LuFileText, LuGlobe, LuUsers, LuVideo } from "react-icons/lu";
import type { IconType } from "react-icons";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { Button } from "@/components/portofolio-c/ui/Button";
import { Card, PageHeader } from "@/components/portofolio-c/ui/primitives";
import { fmtDate, fmtNumber, fmtScore, wibYear } from "@/lib/portofolio-c/format";
import { maskId } from "@/lib/portofolio-c/rules";
import { cn } from "@/lib/utils";
import { logExport } from "@/stores/portofolio-c/actions-admin";
import { courseById, enrollmentProgress, findMaterial, instansiName } from "@/stores/portofolio-c/selectors";
import type { PortalState } from "@/types/portofolio-c";
import { visitStats } from "./analytics";
import { downloadCsv, fromDateInput, MiniSelect, TableCard, Td, Th, toDateInput } from "./ui";

type Cell = string | number | undefined;
type ReportKey = "peserta" | "jp" | "bkd" | "prepost" | "sertifikat" | "webinar" | "kunjungan";

interface Filters {
  from: number;
  to: number;
  courseId: string;
  instansiId: string;
  year: number;
}

const REPORTS: { key: ReportKey; title: string; desc: string; icon: IconType }[] = [
  { key: "peserta", title: "Peserta per kursus", desc: "Status, progress, nilai post-test, tanggal selesai.", icon: LuUsers },
  { key: "jp", title: "Rekap JP per pegawai", desc: "Total JP setahun dari kursus & webinar bersertifikat.", icon: LuClock },
  { key: "bkd", title: "JP format BKD", desc: "Kolom siap impor ke sistem kepegawaian.", icon: LuFileText },
  { key: "prepost", title: "Pre-test vs post-test", desc: "Rata-rata kenaikan nilai per kursus.", icon: LuChartColumn },
  { key: "sertifikat", title: "Sertifikat terbit", desc: "Nomor, penerima, status sah/dicabut.", icon: LuAward },
  { key: "webinar", title: "Kehadiran webinar", desc: "Terdaftar, hadir dua tahap, rating evaluasi.", icon: LuVideo },
  { key: "kunjungan", title: "Statistik kunjungan", desc: "Halaman publik terpopuler (analytics self-hosted).", icon: LuGlobe },
];

function build(key: ReportKey, s: PortalState, f: Filters): { head: string[]; rows: Cell[][] } {
  const inPeriod = (iso?: string) => !!iso && Date.parse(iso) >= f.from && Date.parse(iso) <= f.to;
  const user = (id: string) => s.users.find((u) => u.id === id);
  const instOk = (id: string) => f.instansiId === "semua" || user(id)?.instansiId === f.instansiId;

  if (key === "peserta") {
    const rows = s.enrollments
      .filter((e) => e.status !== "rejected" && instOk(e.userId) && inPeriod(e.enrolledAt))
      .flatMap((e) => {
        const b = s.batches.find((x) => x.id === e.batchId)!;
        if (f.courseId !== "semua" && b.courseId !== f.courseId) return [];
        const u = user(e.userId);
        const postIds = b.modules.flatMap((m) => m.materials).filter((m) => m.quiz?.jenis === "post").map((m) => m.id);
        const post = Math.max(-1, ...s.attempts.filter((a) => a.userId === e.userId && postIds.includes(a.materialId) && a.nilai != null).map((a) => a.nilai!));
        return [[u?.nama, u?.nip ? maskId(u.nip) : "", instansiName(s, u?.instansiId), courseById(s, b.courseId)?.judul, b.label, e.status, `${enrollmentProgress(s, e)}%`, post >= 0 ? fmtScore(post) : "", e.completedAt ? fmtDate(e.completedAt) : ""]];
      });
    return { head: ["Nama", "NIP", "Instansi", "Kursus", "Angkatan", "Status", "Progress", "Nilai post", "Selesai"], rows };
  }
  if (key === "jp" || key === "bkd") {
    const certs = s.certificates.filter((c) => c.status === "sah" && wibYear(c.issuedAt) === f.year && instOk(c.userId));
    if (key === "bkd")
      return {
        head: ["NIP", "Nama", "Jenis Pengembangan Kompetensi", "Nama Kegiatan", "Penyelenggara", "Tanggal", "JP", "Nomor Sertifikat"],
        rows: certs.filter((c) => user(c.userId)?.nip).map((c) => [user(c.userId)?.nip, c.snapshot.nama, c.sourceType === "course" ? "Pelatihan (e-learning)" : "Seminar/Webinar", c.snapshot.judul, s.settings.identitas.nama, fmtDate(c.issuedAt), c.snapshot.jp, c.nomor]),
      };
    const by = new Map<string, { jp: number; k: number; w: number }>();
    for (const c of certs) {
      const x = by.get(c.userId) ?? { jp: 0, k: 0, w: 0 };
      x.jp += c.snapshot.jp;
      if (c.sourceType === "course") x.k++;
      else x.w++;
      by.set(c.userId, x);
    }
    const target = s.settings.pembelajaran.targetJp;
    const rows = [...by.entries()].sort((a, b) => b[1].jp - a[1].jp).map(([uid, x]) => {
      const u = user(uid);
      return [u?.nama, u?.nip ? maskId(u.nip) : "Non-ASN", instansiName(s, u?.instansiId), x.k, x.w, x.jp, x.jp >= target ? "Tercapai" : `Kurang ${target - x.jp}`];
    });
    return { head: ["Nama", "NIP", "Instansi", "Kursus", "Webinar", "Total JP", `Target ${target} JP`], rows };
  }
  if (key === "prepost") {
    const rows = s.courses
      .filter((c) => f.courseId === "semua" || c.id === f.courseId)
      .map((c) => {
        const per = new Map<string, { pre?: number; post?: number }>();
        for (const a of s.attempts) {
          if (a.nilai == null || !inPeriod(a.submittedAt) || !instOk(a.userId)) continue;
          const fm = findMaterial(s, a.materialId);
          if (!fm || fm.batch.courseId !== c.id || !fm.material.quiz || fm.material.quiz.jenis === "modul") continue;
          const x = per.get(a.userId) ?? {};
          if (fm.material.quiz.jenis === "pre") x.pre = Math.max(x.pre ?? 0, a.nilai);
          else x.post = Math.max(x.post ?? 0, a.nilai);
          per.set(a.userId, x);
        }
        const both = [...per.values()].filter((x) => x.pre != null && x.post != null);
        const avg = (k: "pre" | "post") => (both.length ? both.reduce((t, x) => t + x[k]!, 0) / both.length : undefined);
        const pre = avg("pre");
        const post = avg("post");
        return [c.judul, both.length, pre != null ? pre.toFixed(1) : "", post != null ? post.toFixed(1) : "", pre != null && post != null ? `${post - pre >= 0 ? "+" : ""}${(post - pre).toFixed(1)}` : ""];
      });
    return { head: ["Kursus", "Peserta (pre & post)", "Rata-rata pre", "Rata-rata post", "Kenaikan"], rows };
  }
  if (key === "sertifikat") {
    const rows = s.certificates
      .filter((c) => inPeriod(c.issuedAt) && instOk(c.userId))
      .filter((c) => f.courseId === "semua" || (c.sourceType === "course" && c.sourceId === f.courseId))
      .sort((a, b) => Date.parse(b.issuedAt) - Date.parse(a.issuedAt))
      .map((c) => [c.nomor, c.snapshot.nama, c.snapshot.judul, c.sourceType === "course" ? "Kursus" : "Webinar", c.snapshot.jp, fmtDate(c.issuedAt), `v${c.versi}`, c.status === "sah" ? "Sah" : `Dicabut: ${c.alasanCabut ?? ""}`]);
    return { head: ["Nomor", "Nama", "Judul", "Jenis", "JP", "Terbit", "Versi", "Status"], rows };
  }
  if (key === "webinar") {
    const rows = s.webinars
      .filter((w) => inPeriod(w.mulaiAt))
      .sort((a, b) => Date.parse(b.mulaiAt) - Date.parse(a.mulaiAt))
      .map((w) => {
        const regs = s.registrations.filter((r) => r.webinarId === w.id && instOk(r.userId));
        const reg = regs.filter((r) => r.status === "terdaftar" || r.status === "hadir" || r.status === "tidak_hadir").length;
        const hadir = regs.filter((r) => r.status === "hadir").length;
        const ev = regs.filter((r) => r.evaluasi);
        return [w.judul, fmtDate(w.mulaiAt), reg, regs.filter((r) => r.status === "waitlist").length, hadir, reg ? `${Math.round((hadir / reg) * 100)}%` : "", ev.length ? (ev.reduce((t, r) => t + r.evaluasi!.rating, 0) / ev.length).toFixed(2) : ""];
      });
    return { head: ["Webinar", "Tanggal", "Terdaftar", "Waitlist", "Hadir", "% Hadir", "Rating"], rows };
  }
  const days = Math.max(1, Math.round((f.to - f.from) / 864e5));
  const v = visitStats(Math.min(days, 366), s.seededAt);
  return { head: ["Halaman", "Path", "Kunjungan", "Porsi"], rows: [...v.pages.map((p) => [p.label, p.path, p.kunjungan, `${Math.round(p.share * 100)}%`]), ["Total", "", v.total, "100%"], ["Pengunjung unik", "", v.unik, ""]] };
}

export function LaporanView() {
  const { s } = useApp();
  const year = wibYear();
  const [key, setKey] = useState<ReportKey>("peserta");
  const [from, setFrom] = useState(toDateInput(new Date(Date.parse(`${year}-01-01T00:00:00+07:00`)).toISOString()));
  const [to, setTo] = useState(toDateInput(new Date().toISOString()));
  const [courseId, setCourseId] = useState("semua");
  const [instansiId, setInstansiId] = useState("semua");
  const [y, setY] = useState(year);

  const f: Filters = { from: Date.parse(fromDateInput(from, false) ?? "1970-01-01"), to: Date.parse(fromDateInput(to) ?? new Date().toISOString()), courseId, instansiId, year: y };
  const report = useMemo(() => build(key, s, f), [key, s, f.from, f.to, courseId, instansiId, y]); // eslint-disable-line react-hooks/exhaustive-deps
  const meta = REPORTS.find((r) => r.key === key)!;
  const usesYear = key === "jp" || key === "bkd";

  const exportCsv = () => {
    downloadCsv(`laporan-${key}-${to}.csv`, [report.head, ...report.rows]);
    logExport(meta.title, report.rows.length);
  };

  return (
    <div>
      <PageHeader kicker="F-26" title="Laporan" description="Pilih jenis laporan, atur filter, pratinjau, lalu export ke Excel (CSV). Setiap export tercatat di audit log." />

      <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {REPORTS.map((r) => (
          <li key={r.key}>
            <button
              type="button"
              onClick={() => setKey(r.key)}
              aria-pressed={key === r.key}
              className={cn("flex h-full w-full items-start gap-3 rounded-xl border bg-white p-3 text-left transition-colors", key === r.key ? "border-teal-700 ring-2 ring-teal-700/15" : "border-stone-200 hover:border-stone-300")}
            >
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", key === r.key ? "bg-teal-800 text-white" : "bg-stone-100 text-stone-600")}><r.icon className="size-4" /></span>
              <span><span className="block text-[13.5px] font-semibold text-stone-900">{r.title}</span><span className="block text-[12px] leading-snug text-stone-500">{r.desc}</span></span>
            </button>
          </li>
        ))}
      </ul>

      <Card className="mt-5 flex flex-wrap items-end gap-3 p-4">
        {usesYear ? (
          <MiniSelect label="Tahun" value={String(y)} onChange={(v) => setY(Number(v))} options={[year, year - 1, year - 2].map((x) => ({ value: String(x), label: `Tahun ${x}` }))} />
        ) : (
          <>
            <label className="text-[12px] font-semibold text-stone-600">Dari<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1 block h-9 rounded-lg border border-stone-300 bg-white px-2 text-[13px] font-normal" /></label>
            <label className="text-[12px] font-semibold text-stone-600">Sampai<input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1 block h-9 rounded-lg border border-stone-300 bg-white px-2 text-[13px] font-normal" /></label>
          </>
        )}
        {(key === "peserta" || key === "prepost" || key === "sertifikat") && (
          <MiniSelect label="Kursus" value={courseId} onChange={setCourseId} options={[{ value: "semua", label: "Semua kursus" }, ...s.courses.map((c) => ({ value: c.id, label: c.judul }))]} />
        )}
        {key !== "kunjungan" && <MiniSelect label="Instansi" value={instansiId} onChange={setInstansiId} options={[{ value: "semua", label: "Semua instansi" }, ...s.instansi.map((i) => ({ value: i.id, label: i.nama }))]} />}
        <Button className="ml-auto" onClick={exportCsv} disabled={!report.rows.length}><LuDownload className="size-4" /> Export CSV ({fmtNumber(report.rows.length)})</Button>
      </Card>

      <TableCard className="mt-4" footer={<span>Pratinjau 25 baris pertama dari <span className="font-mono">{fmtNumber(report.rows.length)}</span>. NIP di pratinjau disamarkan{key === "bkd" ? "; file BKD memuat NIP lengkap" : ""}.</span>}>
        <thead><tr>{report.head.map((h) => <Th key={h}>{h}</Th>)}</tr></thead>
        <tbody>
          {report.rows.length === 0 && <tr><td colSpan={report.head.length} className="px-4 py-10 text-center text-sm text-stone-500">Tidak ada data untuk filter ini.</td></tr>}
          {report.rows.slice(0, 25).map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <Td key={j} className={cn("whitespace-nowrap", typeof c === "number" && "text-right font-mono")}>{key === "bkd" && j === 0 && typeof c === "string" ? maskId(c) : c}</Td>
              ))}
            </tr>
          ))}
        </tbody>
      </TableCard>
      <p className="mt-3 flex items-center gap-1.5 text-[12px] text-stone-400"><LuBookOpen className="size-3.5" /> Rentang default: awal tahun berjalan sampai hari ini (WIB).</p>
    </div>
  );
}
