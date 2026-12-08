"use client";
// Shared building blocks for the admin panel.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { LuLock, LuSearch, LuX } from "react-icons/lu";
import { cn } from "@/lib/utils";
import { Button } from "@/components/portofolio-c/ui/Button";
import { Field, Input, Textarea } from "@/components/portofolio-c/ui/form";
import { Modal } from "@/components/portofolio-c/ui/Modal";
import { Badge, Card, EmptyState, type Tone } from "@/components/portofolio-c/ui/primitives";
import { toast } from "@/components/portofolio-c/ui/toast";
import type { User } from "@/types/portofolio-c";

export function AccessDenied({ what }: { what: string }) {
  return (
    <EmptyState
      icon={<LuLock />}
      title="Akses khusus Super Admin"
      description={`${what} hanya dapat dibuka oleh Super Admin sesuai matriks hak akses. Hubungi pengelola TI instansi bila Anda memerlukannya.`}
      className="mt-6"
    />
  );
}

export const isSuper = (u: Pick<User, "role">) => u.role === "super_admin";

/** Toast an ActionResult; returns ok. */
export function done(r: { ok: true } | { ok: false; error: string }, success: string): boolean {
  if (r.ok) toast(success, "success");
  else toast(r.error, "error");
  return r.ok;
}

/** Scrollable table shell: the card scrolls horizontally, never the page. */
export function TableCard({ children, className, toolbar, footer }: { children: React.ReactNode; className?: string; toolbar?: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <Card className={cn("overflow-hidden", className)}>
      {toolbar && <div className="flex flex-wrap items-center gap-2 border-b border-stone-100 px-4 py-3">{toolbar}</div>}
      <div className="pc-scroll overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-[13.5px]">{children}</table>
      </div>
      {footer && <div className="border-t border-stone-100 px-4 py-2.5 text-[12.5px] text-stone-500">{footer}</div>}
    </Card>
  );
}

export function Th({ children, className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th scope="col" className={cn("whitespace-nowrap border-b border-stone-200 bg-stone-50/80 px-4 py-2.5 text-[11.5px] font-semibold uppercase tracking-wider text-stone-500", className)} {...props}>
      {children}
    </th>
  );
}

export function Td({ children, className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn("border-b border-stone-100 px-4 py-2.5 align-middle text-stone-700", className)} {...props}>
      {children}
    </td>
  );
}

export function EmptyRow({ cols, text = "Tidak ada data untuk filter ini." }: { cols: number; text?: string }) {
  return (
    <tr>
      <td colSpan={cols} className="px-4 py-10 text-center text-sm text-stone-500">{text}</td>
    </tr>
  );
}

export function SearchBox({ value, onChange, placeholder = "Cari…", className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <label className={cn("relative flex min-w-[200px] flex-1 items-center", className)}>
      <span className="sr-only">{placeholder}</span>
      <LuSearch className="pointer-events-none absolute left-3 size-4 text-stone-400" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="h-9 w-full rounded-lg border border-stone-300 bg-white pl-9 pr-3 text-[13.5px] focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20" />
    </label>
  );
}

export function MiniSelect({ value, onChange, options, label, className }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; label: string; className?: string }) {
  return (
    <label className={cn("inline-flex", className)}>
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="h-9 max-w-[220px] rounded-lg border border-stone-300 bg-white px-2.5 text-[13px] text-stone-700 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

/** Right-hand slide-over panel. */
export function Drawer({ open, onClose, title, children, width = "max-w-xl" }: { open: boolean; onClose: () => void; title: React.ReactNode; children: React.ReactNode; width?: string }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="pc fixed inset-0 z-[90] bg-transparent">
      <div className="absolute inset-0 bg-stone-900/40" onClick={onClose} aria-hidden />
      <aside role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined} className={cn("absolute inset-y-0 right-0 flex w-full flex-col bg-[var(--pc-bg)] shadow-2xl", width)}>
        <div className="flex items-center justify-between gap-3 border-b border-stone-200 bg-white px-5 py-4">
          <h2 className="min-w-0 truncate text-[17px] font-semibold text-stone-900">{title}</h2>
          <button type="button" onClick={onClose} className="grid size-8 place-items-center rounded-lg text-stone-500 hover:bg-stone-100" aria-label="Tutup"><LuX className="size-4" /></button>
        </div>
        <div className="pc-scroll flex-1 overflow-y-auto p-5">{children}</div>
      </aside>
    </div>,
    document.body,
  );
}

/** Confirmation dialog with optional required reason / type-to-confirm. */
export function ConfirmDialog({
  open,
  onClose,
  title,
  description,
  confirmLabel = "Lanjutkan",
  danger,
  reason,
  typeToConfirm,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  reason?: { label: string; placeholder?: string };
  typeToConfirm?: string;
  onConfirm: (reason: string) => boolean | void;
}) {
  const [text, setText] = useState("");
  const [typed, setTyped] = useState("");
  useEffect(() => {
    if (open) {
      setText("");
      setTyped("");
    }
  }, [open]);
  const blocked = (reason && text.trim().length < 5) || (typeToConfirm != null && typed.trim() !== typeToConfirm);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Batal</Button>
          <Button variant={danger ? "danger" : "primary"} disabled={!!blocked} onClick={() => { if (onConfirm(text.trim()) !== false) onClose(); }}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-[14px] text-stone-600">
        {description && <div>{description}</div>}
        {reason && (
          <Field label={reason.label} required hint="Minimal 5 karakter. Tercatat di audit log.">
            {(p) => <Textarea {...p} value={text} onChange={(e) => setText(e.target.value)} placeholder={reason.placeholder} className="min-h-20" data-autofocus />}
          </Field>
        )}
        {typeToConfirm != null && (
          <Field label={<>Ketik <span className="font-mono text-rose-700">{typeToConfirm}</span> untuk konfirmasi</>} required>
            {(p) => <Input {...p} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />}
          </Field>
        )}
      </div>
    </Modal>
  );
}

// ------------------------------------------------------------- CSV export

export function toCsv(rows: (string | number | undefined | null)[][]): string {
  return rows.map((r) => r.map((v) => {
    const s = v == null ? "" : String(v);
    return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(",")).join("\n");
}

/** Downloads a CSV (opens in Excel) with a UTF-8 BOM. */
export function downloadCsv(filename: string, rows: (string | number | undefined | null)[][]) {
  const blob = new Blob(["﻿" + toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ------------------------------------------------------------ Status maps

export const FLAG_META: Record<string, { label: string; tone: Tone }> = {
  pending: { label: "Menunggu approval", tone: "amber" },
  berjalan: { label: "Berjalan", tone: "sky" },
  remedial: { label: "Remedial", tone: "violet" },
  selesai: { label: "Selesai", tone: "emerald" },
  kedaluwarsa: { label: "Kedaluwarsa", tone: "neutral" },
  berisiko: { label: "Berisiko", tone: "rose" },
  quiz_terkunci: { label: "Quiz terkunci", tone: "rose" },
};

export const CONTENT_STATUS: Record<string, { label: string; tone: Tone }> = {
  draft: { label: "Draf", tone: "neutral" },
  scheduled: { label: "Terjadwal", tone: "violet" },
  published: { label: "Tayang", tone: "emerald" },
  archived: { label: "Arsip", tone: "stone" },
  open: { label: "Dibuka", tone: "emerald" },
  closed: { label: "Ditutup", tone: "amber" },
};

export function StatusBadge({ status, map = CONTENT_STATUS }: { status: string; map?: Record<string, { label: string; tone: Tone }> }) {
  const m = map[status] ?? { label: status, tone: "neutral" as Tone };
  return <Badge tone={m.tone} dot>{m.label}</Badge>;
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-3 mt-8 flex items-center justify-between gap-3">
      <h2 className="text-[15px] font-semibold tracking-tight text-stone-900">{children}</h2>
      {action}
    </div>
  );
}

/** "YYYY-MM-DDTHH:mm" for <input type="datetime-local"> in WIB. */
export function toLocalInput(iso?: string): string {
  if (!iso) return "";
  const d = new Date(Date.parse(iso) + 7 * 36e5);
  return d.toISOString().slice(0, 16);
}

export function fromLocalInput(v: string): string | undefined {
  if (!v) return undefined;
  return new Date(`${v}:00+07:00`).toISOString();
}

export function toDateInput(iso?: string): string {
  return toLocalInput(iso).slice(0, 10);
}

export function fromDateInput(v: string, endOfDay = true): string | undefined {
  if (!v) return undefined;
  return new Date(`${v}T${endOfDay ? "23:59:00" : "00:00:00"}+07:00`).toISOString();
}
