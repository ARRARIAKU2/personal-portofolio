"use client";
// F-21 Manajemen kursus & angkatan — list, create/edit, global approvals.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { LuArchive, LuPencil, LuPlus, LuStar, LuTrash2 } from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { Button } from "@/components/portofolio-c/ui/Button";
import { Field, Input, Segmented, Select, Textarea, Toggle } from "@/components/portofolio-c/ui/form";
import { Modal } from "@/components/portofolio-c/ui/Modal";
import { CoverArt } from "@/components/portofolio-c/ui/art";
import { Badge, PageHeader } from "@/components/portofolio-c/ui/primitives";
import { fmtNumber } from "@/lib/portofolio-c/format";
import { batchHasLearners, deleteCourse, saveCourse, setCourseStatus, toggleFeatured, type CourseInput } from "@/stores/portofolio-c/actions-admin";
import { BASE, batchesOf, courseStats, openBatch } from "@/stores/portofolio-c/selectors";
import type { Course, CourseLevel } from "@/types/portofolio-c";
import { PendingTable } from "./EnrollmentTables";
import { ConfirmDialog, done, EmptyRow, MiniSelect, SearchBox, StatusBadge, TableCard, Td, Th } from "./ui";

export function KursusListView() {
  const { s } = useApp();
  const params = useSearchParams();
  const [tab, setTab] = useState<"kursus" | "pengajuan">(params.get("tab") === "pengajuan" ? "pengajuan" : "kursus");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("semua");
  const [kategori, setKategori] = useState("semua");
  const [form, setForm] = useState<{ c?: Course } | null>(null);
  const [remove, setRemove] = useState<Course>();
  const pending = s.enrollments.filter((e) => e.status === "pending").length;

  const rows = useMemo(
    () =>
      s.courses
        .filter((c) => status === "semua" || c.status === status)
        .filter((c) => kategori === "semua" || c.kategori === kategori)
        .filter((c) => !q.trim() || `${c.judul} ${c.kode}`.toLowerCase().includes(q.trim().toLowerCase()))
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    [s.courses, q, status, kategori],
  );
  const removable = remove && !s.batches.some((b) => b.courseId === remove.id && batchHasLearners(s, b.id));

  return (
    <div>
      <PageHeader
        kicker="F-21"
        title="Kursus & angkatan"
        description="Satu kursus bisa punya banyak angkatan; hanya satu angkatan yang dibuka pada satu waktu."
        actions={<Button onClick={() => setForm({})}><LuPlus className="size-4" /> Kursus baru</Button>}
      />
      <Segmented
        className="mt-5"
        value={tab}
        onChange={setTab}
        options={[{ value: "kursus", label: "Daftar kursus", count: s.courses.length }, { value: "pengajuan", label: "Pengajuan enroll", count: pending }]}
      />

      {tab === "pengajuan" ? (
        <div className="mt-5"><PendingTable /></div>
      ) : (
        <TableCard
          className="mt-5"
          toolbar={
            <>
              <SearchBox value={q} onChange={setQ} placeholder="Cari judul atau kode…" />
              <MiniSelect label="Status" value={status} onChange={setStatus} options={[{ value: "semua", label: "Semua status" }, { value: "draft", label: "Draf" }, { value: "published", label: "Tayang" }, { value: "archived", label: "Arsip" }]} />
              <MiniSelect label="Kategori" value={kategori} onChange={setKategori} options={[{ value: "semua", label: "Semua kategori" }, ...s.settings.masterData.kategoriKursus.map((k) => ({ value: k, label: k }))]} />
            </>
          }
          footer={<span className="font-mono">{rows.length} kursus</span>}
        >
          <thead>
            <tr><Th>Kursus</Th><Th>Kode</Th><Th>JP</Th><Th>Angkatan dibuka</Th><Th className="text-right">Peserta</Th><Th className="text-right">Selesai</Th><Th>Status</Th><Th className="text-right">Aksi</Th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <EmptyRow cols={8} />}
            {rows.map((c) => {
              const st = courseStats(s, c.id);
              const ob = openBatch(s, c.id);
              const nb = batchesOf(s, c.id).length;
              return (
                <tr key={c.id} className="hover:bg-stone-50/60">
                  <Td>
                    <Link href={`${BASE}/admin/kursus/${c.id}`} className="flex items-center gap-3">
                      <CoverArt hue={c.hue} seed={c.id} className="h-10 w-14 shrink-0 rounded-md" />
                      <span className="min-w-0">
                        <span className="flex max-w-[300px] items-center gap-1 truncate font-semibold text-stone-900 hover:text-teal-800">{c.unggulan && <LuStar className="size-3.5 shrink-0 fill-amber-400 text-amber-500" aria-label="Unggulan" />}{c.judul}</span>
                        <span className="text-[12px] text-stone-500">{c.kategori} · {c.level} · {nb} angkatan</span>
                      </span>
                    </Link>
                  </Td>
                  <Td className="font-mono text-[12.5px]">{c.kode}</Td>
                  <Td className="font-mono">{c.jp}</Td>
                  <Td className="whitespace-nowrap">{ob ? <Badge tone="emerald" dot>{ob.label}</Badge> : <span className="text-stone-400">—</span>}</Td>
                  <Td className="text-right font-mono">{fmtNumber(st.peserta)}</Td>
                  <Td className="text-right font-mono">{st.completionRate}%</Td>
                  <Td><StatusBadge status={c.status} /></Td>
                  <Td className="whitespace-nowrap text-right">
                    <Button size="sm" variant="ghost" onClick={() => done(toggleFeatured(c.id), c.unggulan ? "Dilepas dari unggulan." : "Ditandai unggulan.")} aria-label={c.unggulan ? "Lepas unggulan" : "Tandai unggulan"} title="Unggulan di beranda"><LuStar className={`size-3.5 ${c.unggulan ? "fill-amber-400 text-amber-500" : ""}`} /></Button>
                    <Button size="sm" variant="ghost" onClick={() => setForm({ c })} aria-label={`Ubah ${c.judul}`}><LuPencil className="size-3.5" /></Button>
                    <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => setRemove(c)} aria-label={`Arsip/hapus ${c.judul}`}>{c.status === "archived" ? <LuTrash2 className="size-3.5" /> : <LuArchive className="size-3.5" />}</Button>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </TableCard>
      )}

      {form && <CourseForm course={form.c} onClose={() => setForm(null)} />}
      {remove && (removable ? (
        <ConfirmDialog open onClose={() => setRemove(undefined)} title="Hapus kursus" danger confirmLabel="Hapus permanen" typeToConfirm={remove.kode} description="Kursus belum punya peserta, sehingga bisa dihapus beserta seluruh angkatannya." onConfirm={() => done(deleteCourse(remove.id), "Kursus dihapus.")} />
      ) : remove.status === "archived" ? (
        <ConfirmDialog open onClose={() => setRemove(undefined)} title="Pulihkan kursus" confirmLabel="Tayangkan kembali" description="Kursus sudah punya peserta sehingga tidak bisa dihapus. Tayangkan kembali di katalog?" onConfirm={() => done(setCourseStatus(remove.id, "published"), "Kursus tayang kembali.")} />
      ) : (
        <ConfirmDialog open onClose={() => setRemove(undefined)} title="Arsipkan kursus" danger confirmLabel="Arsipkan" description="Kursus sudah punya peserta — hanya bisa diarsipkan. Angkatan yang dibuka ditutup; peserta berjalan tetap bisa menyelesaikan sampai batas waktunya. Sertifikat tetap sah." onConfirm={() => done(setCourseStatus(remove.id, "archived"), "Kursus diarsipkan.")} />
      ))}
    </div>
  );
}

export function CourseForm({ course, onClose }: { course?: Course; onClose: () => void }) {
  const { s } = useApp();
  const router = useRouter();
  const [v, setV] = useState<CourseInput>({
    id: course?.id,
    kode: course?.kode ?? "",
    judul: course?.judul ?? "",
    kategori: course?.kategori ?? s.settings.masterData.kategoriKursus[0] ?? "Umum",
    level: course?.level ?? "Dasar",
    deskripsi: course?.deskripsi ?? "",
    tujuan: course?.tujuan ?? [],
    jp: course?.jp ?? 4,
    unggulan: course?.unggulan ?? false,
    hue: course?.hue ?? 170,
  });
  const [tujuan, setTujuan] = useState(v.tujuan.join("\n"));
  const hasCert = !!course && s.certificates.some((c) => c.sourceType === "course" && c.sourceId === course.id);
  const set = <K extends keyof CourseInput>(k: K, val: CourseInput[K]) => setV((x) => ({ ...x, [k]: val }));
  const save = () => {
    const r = saveCourse({ ...v, tujuan: tujuan.split("\n").map((t) => t.trim()).filter(Boolean) });
    if (!done(r, course ? "Kursus disimpan." : "Kursus dibuat dengan Angkatan 1 (draf).")) return;
    onClose();
    if (!course && r.ok) router.push(`${BASE}/admin/kursus/${r.id}`);
  };
  return (
    <Modal open onClose={onClose} title={course ? "Ubah kursus" : "Kursus baru"} size="lg" footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={save}>{course ? "Simpan" : "Buat kursus"}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Judul" required className="sm:col-span-2" hint={`${v.judul.length}/150`}>{(p) => <Input {...p} maxLength={150} value={v.judul} onChange={(e) => set("judul", e.target.value)} />}</Field>
        <Field label="Kode kursus" required hint={hasCert ? "Terkunci — sudah ada sertifikat terbit." : "Dipakai di nomor sertifikat, mis. LIT-DIG."}>
          {(p) => <Input {...p} className="font-mono uppercase" disabled={hasCert} value={v.kode} onChange={(e) => set("kode", e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))} />}
        </Field>
        <Field label="Jam pelajaran (JP)" required hint="1 JP = 45 menit.">{(p) => <Input {...p} type="number" min={1} max={100} value={v.jp} onChange={(e) => set("jp", Number(e.target.value))} />}</Field>
        <Field label="Kategori">
          {(p) => <Select {...p} value={v.kategori} onChange={(e) => set("kategori", e.target.value)}>{s.settings.masterData.kategoriKursus.map((k) => <option key={k}>{k}</option>)}</Select>}
        </Field>
        <Field label="Level">
          {(p) => <Select {...p} value={v.level} onChange={(e) => set("level", e.target.value as CourseLevel)}>{(["Dasar", "Menengah", "Lanjut"] as const).map((k) => <option key={k}>{k}</option>)}</Select>}
        </Field>
        <Field label="Deskripsi" required className="sm:col-span-2">{(p) => <Textarea {...p} value={v.deskripsi} onChange={(e) => set("deskripsi", e.target.value)} className="min-h-24" />}</Field>
        <Field label="Tujuan pembelajaran" required className="sm:col-span-2" hint="Satu tujuan per baris.">{(p) => <Textarea {...p} value={tujuan} onChange={(e) => setTujuan(e.target.value)} className="min-h-24" />}</Field>
        <Field label="Warna sampul" hint={`Hue ${v.hue}`}>{(p) => <input {...p} type="range" min={0} max={359} value={v.hue} onChange={(e) => set("hue", Number(e.target.value))} className="h-11 accent-teal-700" />}</Field>
        <div className="flex items-end"><Toggle checked={v.unggulan} onChange={(x) => set("unggulan", x)} label="Unggulan di beranda" /></div>
      </div>
    </Modal>
  );
}
