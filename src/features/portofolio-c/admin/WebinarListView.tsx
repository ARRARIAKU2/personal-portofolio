"use client";
// F-24 Manajemen webinar — list & create/edit.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { LuPencil, LuPlus, LuTrash2, LuTriangleAlert, LuX } from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { Button } from "@/components/portofolio-c/ui/Button";
import { Field, Input, Select, Textarea, Toggle } from "@/components/portofolio-c/ui/form";
import { Modal } from "@/components/portofolio-c/ui/Modal";
import { Badge, PageHeader } from "@/components/portofolio-c/ui/primitives";
import { fmtDateTime } from "@/lib/portofolio-c/format";
import { deleteWebinar, saveWebinar, type WebinarInput } from "@/stores/portofolio-c/actions-admin";
import { BASE, webinarCounts, webinarPublicStatus } from "@/stores/portofolio-c/selectors";
import { useNow } from "@/stores/portofolio-c/store";
import type { Webinar } from "@/types/portofolio-c";
import { ConfirmDialog, done, EmptyRow, fromLocalInput, MiniSelect, SearchBox, StatusBadge, TableCard, Td, Th, toLocalInput } from "./ui";

export const WEB_STATUS = {
  open: { label: "Pendaftaran dibuka", tone: "emerald" as const },
  full: { label: "Penuh", tone: "amber" as const },
  live: { label: "Berlangsung", tone: "rose" as const },
  done: { label: "Selesai", tone: "neutral" as const },
};

export function WebinarListView() {
  const { s } = useApp();
  const now = useNow(60_000);
  const params = useSearchParams();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("semua");
  const [filter, setFilter] = useState(params.get("filter") ?? "semua");
  const [form, setForm] = useState<{ w?: Webinar } | null>(null);
  const [del, setDel] = useState<Webinar>();

  const rows = useMemo(
    () =>
      s.webinars
        .filter((w) => status === "semua" || w.status === status)
        .filter((w) => filter !== "tanpa-link" || (w.status !== "archived" && !w.linkMeeting && Date.parse(w.selesaiAt) > now))
        .filter((w) => !q.trim() || `${w.judul} ${w.kode}`.toLowerCase().includes(q.trim().toLowerCase()))
        .sort((a, b) => Date.parse(b.mulaiAt) - Date.parse(a.mulaiAt)),
    [s.webinars, q, status, filter, now],
  );

  return (
    <div>
      <PageHeader kicker="F-24" title="Webinar" description="Jadwal, pendaftar & waitlist, kode presensi dua tahap, broadcast, dan sertifikat." actions={<Button onClick={() => setForm({})}><LuPlus className="size-4" /> Webinar baru</Button>} />
      <TableCard
        className="mt-5"
        toolbar={
          <>
            <SearchBox value={q} onChange={setQ} placeholder="Cari judul atau kode…" />
            <MiniSelect label="Status" value={status} onChange={setStatus} options={[{ value: "semua", label: "Semua status" }, { value: "draft", label: "Draf" }, { value: "published", label: "Tayang" }, { value: "archived", label: "Arsip" }]} />
            <MiniSelect label="Filter cepat" value={filter} onChange={setFilter} options={[{ value: "semua", label: "Tanpa filter cepat" }, { value: "tanpa-link", label: "Belum ada link meeting" }]} />
          </>
        }
        footer={<span className="font-mono">{rows.length} webinar</span>}
      >
        <thead><tr><Th>Webinar</Th><Th>Jadwal (WIB)</Th><Th className="text-right">Terdaftar</Th><Th className="text-right">Waitlist</Th><Th className="text-right">Hadir</Th><Th>Fase</Th><Th>Status</Th><Th className="text-right">Aksi</Th></tr></thead>
        <tbody>
          {rows.length === 0 && <EmptyRow cols={8} />}
          {rows.map((w) => {
            const c = webinarCounts(s, w.id);
            const ph = webinarPublicStatus(s, w, now);
            const soon = !w.linkMeeting && Date.parse(w.mulaiAt) - now < 1.5 * 864e5 && Date.parse(w.mulaiAt) > now;
            return (
              <tr key={w.id} className="hover:bg-stone-50/60">
                <Td>
                  <Link href={`${BASE}/admin/webinar/${w.id}`} className="block max-w-[320px] truncate font-semibold text-stone-900 hover:text-teal-800">{w.judul}</Link>
                  <span className="flex items-center gap-1.5 text-[12px] text-stone-500"><span className="font-mono">{w.kode}</span> · {w.platform}{!w.linkMeeting && <span className={`inline-flex items-center gap-0.5 ${soon ? "font-semibold text-rose-600" : "text-amber-700"}`}><LuTriangleAlert className="size-3" /> tanpa link</span>}</span>
                </Td>
                <Td className="whitespace-nowrap font-mono text-[12.5px]">{fmtDateTime(w.mulaiAt)}</Td>
                <Td className="text-right font-mono">{c.terdaftar}{w.kuota ? <span className="text-stone-400">/{w.kuota}</span> : ""}</Td>
                <Td className="text-right font-mono">{c.waitlist}</Td>
                <Td className="text-right font-mono">{c.hadir}</Td>
                <Td><StatusBadge status={ph} map={WEB_STATUS} /></Td>
                <Td><StatusBadge status={w.status} /></Td>
                <Td className="whitespace-nowrap text-right">
                  <Button size="sm" variant="ghost" onClick={() => setForm({ w })} aria-label={`Ubah ${w.judul}`}><LuPencil className="size-3.5" /></Button>
                  <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => setDel(w)} aria-label={`Hapus ${w.judul}`}><LuTrash2 className="size-3.5" /></Button>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </TableCard>
      {form && <WebinarForm webinar={form.w} onClose={() => setForm(null)} />}
      {del && (webinarCounts(s, del.id).terdaftar + webinarCounts(s, del.id).waitlist > 0 ? (
        <ConfirmDialog open onClose={() => setDel(undefined)} title="Arsipkan webinar" confirmLabel="Arsipkan" description="Webinar sudah punya pendaftar sehingga tidak bisa dihapus. Arsipkan agar hilang dari halaman publik?" onConfirm={() => done(saveWebinar({ ...del, status: "archived" }), "Webinar diarsipkan.")} />
      ) : (
        <ConfirmDialog open onClose={() => setDel(undefined)} title="Hapus webinar" danger confirmLabel="Hapus" description={`“${del.judul}” dihapus permanen.`} onConfirm={() => done(deleteWebinar(del.id), "Webinar dihapus.")} />
      ))}
    </div>
  );
}

export function WebinarForm({ webinar, onClose }: { webinar?: Webinar; onClose: () => void }) {
  const { s } = useApp();
  const router = useRouter();
  const start = new Date(Date.now() + 7 * 864e5);
  start.setUTCHours(2, 0, 0, 0); // 09.00 WIB
  const [v, setV] = useState<WebinarInput>(() =>
    webinar
      ? { ...webinar }
      : {
          kode: "",
          judul: "",
          deskripsi: "",
          narasumber: [{ nama: "", jabatan: "" }],
          mulaiAt: start.toISOString(),
          selesaiAt: new Date(start.getTime() + 2 * 36e5).toISOString(),
          kuota: 300,
          platform: "Zoom",
          linkMeeting: "",
          jp: 2,
          wajibEvaluasi: true,
          certTemplateId: s.templates[0]?.id,
          status: "draft",
          hue: 200,
        },
  );
  const set = <K extends keyof WebinarInput>(k: K, val: WebinarInput[K]) => setV((x) => ({ ...x, [k]: val }));
  const hasCert = !!webinar && s.certificates.some((c) => c.sourceType === "webinar" && c.sourceId === webinar.id);
  const save = () => {
    const r = saveWebinar({ ...v, linkMeeting: v.linkMeeting.trim(), linkRekaman: v.linkRekaman?.trim() || undefined });
    if (!done(r, webinar ? (webinar.mulaiAt !== v.mulaiAt ? "Disimpan. Pendaftar diberi tahu perubahan jadwal." : "Webinar disimpan.") : "Webinar dibuat.")) return;
    onClose();
    if (!webinar && r.ok) router.push(`${BASE}/admin/webinar/${r.id}`);
  };
  return (
    <Modal open onClose={onClose} title={webinar ? "Ubah webinar" : "Webinar baru"} size="xl" footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={save}>Simpan</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Judul" required className="sm:col-span-2">{(p) => <Input {...p} value={v.judul} onChange={(e) => set("judul", e.target.value)} />}</Field>
        <Field label="Kode" required hint={hasCert ? "Terkunci — sertifikat sudah terbit." : "Dipakai di nomor sertifikat, mis. WEB-SPBE."}>{(p) => <Input {...p} disabled={hasCert} className="font-mono uppercase" value={v.kode} onChange={(e) => set("kode", e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))} />}</Field>
        <Field label="Status">{(p) => <Select {...p} value={v.status} onChange={(e) => set("status", e.target.value as Webinar["status"])}><option value="draft">Draf</option><option value="published">Tayang</option><option value="archived">Arsip</option></Select>}</Field>
        <Field label="Deskripsi" required className="sm:col-span-2">{(p) => <Textarea {...p} value={v.deskripsi} onChange={(e) => set("deskripsi", e.target.value)} className="min-h-20" />}</Field>
        <Field label="Mulai (WIB)" required>{(p) => <Input {...p} type="datetime-local" value={toLocalInput(v.mulaiAt)} onChange={(e) => set("mulaiAt", fromLocalInput(e.target.value) ?? v.mulaiAt)} />}</Field>
        <Field label="Selesai (WIB)" required>{(p) => <Input {...p} type="datetime-local" value={toLocalInput(v.selesaiAt)} onChange={(e) => set("selesaiAt", fromLocalInput(e.target.value) ?? v.selesaiAt)} />}</Field>
        <Field label="Platform">{(p) => <Select {...p} value={v.platform} onChange={(e) => set("platform", e.target.value as Webinar["platform"])}>{(["Zoom", "Google Meet", "YouTube Live", "Lainnya"] as const).map((x) => <option key={x}>{x}</option>)}</Select>}</Field>
        <Field label="Kuota" hint="Kosongkan = tanpa batas. Lebih dari kuota masuk waitlist.">{(p) => <Input {...p} type="number" min={1} value={v.kuota ?? ""} onChange={(e) => set("kuota", e.target.value ? Number(e.target.value) : undefined)} />}</Field>
        <Field label="Link meeting" hint="Wajib sebelum publish. Hanya terlihat oleh pendaftar.">{(p) => <Input {...p} className="font-mono text-[13px]" value={v.linkMeeting} onChange={(e) => set("linkMeeting", e.target.value)} placeholder="https://…" />}</Field>
        <Field label="Link rekaman">{(p) => <Input {...p} className="font-mono text-[13px]" value={v.linkRekaman ?? ""} onChange={(e) => set("linkRekaman", e.target.value)} placeholder="https://…" />}</Field>
        <Field label="Template sertifikat">{(p) => <Select {...p} value={v.certTemplateId ?? ""} onChange={(e) => set("certTemplateId", e.target.value || undefined)}><option value="">Tanpa sertifikat</option>{s.templates.map((t) => <option key={t.id} value={t.id}>{t.nama}</option>)}</Select>}</Field>
        <Field label="JP" hint={v.certTemplateId ? "Wajib jika bersertifikat." : undefined}>{(p) => <Input {...p} type="number" min={0} value={v.jp ?? ""} onChange={(e) => set("jp", e.target.value ? Number(e.target.value) : undefined)} />}</Field>
        <div className="sm:col-span-2"><Toggle checked={v.wajibEvaluasi} onChange={(x) => set("wajibEvaluasi", x)} label="Wajib isi evaluasi sebelum sertifikat" /></div>
        <fieldset className="sm:col-span-2">
          <legend className="mb-2 text-[13px] font-semibold text-stone-800">Narasumber (1–5)</legend>
          <ul className="space-y-2">
            {v.narasumber.map((n, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2">
                <Input aria-label={`Nama narasumber ${i + 1}`} placeholder="Nama & gelar" value={n.nama} onChange={(e) => set("narasumber", v.narasumber.map((x, j) => (j === i ? { ...x, nama: e.target.value } : x)))} className="h-10 min-w-[180px] flex-1" />
                <Input aria-label={`Jabatan narasumber ${i + 1}`} placeholder="Jabatan / instansi" value={n.jabatan} onChange={(e) => set("narasumber", v.narasumber.map((x, j) => (j === i ? { ...x, jabatan: e.target.value } : x)))} className="h-10 min-w-[180px] flex-1" />
                <Button size="icon" variant="ghost" disabled={v.narasumber.length === 1} onClick={() => set("narasumber", v.narasumber.filter((_, j) => j !== i))} aria-label={`Hapus narasumber ${i + 1}`}><LuX className="size-4" /></Button>
              </li>
            ))}
          </ul>
          {v.narasumber.length < 5 && <Button size="sm" variant="ghost" className="mt-2" onClick={() => set("narasumber", [...v.narasumber, { nama: "", jabatan: "" }])}><LuPlus className="size-3.5" /> Tambah narasumber</Button>}
        </fieldset>
        {webinar && <p className="sm:col-span-2"><Badge tone="sky">Perubahan jadwal mengirim email ke semua pendaftar.</Badge></p>}
      </div>
    </Modal>
  );
}
