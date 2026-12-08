"use client";
// F-25 Template sertifikat (Super Admin).
import { useState } from "react";
import { LuPencil, LuPlus, LuTrash2 } from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { Button } from "@/components/portofolio-c/ui/Button";
import { CertificateSheet, type CertificateData } from "@/components/portofolio-c/ui/CertificateSheet";
import { Field, Input, Select, Toggle } from "@/components/portofolio-c/ui/form";
import { Badge, Callout, Card, PageHeader } from "@/components/portofolio-c/ui/primitives";
import { fmtShortDate } from "@/lib/portofolio-c/format";
import { deleteTemplate, saveTemplate, templateInUse } from "@/stores/portofolio-c/actions-admin";
import type { CertTemplate } from "@/types/portofolio-c";
import { AccessDenied, ConfirmDialog, done, isSuper } from "./ui";

type Draft = Omit<CertTemplate, "id" | "updatedAt"> & { id?: string };

const SAMPLE: CertificateData = {
  nama: "Dr. Ir. Anindya Kusumawardhani Prameswari, M.Sc.",
  nipMasked: "1985********0012",
  judul: "Literasi Digital untuk Aparatur",
  jp: 12,
  tanggal: new Date().toISOString(),
  nomor: "BPSDM-ARN/LIT-DIG/2026/00042",
  token: "pratinjau-template-0000000000000",
  jenis: "course",
};

const blank = (): Draft => ({
  nama: "",
  tema: "klasik",
  hue: 170,
  penandatangan: { nama: "", nip: "", jabatan: "Kepala BPSDM Kota Arunika" },
  halamanDua: false,
  layout: {},
});

export function TemplateView() {
  const { s, user } = useApp();
  const [edit, setEdit] = useState<Draft | null>(null);
  const [del, setDel] = useState<CertTemplate>();
  if (!isSuper(user)) return <AccessDenied what="Template sertifikat" />;

  const usage = (id: string) => s.batches.filter((b) => b.certTemplateId === id && b.status !== "archived").length + s.webinars.filter((w) => w.certTemplateId === id && w.status !== "archived").length;

  return (
    <div>
      <PageHeader kicker="F-25" title="Template sertifikat" description="Perubahan template hanya berlaku untuk sertifikat yang terbit setelahnya — sertifikat lama tidak berubah." actions={!edit && <Button onClick={() => setEdit(blank())}><LuPlus className="size-4" /> Template baru</Button>} />

      {edit ? (
        <Editor draft={edit} onClose={() => setEdit(null)} instansi={s.settings.identitas.nama} />
      ) : (
        <ul className="mt-5 grid gap-4 md:grid-cols-2">
          {s.templates.map((t) => {
            const n = usage(t.id);
            return (
              <Card as="li" key={t.id} className="overflow-hidden">
                <div className="bg-stone-100 p-4"><CertificateSheet data={SAMPLE} template={t} instansi={s.settings.identitas.nama} /></div>
                <div className="flex items-start justify-between gap-2 p-4">
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-900">{t.nama}</p>
                    <p className="text-[12.5px] text-stone-500">Tema {t.tema} · {t.penandatangan.nama} · diubah {fmtShortDate(t.updatedAt)}</p>
                    <Badge tone={n ? "teal" : "neutral"} className="mt-1.5">{n ? `Dipakai ${n} angkatan/webinar` : "Belum dipakai"}</Badge>
                  </div>
                  <span className="flex">
                    <Button size="sm" variant="ghost" onClick={() => setEdit({ ...t })} aria-label={`Ubah ${t.nama}`}><LuPencil className="size-3.5" /></Button>
                    <Button size="sm" variant="ghost" className="text-rose-600" disabled={templateInUse(s, t.id)} title={templateInUse(s, t.id) ? "Sedang dipakai — tidak bisa dihapus" : "Hapus"} onClick={() => setDel(t)} aria-label={`Hapus ${t.nama}`}><LuTrash2 className="size-3.5" /></Button>
                  </span>
                </div>
              </Card>
            );
          })}
        </ul>
      )}
      <ConfirmDialog open={!!del} onClose={() => setDel(undefined)} title="Hapus template" danger confirmLabel="Hapus" description={`Template “${del?.nama}” dihapus. Sertifikat yang sudah terbit tetap utuh.`} onConfirm={() => done(deleteTemplate(del!.id), "Template dihapus.")} />
    </div>
  );
}

function Editor({ draft, onClose, instansi }: { draft: Draft; onClose: () => void; instansi: string }) {
  const [v, setV] = useState<Draft>(draft);
  const [sample, setSample] = useState<"course" | "webinar">("course");
  const [longName, setLongName] = useState(true);
  const preview: CertTemplate = { ...v, id: v.id ?? "preview", updatedAt: new Date().toISOString() };
  const data: CertificateData = { ...SAMPLE, jenis: sample, nama: longName ? SAMPLE.nama : "Budi Santoso", judul: sample === "webinar" ? "Webinar: Keamanan Data Pribadi di Layanan Publik" : SAMPLE.judul, jp: sample === "webinar" ? 2 : 12 };
  const setTtd = (k: keyof Draft["penandatangan"], val: string) => setV({ ...v, penandatangan: { ...v.penandatangan, [k]: val } });
  return (
    <div className="mt-5 grid gap-5 lg:grid-cols-[360px_1fr]">
      <Card className="space-y-4 p-5">
        <Field label="Nama template" required>{(p) => <Input {...p} value={v.nama} onChange={(e) => setV({ ...v, nama: e.target.value })} />}</Field>
        <Field label="Tema">{(p) => <Select {...p} value={v.tema} onChange={(e) => setV({ ...v, tema: e.target.value as Draft["tema"] })}><option value="klasik">Klasik</option><option value="modern">Modern</option><option value="garuda">Garuda</option></Select>}</Field>
        <Field label="Warna utama" hint={`Hue ${v.hue}`}>{(p) => <input {...p} type="range" min={0} max={359} value={v.hue} onChange={(e) => setV({ ...v, hue: Number(e.target.value) })} className="h-11 w-full accent-teal-700" />}</Field>
        <fieldset className="space-y-3 rounded-xl border border-stone-200 p-3">
          <legend className="px-1 text-[13px] font-semibold text-stone-800">Penandatangan</legend>
          <Field label="Nama & gelar" required>{(p) => <Input {...p} value={v.penandatangan.nama} onChange={(e) => setTtd("nama", e.target.value)} />}</Field>
          <Field label="NIP" required hint="18 digit.">{(p) => <Input {...p} className="font-mono" inputMode="numeric" value={v.penandatangan.nip} onChange={(e) => setTtd("nip", e.target.value.replace(/\D/g, "").slice(0, 18))} />}</Field>
          <Field label="Jabatan" required>{(p) => <Input {...p} value={v.penandatangan.jabatan} onChange={(e) => setTtd("jabatan", e.target.value)} />}</Field>
          <Field label="Tanda tangan & stempel (PNG transparan)" hint="Demo: file tidak diunggah.">{(p) => <input {...p} type="file" accept="image/png" className="text-[13px]" />}</Field>
        </fieldset>
        <Toggle checked={v.halamanDua} onChange={(halamanDua) => setV({ ...v, halamanDua })} label="Halaman 2: daftar materi & JP" />
        <div className="flex justify-end gap-2 border-t border-stone-100 pt-4">
          <Button variant="ghost" onClick={onClose}>Batal</Button>
          <Button onClick={() => done(saveTemplate(v), "Template disimpan. Berlaku untuk sertifikat berikutnya.") && onClose()}>Simpan template</Button>
        </div>
      </Card>
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center gap-3 text-[13px]">
          <span className="font-semibold text-stone-700">Pratinjau langsung</span>
          <select aria-label="Contoh sumber" value={sample} onChange={(e) => setSample(e.target.value as "course" | "webinar")} className="h-8 rounded-lg border border-stone-300 bg-white px-2">
            <option value="course">Kursus</option>
            <option value="webinar">Webinar</option>
          </select>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={longName} onChange={(e) => setLongName(e.target.checked)} className="accent-teal-700" /> Nama panjang (uji auto-shrink)</label>
        </div>
        <div className="rounded-2xl bg-stone-200/70 p-3 sm:p-6"><CertificateSheet data={data} template={preview} instansi={instansi} /></div>
        <Callout tone="sky" className="mt-3">Nomor & QR contoh. Sertifikat asli memakai format {"{KODE_INSTANSI}/{KODE}/{TAHUN}/{URUT}"} dan QR menuju halaman verifikasi.</Callout>
      </div>
    </div>
  );
}
