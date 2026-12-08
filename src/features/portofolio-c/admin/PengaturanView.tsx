"use client";
// F-27 Pengaturan sistem (Super Admin). Each group saves on its own and is audited.
import { useState } from "react";
import { LuBuilding2, LuGraduationCap, LuListChecks, LuMail, LuShieldCheck, LuUserPlus } from "react-icons/lu";
import type { IconType } from "react-icons";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { Button } from "@/components/portofolio-c/ui/Button";
import { Field, Input, Textarea, Toggle } from "@/components/portofolio-c/ui/form";
import { Callout, Card, PageHeader } from "@/components/portofolio-c/ui/primitives";
import { saveInstansiList, saveSettings } from "@/stores/portofolio-c/actions-admin";
import type { Settings } from "@/types/portofolio-c";
import { AccessDenied, done, isSuper } from "./ui";

const list = (t: string) => t.split(/[\n,]/).map((x) => x.trim()).filter(Boolean);

export function PengaturanView() {
  const { s, user } = useApp();
  if (!isSuper(user)) return <AccessDenied what="Pengaturan sistem" />;
  return (
    <div>
      <PageHeader kicker="F-27" title="Pengaturan" description="Konfigurasi portal. Setiap grup disimpan terpisah dan tercatat di audit log beserta nilai sebelum/sesudah." />
      <nav aria-label="Grup pengaturan" className="pc-scroll -mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1 text-[13px]">
        {GROUPS.map((g) => <a key={g.id} href={`#${g.id}`} className="whitespace-nowrap rounded-full border border-stone-200 bg-white px-3 py-1.5 text-stone-600 hover:border-teal-700 hover:text-teal-800">{g.title}</a>)}
      </nav>
      <div className="mt-5 space-y-5">
        <Identitas key={`i-${s.settings.identitas.kode}`} />
        <Kontak />
        <Registrasi />
        <Pembelajaran />
        <Keamanan />
        <MasterData />
      </div>
    </div>
  );
}

const GROUPS = [
  { id: "identitas", title: "Identitas instansi" },
  { id: "kontak", title: "Kontak & sosial" },
  { id: "registrasi", title: "Registrasi" },
  { id: "pembelajaran", title: "Pembelajaran" },
  { id: "keamanan", title: "Keamanan" },
  { id: "master", title: "Master data" },
];

function Group({ id, title, desc, icon: Icon, onSave, children, dirty }: { id: string; title: string; desc: string; icon: IconType; onSave: () => void; children: React.ReactNode; dirty: boolean }) {
  return (
    <Card as="section" id={id} aria-labelledby={`${id}-h`} className="scroll-mt-24 p-5">
      <form onSubmit={(e) => { e.preventDefault(); onSave(); }}>
        <div className="mb-4 flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-800"><Icon className="size-4" /></span>
          <div>
            <h2 id={`${id}-h`} className="text-[15px] font-semibold text-stone-900">{title}</h2>
            <p className="text-[13px] text-stone-500">{desc}</p>
          </div>
        </div>
        {children}
        <div className="mt-5 flex items-center justify-end gap-3 border-t border-stone-100 pt-4">
          {dirty && <span className="text-[12.5px] text-amber-700">Ada perubahan belum disimpan</span>}
          <Button type="submit" disabled={!dirty}>Simpan {title.toLowerCase()}</Button>
        </div>
      </form>
    </Card>
  );
}

function useGroup<K extends keyof Settings>(k: K) {
  const { s } = useApp();
  const [v, setV] = useState<Settings[K]>(() => structuredClone(s.settings[k]));
  const dirty = JSON.stringify(v) !== JSON.stringify(s.settings[k]);
  return { v, setV, dirty, s };
}

function Identitas() {
  const { v, setV, dirty, s } = useGroup("identitas");
  const locked = s.certificates.length > 0;
  return (
    <Group id="identitas" title="Identitas instansi" desc="Nama dan kode muncul di header, footer, dan sertifikat." icon={LuBuilding2} dirty={dirty} onSave={() => done(saveSettings("identitas", v), "Identitas disimpan.")}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama instansi" required className="sm:col-span-2">{(p) => <Input {...p} value={v.nama} onChange={(e) => setV({ ...v, nama: e.target.value })} />}</Field>
        <Field label="Singkatan">{(p) => <Input {...p} value={v.singkatan} onChange={(e) => setV({ ...v, singkatan: e.target.value })} />}</Field>
        <Field label="Kode instansi" hint={locked ? `Terkunci — ${s.certificates.length} sertifikat sudah memakai kode ini.` : "Dipakai di nomor sertifikat."}>
          {(p) => <Input {...p} disabled={locked} className="font-mono uppercase" value={v.kode} onChange={(e) => setV({ ...v, kode: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "") })} />}
        </Field>
        <Field label="Tagline" className="sm:col-span-2">{(p) => <Input {...p} value={v.tagline} onChange={(e) => setV({ ...v, tagline: e.target.value })} />}</Field>
        <Field label="Logo (SVG/PNG)" hint="Demo: logo tidak diunggah.">{(p) => <input {...p} type="file" accept="image/svg+xml,image/png" className="text-[13px]" />}</Field>
      </div>
    </Group>
  );
}

function Kontak() {
  const { v, setV, dirty } = useGroup("kontak");
  return (
    <Group id="kontak" title="Kontak & sosial" desc="Tampil di halaman Kontak dan footer." icon={LuMail} dirty={dirty} onSave={() => done(saveSettings("kontak", v), "Kontak disimpan.")}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Alamat" className="sm:col-span-2">{(p) => <Textarea {...p} value={v.alamat} onChange={(e) => setV({ ...v, alamat: e.target.value })} className="min-h-16" />}</Field>
        <Field label="Telepon">{(p) => <Input {...p} value={v.telepon} onChange={(e) => setV({ ...v, telepon: e.target.value })} />}</Field>
        <Field label="Email">{(p) => <Input {...p} type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} />}</Field>
        <Field label="Jam layanan">{(p) => <Input {...p} value={v.jamLayanan} onChange={(e) => setV({ ...v, jamLayanan: e.target.value })} />}</Field>
        <Field label="Koordinat peta" hint="lat,lng">{(p) => <Input {...p} className="font-mono text-[13px]" value={v.koordinat} onChange={(e) => setV({ ...v, koordinat: e.target.value })} />}</Field>
        <Field label="Instagram">{(p) => <Input {...p} value={v.sosial.instagram} onChange={(e) => setV({ ...v, sosial: { ...v.sosial, instagram: e.target.value } })} />}</Field>
        <Field label="YouTube">{(p) => <Input {...p} value={v.sosial.youtube} onChange={(e) => setV({ ...v, sosial: { ...v.sosial, youtube: e.target.value } })} />}</Field>
        <Field label="X">{(p) => <Input {...p} value={v.sosial.x} onChange={(e) => setV({ ...v, sosial: { ...v.sosial, x: e.target.value } })} />}</Field>
      </div>
    </Group>
  );
}

function Registrasi() {
  const { v, setV, dirty, s } = useGroup("registrasi");
  const [allowed, setAllowed] = useState(v.domainDiizinkan.join("\n"));
  const [auto, setAuto] = useState(v.domainAutoApprove.join("\n"));
  const [alasan, setAlasan] = useState("");
  const enablingNik = v.kumpulkanNik && !s.settings.registrasi.kumpulkanNik;
  const isDirty = dirty || allowed !== v.domainDiizinkan.join("\n") || auto !== v.domainAutoApprove.join("\n");
  const save = () => {
    const next = { ...v, domainDiizinkan: list(allowed), domainAutoApprove: list(auto) };
    if (done(saveSettings("registrasi", next, enablingNik ? alasan : undefined), "Pengaturan registrasi disimpan.")) {
      setV(structuredClone(next));
      setAlasan("");
    }
  };
  return (
    <Group id="registrasi" title="Registrasi" desc="Siapa yang boleh mendaftar dan data apa yang dikumpulkan." icon={LuUserPlus} dirty={isDirty} onSave={save}>
      <div className="space-y-4">
        <Toggle checked={v.buka} onChange={(buka) => setV({ ...v, buka })} label="Registrasi publik dibuka" description="Jika ditutup, akun hanya dibuat oleh Super Admin (tambah/import)." />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Domain email yang diizinkan" hint="Satu per baris. Kosong = semua domain.">{(p) => <Textarea {...p} value={allowed} onChange={(e) => setAllowed(e.target.value)} className="min-h-24 font-mono text-[13px]" placeholder="arunika.go.id" />}</Field>
          <Field label="Domain auto-approve enroll" hint="Peserta dari domain ini tidak perlu persetujuan enroll.">{(p) => <Textarea {...p} value={auto} onChange={(e) => setAuto(e.target.value)} className="min-h-24 font-mono text-[13px]" />}</Field>
        </div>
        <Toggle checked={v.kumpulkanNik} onChange={(kumpulkanNik) => setV({ ...v, kumpulkanNik })} label="Kumpulkan NIK (data pribadi spesifik)" description="Default mati (prinsip minimisasi data, UU PDP)." />
        {enablingNik && (
          <Callout tone="amber" title="Butuh dasar pemrosesan">
            <Field label="Dasar kebutuhan / dasar hukum" required hint="Min. 10 karakter — tercatat di audit log.">
              {(p) => <Textarea {...p} value={alasan} onChange={(e) => setAlasan(e.target.value)} className="mt-1 min-h-16 bg-white" />}
            </Field>
          </Callout>
        )}
      </div>
    </Group>
  );
}

function NumField({ label, hint, value, onChange, min, max }: { label: string; hint?: string; value: number; onChange: (n: number) => void; min?: number; max?: number }) {
  return <Field label={label} hint={hint}>{(p) => <Input {...p} type="number" min={min} max={max} className="font-mono" value={value} onChange={(e) => onChange(Number(e.target.value))} />}</Field>;
}

function Pembelajaran() {
  const { v, setV, dirty } = useGroup("pembelajaran");
  return (
    <Group id="pembelajaran" title="Pembelajaran" desc="Nilai bawaan untuk angkatan & quiz baru. Angkatan yang sudah ada tidak berubah." icon={LuGraduationCap} dirty={dirty} onSave={() => done(saveSettings("pembelajaran", v), "Pengaturan pembelajaran disimpan.")}>
      <div className="grid gap-4 sm:grid-cols-3">
        <NumField label="KKM default" min={0} max={100} value={v.kkm} onChange={(kkm) => setV({ ...v, kkm })} />
        <NumField label="Maks. percobaan quiz" min={1} value={v.maksPercobaan} onChange={(maksPercobaan) => setV({ ...v, maksPercobaan })} />
        <NumField label="Ambang video (%)" hint="50–100" min={50} max={100} value={v.ambangVideo} onChange={(ambangVideo) => setV({ ...v, ambangVideo })} />
        <NumField label="Jeda remedial (jam)" min={0} value={v.cooldownJam} onChange={(cooldownJam) => setV({ ...v, cooldownJam })} />
        <NumField label="Siklus remedial" min={0} value={v.siklusRemedial} onChange={(siklusRemedial) => setV({ ...v, siklusRemedial })} />
        <NumField label="Target JP / tahun" hint="Ditampilkan di dashboard peserta." min={0} value={v.targetJp} onChange={(targetJp) => setV({ ...v, targetJp })} />
      </div>
    </Group>
  );
}

function Keamanan() {
  const { v, setV, dirty } = useGroup("keamanan");
  return (
    <Group id="keamanan" title="Keamanan" desc="Penguncian akun dan umur sesi. 2FA admin selalu wajib dan tidak bisa dimatikan." icon={LuShieldCheck} dirty={dirty} onSave={() => done(saveSettings("keamanan", v), "Pengaturan keamanan disimpan.")}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <NumField label="Batas gagal login" min={3} value={v.batasGagal} onChange={(batasGagal) => setV({ ...v, batasGagal })} />
        <NumField label="Durasi kunci (menit)" min={1} value={v.durasiKunciMenit} onChange={(durasiKunciMenit) => setV({ ...v, durasiKunciMenit })} />
        <NumField label="Sesi peserta (hari)" hint="1–30" min={1} max={30} value={v.sesiUserHari} onChange={(sesiUserHari) => setV({ ...v, sesiUserHari })} />
        <NumField label="Sesi admin (jam)" hint="Maks. 12" min={1} max={12} value={v.sesiAdminJam} onChange={(sesiAdminJam) => setV({ ...v, sesiAdminJam })} />
      </div>
    </Group>
  );
}

function MasterData() {
  const { s } = useApp();
  const md = s.settings.masterData;
  const [kursus, setKursus] = useState(md.kategoriKursus.join("\n"));
  const [berita, setBerita] = useState(md.kategoriBerita.join("\n"));
  const [instansi, setInstansi] = useState(s.instansi.map((i) => i.nama).join("\n"));
  const instDirty = instansi !== s.instansi.map((i) => i.nama).join("\n");
  const dirty = kursus !== md.kategoriKursus.join("\n") || berita !== md.kategoriBerita.join("\n") || instDirty;
  const save = () => {
    const ok = done(saveSettings("masterData", { kategoriKursus: list(kursus), kategoriBerita: list(berita) }), "Master data disimpan.");
    if (ok && instDirty) {
      done(saveInstansiList(instansi.split("\n")), "Daftar instansi diperbarui.");
    }
  };
  return (
    <Group id="master" title="Master data" desc="Pilihan dropdown di seluruh portal. Instansi yang masih dipakai pengguna tidak ikut terhapus." icon={LuListChecks} dirty={dirty} onSave={save}>
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Kategori kursus" hint="Satu per baris.">{(p) => <Textarea {...p} value={kursus} onChange={(e) => setKursus(e.target.value)} className="min-h-40 text-[13px]" />}</Field>
        <Field label="Kategori berita" hint="Satu per baris.">{(p) => <Textarea {...p} value={berita} onChange={(e) => setBerita(e.target.value)} className="min-h-40 text-[13px]" />}</Field>
        <Field label="Daftar instansi / OPD" hint={`${s.instansi.length} instansi.`}>{(p) => <Textarea {...p} value={instansi} onChange={(e) => setInstansi(e.target.value)} className="min-h-40 text-[13px]" />}</Field>
      </div>
    </Group>
  );
}
