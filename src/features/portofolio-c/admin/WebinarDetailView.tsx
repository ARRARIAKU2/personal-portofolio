"use client";
// F-24 Webinar detail: pendaftar, waitlist, presensi dua tahap, broadcast,
// rekap evaluasi, export, terbit sertifikat massal.
import Link from "next/link";
import { useMemo, useState } from "react";
import { LuAward, LuChevronRight, LuDownload, LuExternalLink, LuMaximize2, LuMegaphone, LuPencil, LuRefreshCw, LuUserCheck } from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { Button, ButtonLink } from "@/components/portofolio-c/ui/Button";
import { Field, Input, Segmented, Textarea } from "@/components/portofolio-c/ui/form";
import { Modal } from "@/components/portofolio-c/ui/Modal";
import { Badge, Callout, Card, CardHeader, EmptyState, PageHeader, Stat } from "@/components/portofolio-c/ui/primitives";
import { toast } from "@/components/portofolio-c/ui/toast";
import { fmtDateTime, fmtTime } from "@/lib/portofolio-c/format";
import { maskEmail, maskId, presensiWindow } from "@/lib/portofolio-c/rules";
import { broadcastWebinar, issueWebinarCertificates, logExport, markAttendanceManual, regenerateAttendanceCode } from "@/stores/portofolio-c/actions-admin";
import { BASE, instansiName, webinarCounts, webinarPublicStatus } from "@/stores/portofolio-c/selectors";
import { useNow } from "@/stores/portofolio-c/store";
import type { RegistrationStatus, WebinarRegistration } from "@/types/portofolio-c";
import { ConfirmDialog, done, downloadCsv, EmptyRow, MiniSelect, SearchBox, StatusBadge, TableCard, Td, Th } from "./ui";
import { WEB_STATUS, WebinarForm } from "./WebinarListView";

const REG_STATUS: Record<RegistrationStatus, { label: string; tone: "sky" | "amber" | "neutral" | "emerald" | "rose" }> = {
  terdaftar: { label: "Terdaftar", tone: "sky" },
  waitlist: { label: "Waitlist", tone: "amber" },
  batal: { label: "Batal", tone: "neutral" },
  hadir: { label: "Hadir", tone: "emerald" },
  tidak_hadir: { label: "Tidak hadir", tone: "rose" },
};

export function WebinarDetailView({ id }: { id: string }) {
  const { s } = useApp();
  const now = useNow(15_000);
  const w = s.webinars.find((x) => x.id === id);
  const [tab, setTab] = useState<"pendaftar" | "waitlist" | "evaluasi">("pendaftar");
  const [edit, setEdit] = useState(false);
  const [screen, setScreen] = useState<"awal" | "akhir" | null>(null);
  const [regen, setRegen] = useState<"awal" | "akhir" | null>(null);
  const [broadcast, setBroadcast] = useState(false);
  const [manual, setManual] = useState<WebinarRegistration>();
  const [bulk, setBulk] = useState(false);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("semua");

  const regs = useMemo(() => s.registrations.filter((r) => r.webinarId === id), [s.registrations, id]);
  if (!w) return <EmptyState className="mt-10" title="Webinar tidak ditemukan" action={<ButtonLink href={`${BASE}/admin/webinar`} variant="secondary">Kembali</ButtonLink>} />;

  const counts = webinarCounts(s, w.id);
  const phase = webinarPublicStatus(s, w, now);
  const certCount = s.certificates.filter((c) => c.sourceType === "webinar" && c.sourceId === w.id && c.status === "sah").length;
  const evals = regs.filter((r) => r.evaluasi);
  const avg = evals.length ? evals.reduce((t, r) => t + r.evaluasi!.rating, 0) / evals.length : 0;
  const eligible = regs.filter((r) => r.status === "hadir" && (!w.wajibEvaluasi || r.evaluasi)).length;

  const main = regs
    .filter((r) => r.status !== "waitlist")
    .filter((r) => status === "semua" || r.status === status)
    .filter((r) => {
      if (!q.trim()) return true;
      const u = s.users.find((x) => x.id === r.userId);
      return !!u && `${u.nama} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase());
    });
  const waitlist = regs.filter((r) => r.status === "waitlist").sort((a, b) => (a.urutanWaitlist ?? 0) - (b.urutanWaitlist ?? 0));

  const exportCsv = () => {
    const rows = regs.map((r) => {
      const u = s.users.find((x) => x.id === r.userId);
      return [u?.nama, u?.email, u?.nip ? maskId(u.nip) : "", instansiName(s, u?.instansiId), REG_STATUS[r.status].label, r.registeredAt && fmtDateTime(r.registeredAt), r.presensiAwalAt && fmtTime(r.presensiAwalAt), r.presensiAkhirAt && fmtTime(r.presensiAkhirAt), r.hadirManual ? `Manual: ${r.hadirManual.alasan}` : "", r.evaluasi?.rating];
    });
    downloadCsv(`pendaftar-${w.kode}.csv`, [["Nama", "Email", "NIP", "Instansi", "Status", "Daftar", "Presensi awal", "Presensi akhir", "Catatan", "Rating"], ...rows]);
    logExport(`pendaftar webinar ${w.kode}`, rows.length);
  };

  const win = (t: "awal" | "akhir") => presensiWindow(w, t);
  const windowLabel = (t: "awal" | "akhir") => `${fmtTime(new Date(win(t).start).toISOString())}–${fmtTime(new Date(win(t).end).toISOString())}`;
  const isOpen = (t: "awal" | "akhir") => now >= win(t).start && now <= win(t).end;

  return (
    <div>
      <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1 text-[12.5px] text-stone-500">
        <Link href={`${BASE}/admin/webinar`} className="hover:text-teal-800">Webinar</Link>
        <LuChevronRight className="size-3.5" />
        <span className="font-mono">{w.kode}</span>
      </nav>
      <PageHeader
        title={w.judul}
        description={<>{fmtDateTime(w.mulaiAt)} – {fmtTime(w.selesaiAt)} WIB · {w.platform} · <StatusBadge status={phase} map={WEB_STATUS} /> <StatusBadge status={w.status} /></>}
        actions={
          <>
            <ButtonLink href={`${BASE}/webinar/${w.slug}`} target="_blank" variant="ghost"><LuExternalLink className="size-4" /> Halaman publik</ButtonLink>
            <Button variant="secondary" onClick={() => setEdit(true)}><LuPencil className="size-4" /> Ubah</Button>
          </>
        }
      />
      {!w.linkMeeting && w.status !== "archived" && <Callout tone="rose" className="mt-4" title="Link meeting belum diisi">Pendaftar belum bisa bergabung. Isi link melalui tombol Ubah.</Callout>}

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Terdaftar" value={<span className="font-mono">{counts.terdaftar}{w.kuota ? <span className="text-base text-stone-400">/{w.kuota}</span> : null}</span>} />
        <Stat label="Waitlist" value={<span className="font-mono">{counts.waitlist}</span>} />
        <Stat label="Hadir (2 tahap)" value={<span className="font-mono">{counts.hadir}</span>} hint={counts.terdaftar ? `${Math.round((counts.hadir / counts.terdaftar) * 100)}% dari terdaftar` : undefined} />
        <Stat label="Rating evaluasi" value={<span className="font-mono">{avg ? avg.toFixed(1) : "—"}</span>} hint={`${evals.length} responden`} />
        <Stat label="Sertifikat terbit" value={<span className="font-mono">{certCount}</span>} hint={w.certTemplateId ? `${eligible} memenuhi syarat` : "Tanpa sertifikat"} />
      </div>

      {/* Attendance codes */}
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {(["awal", "akhir"] as const).map((t) => (
          <Card key={t} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-wider text-stone-500">Kode presensi {t}</p>
                <p className="mt-1 font-mono text-3xl font-semibold tracking-[0.25em] text-teal-900">{t === "awal" ? w.kodeAwal : w.kodeAkhir}</p>
                <p className="mt-1 text-[12.5px] text-stone-500">Jendela {windowLabel(t)} WIB {isOpen(t) && <Badge tone="emerald" dot>Dibuka</Badge>}</p>
              </div>
              <div className="flex flex-col gap-1.5">
                <Button size="sm" variant="secondary" onClick={() => setScreen(t)}><LuMaximize2 className="size-3.5" /> Layar penuh</Button>
                <Button size="sm" variant="ghost" onClick={() => setRegen(t)}><LuRefreshCw className="size-3.5" /> Buat ulang</Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Segmented value={tab} onChange={setTab} options={[{ value: "pendaftar", label: "Pendaftar", count: regs.length - waitlist.length }, { value: "waitlist", label: "Waitlist", count: waitlist.length }, { value: "evaluasi", label: "Evaluasi", count: evals.length }]} />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => setBroadcast(true)}><LuMegaphone className="size-3.5" /> Broadcast</Button>
          <Button size="sm" variant="secondary" onClick={exportCsv}><LuDownload className="size-3.5" /> Export CSV</Button>
          {w.certTemplateId && <Button size="sm" onClick={() => setBulk(true)}><LuAward className="size-3.5" /> Terbitkan sertifikat</Button>}
        </div>
      </div>

      <div className="mt-4">
        {tab === "pendaftar" && (
          <TableCard
            toolbar={
              <>
                <SearchBox value={q} onChange={setQ} placeholder="Cari pendaftar…" />
                <MiniSelect label="Status" value={status} onChange={setStatus} options={[{ value: "semua", label: "Semua status" }, ...(["terdaftar", "hadir", "tidak_hadir", "batal"] as const).map((x) => ({ value: x, label: REG_STATUS[x].label }))]} />
              </>
            }
            footer={<span className="font-mono">{main.length} pendaftar</span>}
          >
            <thead><tr><Th>Peserta</Th><Th>Instansi</Th><Th>Status</Th><Th>Presensi awal</Th><Th>Presensi akhir</Th><Th>Evaluasi</Th><Th className="text-right">Aksi</Th></tr></thead>
            <tbody>
              {main.length === 0 && <EmptyRow cols={7} />}
              {main.map((r) => {
                const u = s.users.find((x) => x.id === r.userId);
                return (
                  <tr key={r.id}>
                    <Td><span className="font-semibold text-stone-900">{u?.nama}</span><span className="block text-[12px] text-stone-500">{u && maskEmail(u.email)}</span></Td>
                    <Td className="max-w-[200px] truncate">{instansiName(s, u?.instansiId)}</Td>
                    <Td><StatusBadge status={r.status} map={REG_STATUS} />{r.hadirManual && <span className="mt-0.5 block text-[11.5px] text-stone-500" title={r.hadirManual.alasan}>manual · {r.hadirManual.by}</span>}</Td>
                    <Td className="font-mono text-[12.5px]">{r.presensiAwalAt ? fmtTime(r.presensiAwalAt) : "—"}</Td>
                    <Td className="font-mono text-[12.5px]">{r.presensiAkhirAt ? fmtTime(r.presensiAkhirAt) : "—"}</Td>
                    <Td className="font-mono text-[12.5px]">{r.evaluasi ? `${r.evaluasi.rating}/5` : "—"}</Td>
                    <Td className="text-right">
                      {(r.status === "terdaftar" || r.status === "tidak_hadir") && <Button size="sm" variant="ghost" onClick={() => setManual(r)}><LuUserCheck className="size-3.5" /> Tandai hadir</Button>}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </TableCard>
        )}

        {tab === "waitlist" && (
          <TableCard footer={<span>Kursi yang dibatalkan otomatis diberikan ke urutan teratas; peserta diberi tahu lewat email.</span>}>
            <thead><tr><Th>Urutan</Th><Th>Peserta</Th><Th>Instansi</Th><Th>Mendaftar</Th></tr></thead>
            <tbody>
              {waitlist.length === 0 && <EmptyRow cols={4} text="Waitlist kosong." />}
              {waitlist.map((r) => {
                const u = s.users.find((x) => x.id === r.userId);
                return (
                  <tr key={r.id}>
                    <Td className="font-mono">#{r.urutanWaitlist}</Td>
                    <Td className="font-semibold text-stone-900">{u?.nama}</Td>
                    <Td>{instansiName(s, u?.instansiId)}</Td>
                    <Td className="font-mono text-[12.5px]">{fmtDateTime(r.registeredAt)}</Td>
                  </tr>
                );
              })}
            </tbody>
          </TableCard>
        )}

        {tab === "evaluasi" && (
          <Card>
            <CardHeader title="Rekap evaluasi" description={`${evals.length} dari ${counts.hadir} peserta hadir mengisi evaluasi.`} />
            <div className="grid gap-6 p-5 pt-0 md:grid-cols-[220px_1fr]">
              <div>
                <p className="font-mono text-4xl font-semibold text-stone-900">{avg ? avg.toFixed(2) : "—"}<span className="text-lg text-stone-400">/5</span></p>
                <ul className="mt-3 space-y-1.5">
                  {[5, 4, 3, 2, 1].map((n) => {
                    const c = evals.filter((r) => r.evaluasi!.rating === n).length;
                    const pct = evals.length ? (c / evals.length) * 100 : 0;
                    return (
                      <li key={n} className="flex items-center gap-2 text-[12.5px]">
                        <span className="w-3 font-mono">{n}</span>
                        <span className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100"><span className="block h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} /></span>
                        <span className="w-6 text-right font-mono text-stone-500">{c}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div>
                <p className="mb-2 text-[13px] font-semibold text-stone-700">Saran peserta</p>
                <ul className="space-y-2">
                  {evals.filter((r) => r.evaluasi!.saran).slice(0, 12).map((r) => (
                    <li key={r.id} className="rounded-lg bg-stone-50 px-3 py-2 text-[13px] text-stone-700">“{r.evaluasi!.saran}” <span className="font-mono text-[11.5px] text-stone-400">· {r.evaluasi!.rating}/5</span></li>
                  ))}
                  {!evals.some((r) => r.evaluasi!.saran) && <li className="text-[13px] text-stone-500">Belum ada saran tertulis.</li>}
                </ul>
              </div>
            </div>
          </Card>
        )}
      </div>

      {edit && <WebinarForm webinar={w} onClose={() => setEdit(false)} />}

      <Modal open={!!screen} onClose={() => setScreen(null)} title={`Kode presensi ${screen ?? ""}`} size="xl">
        <div className="grid place-items-center rounded-2xl bg-teal-950 px-6 py-16 text-center text-white">
          <p className="text-lg text-teal-200">{w.judul}</p>
          <p className="mt-6 font-mono text-[clamp(3rem,12vw,8rem)] font-bold leading-none tracking-[0.2em] text-amber-300">{screen === "awal" ? w.kodeAwal : w.kodeAkhir}</p>
          <p className="mt-6 text-teal-100">Masukkan kode di {BASE.replace(/^\//, "")}/dashboard/webinar · berlaku {screen && windowLabel(screen)} WIB</p>
        </div>
      </Modal>

      <ConfirmDialog open={!!regen} onClose={() => setRegen(null)} title={`Buat ulang kode ${regen ?? ""}`} confirmLabel="Buat ulang" description="Kode lama langsung tidak berlaku. Gunakan bila kode bocor ke luar ruang webinar." onConfirm={() => done(regenerateAttendanceCode(w.id, regen!), "Kode baru dibuat.")} />
      <ConfirmDialog
        open={!!manual}
        onClose={() => setManual(undefined)}
        title="Tandai hadir manual"
        confirmLabel="Tandai hadir"
        description={`${s.users.find((u) => u.id === manual?.userId)?.nama ?? ""} akan dianggap hadir. Sertifikat terbit otomatis bila syarat evaluasi terpenuhi.`}
        reason={{ label: "Alasan (mis. kendala jaringan, bukti tangkapan layar)" }}
        onConfirm={(alasan) => done(markAttendanceManual(w.id, manual!.userId, alasan), "Kehadiran dicatat.")}
      />
      <ConfirmDialog
        open={bulk}
        onClose={() => setBulk(false)}
        title="Terbitkan sertifikat massal"
        confirmLabel="Terbitkan"
        description={`${eligible} peserta hadir ${w.wajibEvaluasi ? "dan sudah mengisi evaluasi " : ""}memenuhi syarat. Sertifikat yang sudah terbit tidak diduplikasi.`}
        onConfirm={() => { const r = issueWebinarCertificates(w.id); return done(r, r.ok ? `${r.count} sertifikat baru terbit.` : ""); }}
      />
      <BroadcastModal open={broadcast} onClose={() => setBroadcast(false)} webinarId={w.id} judul={w.judul} />
    </div>
  );
}

function BroadcastModal({ open, onClose, webinarId, judul }: { open: boolean; onClose: () => void; webinarId: string; judul: string }) {
  const [subject, setSubject] = useState(`Info: ${judul}`);
  const [body, setBody] = useState("");
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Broadcast ke pendaftar"
      description="Dikirim lewat email & notifikasi ke semua pendaftar aktif (termasuk waitlist)."
      footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={() => { const r = broadcastWebinar(webinarId, subject, body); if (r.ok) { toast(`Terkirim ke ${r.count} pendaftar.`, "success"); setBody(""); onClose(); } else toast(r.error, "error"); }}>Kirim</Button></>}
    >
      <div className="space-y-4">
        <Field label="Subjek" required>{(p) => <Input {...p} value={subject} onChange={(e) => setSubject(e.target.value)} />}</Field>
        <Field label="Isi pesan" required>{(p) => <Textarea {...p} value={body} onChange={(e) => setBody(e.target.value)} className="min-h-32" placeholder="Mis. Materi presentasi sudah bisa diunduh di halaman webinar." />}</Field>
      </div>
    </Modal>
  );
}
