"use client";
// F-21 Pengajuan (approval) and Peserta (per-learner deadline) tables.
import { useMemo, useState } from "react";
import { LuCalendarClock, LuCheck, LuX } from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { Button } from "@/components/portofolio-c/ui/Button";
import { Field, Input } from "@/components/portofolio-c/ui/form";
import { Modal } from "@/components/portofolio-c/ui/Modal";
import { Avatar, ProgressBar } from "@/components/portofolio-c/ui/primitives";
import { fmtShortDate, relativeTime } from "@/lib/portofolio-c/format";
import { maskEmail, maskId } from "@/lib/portofolio-c/rules";
import { approveEnrollments, extendEnrollment, rejectEnrollments } from "@/stores/portofolio-c/actions-admin";
import { courseById, instansiName } from "@/stores/portofolio-c/selectors";
import type { CourseBatch, Enrollment } from "@/types/portofolio-c";
import { learnerRows } from "./analytics";
import { ConfirmDialog, done, EmptyRow, FLAG_META, fromDateInput, SearchBox, StatusBadge, TableCard, Td, Th, toDateInput } from "./ui";

export function PendingTable({ batchId }: { batchId?: string }) {
  const { s } = useApp();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [reject, setReject] = useState(false);
  const rows = useMemo(
    () => s.enrollments.filter((e) => e.status === "pending" && (!batchId || e.batchId === batchId)).sort((a, b) => Date.parse(a.enrolledAt) - Date.parse(b.enrolledAt)),
    [s.enrollments, batchId],
  );
  const ids = [...sel].filter((id) => rows.some((r) => r.id === id));
  const toggle = (id: string) => setSel((x) => { const n = new Set(x); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allOn = rows.length > 0 && ids.length === rows.length;

  return (
    <>
      <TableCard
        toolbar={
          <>
            <p className="flex-1 text-[13px] text-stone-500"><span className="font-mono font-semibold text-stone-800">{rows.length}</span> pengajuan menunggu{ids.length ? ` · ${ids.length} dipilih` : ""}</p>
            <Button size="sm" variant="secondary" disabled={!ids.length} onClick={() => setReject(true)}><LuX className="size-4" /> Tolak</Button>
            <Button size="sm" disabled={!ids.length} onClick={() => { const r = approveEnrollments(ids); if (done(r, r.ok ? `${r.count} pengajuan disetujui.` : "")) setSel(new Set()); }}><LuCheck className="size-4" /> Setujui</Button>
          </>
        }
      >
        <thead>
          <tr>
            <Th className="w-10"><input type="checkbox" aria-label="Pilih semua" checked={allOn} onChange={() => setSel(allOn ? new Set() : new Set(rows.map((r) => r.id)))} className="size-4 accent-teal-700" /></Th>
            <Th>Peserta</Th>
            <Th>NIP</Th>
            <Th>Instansi</Th>
            {!batchId && <Th>Kursus</Th>}
            <Th>Diajukan</Th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && <EmptyRow cols={batchId ? 5 : 6} text="Tidak ada pengajuan yang menunggu." />}
          {rows.map((e) => {
            const u = s.users.find((x) => x.id === e.userId);
            const b = s.batches.find((x) => x.id === e.batchId);
            return (
              <tr key={e.id} className={sel.has(e.id) ? "bg-teal-50/50" : ""}>
                <Td><input type="checkbox" aria-label={`Pilih ${u?.nama}`} checked={sel.has(e.id)} onChange={() => toggle(e.id)} className="size-4 accent-teal-700" /></Td>
                <Td><span className="flex items-center gap-2"><Avatar name={u?.nama ?? "?"} size={28} /><span><span className="block font-semibold text-stone-900">{u?.nama}</span><span className="text-[12px] text-stone-500">{u && maskEmail(u.email)}</span></span></span></Td>
                <Td className="font-mono text-[12.5px]">{u?.nip ? maskId(u.nip) : "—"}</Td>
                <Td className="max-w-[200px] truncate">{instansiName(s, u?.instansiId)}</Td>
                {!batchId && <Td><span className="block max-w-[240px] truncate">{b && courseById(s, b.courseId)?.judul}</span><span className="text-[12px] text-stone-500">{b?.label}</span></Td>}
                <Td className="whitespace-nowrap text-[12.5px] text-stone-500">{relativeTime(e.enrolledAt)}</Td>
              </tr>
            );
          })}
        </tbody>
      </TableCard>
      <ConfirmDialog
        open={reject}
        onClose={() => setReject(false)}
        title={`Tolak ${ids.length} pengajuan`}
        danger
        confirmLabel="Tolak"
        reason={{ label: "Alasan penolakan (dikirim ke peserta)", placeholder: "Mis. kuota angkatan ini diprioritaskan untuk ASN Dinas Pendidikan." }}
        onConfirm={(alasan) => { const r = rejectEnrollments(ids, alasan); if (r.ok) setSel(new Set()); return done(r, r.ok ? `${r.count} pengajuan ditolak.` : ""); }}
      />
    </>
  );
}

export function ParticipantsTable({ batch }: { batch: CourseBatch }) {
  const { s } = useApp();
  const [q, setQ] = useState("");
  const [extend, setExtend] = useState<Enrollment>();
  const rows = useMemo(() => learnerRows(s, batch).filter((r) => r.enrollment.status !== "pending"), [s, batch]);
  const filtered = rows.filter((r) => !q.trim() || r.user.nama.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <TableCard toolbar={<SearchBox value={q} onChange={setQ} placeholder="Cari peserta…" />} footer={<span className="font-mono">{filtered.length} peserta</span>}>
        <thead><tr><Th>Peserta</Th><Th>Progress</Th><Th>Status</Th><Th>Batas waktu</Th><Th>Aktif terakhir</Th><Th className="text-right">Aksi</Th></tr></thead>
        <tbody>
          {filtered.length === 0 && <EmptyRow cols={6} text="Belum ada peserta di angkatan ini." />}
          {filtered.map((r) => (
            <tr key={r.enrollment.id}>
              <Td><span className="font-semibold text-stone-900">{r.user.nama}</span><span className="block text-[12px] text-stone-500">{r.instansi}</span></Td>
              <Td><span className="flex min-w-[120px] items-center gap-2"><ProgressBar value={r.progress} /><span className="font-mono text-[12px]">{r.progress}%</span></span></Td>
              <Td><StatusBadge status={r.flag} map={FLAG_META} /></Td>
              <Td className="whitespace-nowrap font-mono text-[12.5px]">{r.enrollment.batasSelesai ? fmtShortDate(r.enrollment.batasSelesai) : "—"}</Td>
              <Td className="whitespace-nowrap text-[12.5px] text-stone-500">{relativeTime(r.enrollment.lastActiveAt)}</Td>
              <Td className="text-right">
                {(r.enrollment.status === "ongoing" || r.enrollment.status === "expired") && (
                  <Button size="sm" variant="ghost" onClick={() => setExtend(r.enrollment)}><LuCalendarClock className="size-3.5" /> Perpanjang</Button>
                )}
              </Td>
            </tr>
          ))}
        </tbody>
      </TableCard>
      {extend && <ExtendModal e={extend} onClose={() => setExtend(undefined)} />}
    </>
  );
}

function ExtendModal({ e, onClose }: { e: Enrollment; onClose: () => void }) {
  const { s } = useApp();
  const u = s.users.find((x) => x.id === e.userId);
  const base = Math.max(Date.now(), Date.parse(e.batasSelesai ?? new Date().toISOString()));
  const [v, setV] = useState(toDateInput(new Date(base + 14 * 864e5).toISOString()));
  return (
    <Modal
      open
      onClose={onClose}
      title="Perpanjang batas waktu"
      size="sm"
      footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={() => { const iso = fromDateInput(v); if (iso && done(extendEnrollment(e.id, iso), "Batas waktu diperpanjang. Peserta diberi notifikasi.")) onClose(); }}>Simpan</Button></>}
    >
      <div className="space-y-3 text-[14px]">
        <p>{u?.nama} · batas saat ini <span className="font-mono">{e.batasSelesai ? fmtShortDate(e.batasSelesai) : "—"}</span>{e.status === "expired" && " (kedaluwarsa — akan dibuka kembali)"}</p>
        <Field label="Batas baru (23.59 WIB)">{(p) => <Input {...p} type="date" value={v} onChange={(ev) => setV(ev.target.value)} />}</Field>
      </div>
    </Modal>
  );
}
