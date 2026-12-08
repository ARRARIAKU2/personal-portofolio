"use client";
// F-26 Audit log (Super Admin, append-only).
import { Fragment, useMemo, useState } from "react";
import { LuChevronDown, LuChevronRight, LuDownload, LuLock } from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { Button } from "@/components/portofolio-c/ui/Button";
import { Badge, PageHeader, type Tone } from "@/components/portofolio-c/ui/primitives";
import { fmtDateTime } from "@/lib/portofolio-c/format";
import { logExport } from "@/stores/portofolio-c/actions-admin";
import type { AuditAction } from "@/types/portofolio-c";
import { AccessDenied, downloadCsv, EmptyRow, isSuper, MiniSelect, SearchBox, TableCard, Td, Th } from "./ui";

const ACTION: Record<AuditAction, { label: string; tone: Tone }> = {
  create: { label: "Buat", tone: "emerald" },
  update: { label: "Ubah", tone: "sky" },
  delete: { label: "Hapus", tone: "rose" },
  publish: { label: "Publish", tone: "teal" },
  login: { label: "Login", tone: "neutral" },
  view_nik: { label: "Lihat NIP", tone: "violet" },
  export: { label: "Export", tone: "amber" },
  approve_enroll: { label: "Setujui enroll", tone: "emerald" },
  reject_enroll: { label: "Tolak enroll", tone: "rose" },
  revoke_cert: { label: "Cabut sertifikat", tone: "rose" },
  reset_2fa: { label: "Reset 2FA", tone: "violet" },
  anonymize: { label: "Anonimisasi", tone: "stone" },
};

const PERIOD = [
  { value: "1", label: "24 jam terakhir" },
  { value: "7", label: "7 hari" },
  { value: "30", label: "30 hari" },
  { value: "90", label: "90 hari" },
  { value: "all", label: "Semua" },
];
const PAGE = 30;

export function AuditView() {
  const { s, user } = useApp();
  const [q, setQ] = useState("");
  const [admin, setAdmin] = useState("semua");
  const [aksi, setAksi] = useState("semua");
  const [entitas, setEntitas] = useState("semua");
  const [period, setPeriod] = useState("30");
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(0);

  const admins = useMemo(() => [...new Map(s.audit.map((a) => [a.adminId, a.adminNama])).entries()], [s.audit]);
  const entities = useMemo(() => [...new Set(s.audit.map((a) => a.entitas))].sort(), [s.audit]);
  const rows = useMemo(() => {
    const since = period === "all" ? 0 : Date.now() - Number(period) * 864e5;
    const needle = q.trim().toLowerCase();
    return s.audit
      .filter((a) => Date.parse(a.at) >= since)
      .filter((a) => admin === "semua" || a.adminId === admin)
      .filter((a) => aksi === "semua" || a.aksi === aksi)
      .filter((a) => entitas === "semua" || a.entitas === entitas)
      .filter((a) => !needle || `${a.ringkasan} ${a.entitasId}`.toLowerCase().includes(needle))
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  }, [s.audit, q, admin, aksi, entitas, period]);

  if (!isSuper(user)) return <AccessDenied what="Audit log" />;

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const shown = rows.slice(page * PAGE, page * PAGE + PAGE);
  const toggle = (id: string) => setOpen((x) => { const n = new Set(x); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const reset = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(0); };

  return (
    <div>
      <PageHeader
        kicker="F-26"
        title="Audit log"
        description="Semua aksi admin tercatat permanen: siapa, kapan, apa, dari mana, beserta data sebelum & sesudah."
        actions={<Button variant="secondary" onClick={() => { downloadCsv("audit-log.csv", [["Waktu", "Admin", "Aksi", "Entitas", "ID", "Ringkasan", "IP"], ...rows.map((a) => [fmtDateTime(a.at), a.adminNama, a.aksi, a.entitas, a.entitasId, a.ringkasan, a.ip])]); logExport("audit log", rows.length); }}><LuDownload className="size-4" /> Export</Button>}
      />
      <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-stone-500"><LuLock className="size-3.5" /> Append-only — entri tidak dapat diubah atau dihapus, termasuk oleh Super Admin.</p>
      <TableCard
        className="mt-4"
        toolbar={
          <>
            <SearchBox value={q} onChange={reset(setQ)} placeholder="Cari ringkasan atau ID…" />
            <MiniSelect label="Admin" value={admin} onChange={reset(setAdmin)} options={[{ value: "semua", label: "Semua admin" }, ...admins.map(([id, nama]) => ({ value: id, label: nama }))]} />
            <MiniSelect label="Aksi" value={aksi} onChange={reset(setAksi)} options={[{ value: "semua", label: "Semua aksi" }, ...Object.entries(ACTION).map(([value, m]) => ({ value, label: m.label }))]} />
            <MiniSelect label="Entitas" value={entitas} onChange={reset(setEntitas)} options={[{ value: "semua", label: "Semua entitas" }, ...entities.map((e) => ({ value: e, label: e }))]} />
            <MiniSelect label="Periode" value={period} onChange={reset(setPeriod)} options={PERIOD} />
          </>
        }
        footer={
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono">{rows.length} entri</span>
            <span className="flex items-center gap-2">
              <Button size="sm" variant="ghost" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Sebelumnya</Button>
              <span className="font-mono">{page + 1}/{pages}</span>
              <Button size="sm" variant="ghost" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>Berikutnya</Button>
            </span>
          </div>
        }
      >
        <thead><tr><Th className="w-8"><span className="sr-only">Detail</span></Th><Th>Waktu (WIB)</Th><Th>Admin</Th><Th>Aksi</Th><Th>Entitas</Th><Th>Ringkasan</Th><Th>IP</Th></tr></thead>
        <tbody>
          {shown.length === 0 && <EmptyRow cols={7} />}
          {shown.map((a) => {
            const has = a.before !== undefined || a.after !== undefined;
            const isOpen = open.has(a.id);
            const m = ACTION[a.aksi] ?? { label: a.aksi, tone: "neutral" as Tone };
            return (
              <Fragment key={a.id}>
                <tr className={isOpen ? "bg-stone-50" : ""}>
                  <Td className="px-2">
                    {has && (
                      <button type="button" onClick={() => toggle(a.id)} aria-expanded={isOpen} aria-label="Lihat perubahan data" className="grid size-7 place-items-center rounded text-stone-500 hover:bg-stone-100">
                        {isOpen ? <LuChevronDown className="size-4" /> : <LuChevronRight className="size-4" />}
                      </button>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap font-mono text-[12.5px]">{fmtDateTime(a.at)}</Td>
                  <Td className="whitespace-nowrap">{a.adminNama}</Td>
                  <Td><Badge tone={m.tone}>{m.label}</Badge></Td>
                  <Td className="whitespace-nowrap font-mono text-[12px]">{a.entitas}<span className="block max-w-[140px] truncate text-stone-400">{a.entitasId}</span></Td>
                  <Td className="min-w-[260px]">{a.ringkasan}</Td>
                  <Td className="whitespace-nowrap font-mono text-[12px] text-stone-500">{a.ip}</Td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={7} className="border-b border-stone-100 bg-stone-50 px-4 pb-4">
                      <Diff before={a.before} after={a.after} />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </TableCard>
    </div>
  );
}

function flat(v: unknown, prefix = "", out: Record<string, string> = {}): Record<string, string> {
  if (v === null || v === undefined) return out;
  if (typeof v !== "object") {
    out[prefix || "nilai"] = String(v);
    return out;
  }
  if (Array.isArray(v) && v.every((x) => typeof x !== "object")) {
    out[prefix || "nilai"] = v.join(", ");
    return out;
  }
  for (const [k, x] of Object.entries(v as Record<string, unknown>)) flat(x, prefix ? `${prefix}.${k}` : k, out);
  return out;
}

function Diff({ before, after }: { before: unknown; after: unknown }) {
  const b = flat(before);
  const a = flat(after);
  const keys = [...new Set([...Object.keys(b), ...Object.keys(a)])];
  return (
    <div className="pc-scroll overflow-x-auto rounded-lg border border-stone-200 bg-white">
      <table className="w-full min-w-[520px] text-[12.5px]">
        <thead><tr className="text-left text-stone-500"><th className="px-3 py-1.5 font-semibold">Field</th><th className="px-3 py-1.5 font-semibold">Sebelum</th><th className="px-3 py-1.5 font-semibold">Sesudah</th></tr></thead>
        <tbody className="font-mono">
          {keys.map((k) => {
            const changed = b[k] !== a[k];
            return (
              <tr key={k} className="border-t border-stone-100">
                <td className="px-3 py-1.5 text-stone-500">{k}</td>
                <td className={`max-w-[320px] break-words px-3 py-1.5 ${changed && b[k] !== undefined ? "bg-rose-50 text-rose-800 line-through decoration-rose-300" : ""}`}>{b[k] ?? "—"}</td>
                <td className={`max-w-[320px] break-words px-3 py-1.5 ${changed && a[k] !== undefined ? "bg-emerald-50 text-emerald-800" : ""}`}>{a[k] ?? "—"}</td>
              </tr>
            );
          })}
          {keys.length === 0 && <tr><td colSpan={3} className="px-3 py-2 text-stone-400">Tidak ada snapshot data.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
