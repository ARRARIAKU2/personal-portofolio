"use client";
// F-21/F-22 Kursus detail: angkatan, struktur modul & materi (drag-and-drop),
// pengaturan angkatan, pengajuan, peserta.
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  LuArchive,
  LuBookOpen,
  LuChevronRight,
  LuCircleAlert,
  LuCopy,
  LuExternalLink,
  LuEye,
  LuEyeOff,
  LuGripVertical,
  LuListChecks,
  LuLock,
  LuPencil,
  LuPlus,
  LuSend,
  LuTrash2,
  LuVideo,
} from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { Button, ButtonLink } from "@/components/portofolio-c/ui/Button";
import { Checkbox, Field, Input, Segmented, Select, Textarea, Toggle } from "@/components/portofolio-c/ui/form";
import { Modal } from "@/components/portofolio-c/ui/Modal";
import { Badge, Callout, Card, EmptyState, PageHeader } from "@/components/portofolio-c/ui/primitives";
import { clock } from "@/lib/portofolio-c/format";
import { cn } from "@/lib/utils";
import {
  addMaterial,
  addModule,
  batchHasLearners,
  deleteMaterial,
  deleteModule,
  duplicateBatch,
  publishBatch,
  publishIssues,
  reorderMaterials,
  reorderModules,
  saveBatchSettings,
  setBatchStatus,
  toggleMaterialActive,
  updateMaterial,
  updateModule,
  type BatchSettings,
} from "@/stores/portofolio-c/actions-admin";
import { BASE, batchesOf, courseById } from "@/stores/portofolio-c/selectors";
import type { CourseBatch, Material, MaterialType, Module, QuizContent } from "@/types/portofolio-c";
import { ParticipantsTable, PendingTable } from "./EnrollmentTables";
import { CourseForm } from "./KursusListView";
import { ConfirmDialog, done, fromDateInput, StatusBadge, toDateInput } from "./ui";

type Tab = "struktur" | "pengaturan" | "pengajuan" | "peserta";
const TYPE_ICON = { reading: LuBookOpen, video: LuVideo, quiz: LuListChecks } as const;
const TYPE_LABEL: Record<MaterialType, string> = { reading: "Bacaan", video: "Video", quiz: "Quiz" };

export function KursusDetailView({ id }: { id: string }) {
  const { s } = useApp();
  const course = courseById(s, id);
  const batches = course ? batchesOf(s, course.id) : [];
  const [batchId, setBatchId] = useState(() => (batches.find((b) => b.status === "open") ?? batches[0])?.id);
  const batch = batches.find((b) => b.id === batchId) ?? batches[0];
  const [tab, setTab] = useState<Tab>("struktur");
  const [editCourse, setEditCourse] = useState(false);
  const [offerNew, setOfferNew] = useState(false);
  const [confirm, setConfirm] = useState<"close" | "archive" | null>(null);

  if (!course || !batch)
    return <EmptyState className="mt-10" title="Kursus tidak ditemukan" description="Kursus mungkin sudah dihapus." action={<ButtonLink href={`${BASE}/admin/kursus`} variant="secondary">Kembali</ButtonLink>} />;

  const live = batchHasLearners(s, batch.id);
  const issues = publishIssues(s, batch);
  const pendingCount = s.enrollments.filter((e) => e.batchId === batch.id && e.status === "pending").length;
  const pesertaCount = s.enrollments.filter((e) => e.batchId === batch.id && e.status !== "pending" && e.status !== "rejected").length;

  /** Called when a structural action is refused on a live batch. */
  const guardLive = (r: { ok: true } | { ok: false; error: string; code?: string }, success: string) => {
    if (!r.ok && r.code === "batch_has_learners") {
      setOfferNew(true);
      return false;
    }
    return done(r, success);
  };

  const duplicate = () => {
    const r = duplicateBatch(batch.id);
    if (done(r, "Angkatan baru (draf) dibuat dari struktur angkatan ini.") && r.ok) {
      setBatchId(r.id);
      setTab("struktur");
    }
  };

  return (
    <div>
      <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1 text-[12.5px] text-stone-500">
        <Link href={`${BASE}/admin/kursus`} className="hover:text-teal-800">Kursus</Link>
        <LuChevronRight className="size-3.5" />
        <span className="truncate font-mono">{course.kode}</span>
      </nav>
      <PageHeader
        title={course.judul}
        description={<>{course.kategori} · {course.level} · <span className="font-mono">{course.jp}</span> JP · <StatusBadge status={course.status} /></>}
        actions={
          <>
            <ButtonLink href={`${BASE}/pelatihan/${course.slug}`} target="_blank" variant="ghost"><LuExternalLink className="size-4" /> Pratinjau</ButtonLink>
            <Button variant="secondary" onClick={() => setEditCourse(true)}><LuPencil className="size-4" /> Ubah info kursus</Button>
          </>
        }
      />

      {/* Batch switcher + lifecycle */}
      <Card className="mt-5 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[13px] font-semibold text-stone-700">
            Angkatan
            <select value={batch.id} onChange={(e) => setBatchId(e.target.value)} className="h-9 rounded-lg border border-stone-300 bg-white px-2.5 text-[13px] font-normal">
              {batches.map((b) => <option key={b.id} value={b.id}>v{b.versi} · {b.label}</option>)}
            </select>
          </label>
          <StatusBadge status={batch.status} />
          {live && <Badge tone="amber"><LuLock className="size-3" /> Struktur terkunci · {pesertaCount} peserta</Badge>}
          <div className="ml-auto flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={duplicate}><LuCopy className="size-3.5" /> Buat angkatan baru</Button>
            {batch.status === "draft" && <Button size="sm" disabled={issues.length > 0} onClick={() => done(publishBatch(batch.id), "Angkatan dibuka. Angkatan lama otomatis ditutup.")}><LuSend className="size-3.5" /> Publish & buka</Button>}
            {batch.status === "open" && <Button size="sm" variant="secondary" onClick={() => setConfirm("close")}>Tutup pendaftaran</Button>}
            {batch.status === "closed" && <Button size="sm" variant="ghost" onClick={() => setConfirm("archive")}><LuArchive className="size-3.5" /> Arsipkan</Button>}
          </div>
        </div>
        {batch.status === "draft" && (
          <div className="mt-3 rounded-lg bg-stone-50 p-3 text-[13px]">
            <p className="font-semibold text-stone-700">Syarat publish</p>
            {issues.length === 0 ? (
              <p className="mt-1 text-emerald-700">Semua syarat terpenuhi — angkatan siap dibuka.</p>
            ) : (
              <ul className="mt-1 space-y-0.5 text-rose-700">{issues.map((x) => <li key={x} className="flex items-start gap-1.5"><LuCircleAlert className="mt-0.5 size-3.5 shrink-0" />{x}</li>)}</ul>
            )}
          </div>
        )}
      </Card>

      <div className="pc-scroll -mx-1 mt-5 overflow-x-auto px-1 pb-1">
        <Segmented<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: "struktur", label: "Struktur materi" },
            { value: "pengaturan", label: "Pengaturan angkatan" },
            { value: "pengajuan", label: "Pengajuan", count: pendingCount || undefined },
            { value: "peserta", label: "Peserta", count: pesertaCount },
          ]}
        />
      </div>

      <div className="mt-5">
        {tab === "struktur" && <Structure key={batch.id} batch={batch} live={live} guardLive={guardLive} onNewBatch={duplicate} />}
        {tab === "pengaturan" && <BatchSettingsForm key={batch.id} batch={batch} />}
        {tab === "pengajuan" && <PendingTable batchId={batch.id} />}
        {tab === "peserta" && <ParticipantsTable batch={batch} />}
      </div>

      {editCourse && <CourseForm course={course} onClose={() => setEditCourse(false)} />}
      <ConfirmDialog
        open={offerNew}
        onClose={() => setOfferNew(false)}
        title="Angkatan sudah punya peserta"
        confirmLabel="Buat angkatan baru"
        description="Menambah, menghapus, atau mengurutkan ulang materi pada angkatan berjalan akan mengubah progress peserta. Buat angkatan baru dari struktur ini, ubah di sana, lalu publish. Peserta lama tetap di angkatannya. Perbaikan isi (typo, ganti video) tetap bisa dilakukan di sini."
        onConfirm={() => { duplicate(); }}
      />
      <ConfirmDialog
        open={confirm === "close"}
        onClose={() => setConfirm(null)}
        title="Tutup pendaftaran"
        confirmLabel="Tutup"
        description="Peserta baru tidak bisa mendaftar. Peserta berjalan tetap bisa belajar sampai batas waktunya."
        onConfirm={() => done(setBatchStatus(batch.id, "closed"), "Pendaftaran ditutup.")}
      />
      <ConfirmDialog
        open={confirm === "archive"}
        onClose={() => setConfirm(null)}
        title="Arsipkan angkatan"
        confirmLabel="Arsipkan"
        description="Angkatan disembunyikan dari daftar aktif. Data peserta dan sertifikat tetap tersimpan."
        onConfirm={() => done(setBatchStatus(batch.id, "archived"), "Angkatan diarsipkan.")}
      />
    </div>
  );
}

// ------------------------------------------------------------ Structure

type GuardLive = (r: { ok: true } | { ok: false; error: string; code?: string }, success: string) => boolean;

function Structure({ batch, live, guardLive, onNewBatch }: { batch: CourseBatch; live: boolean; guardLive: GuardLive; onNewBatch: () => void }) {
  const [newModule, setNewModule] = useState("");
  const [editMat, setEditMat] = useState<string>();
  const [editMod, setEditMod] = useState<Module>();
  const [delMod, setDelMod] = useState<Module>();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const onModuleDrag = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const ids = batch.modules.map((m) => m.id);
    guardLive(reorderModules(batch.id, arrayMove(ids, ids.indexOf(String(e.active.id)), ids.indexOf(String(e.over.id)))), "Urutan modul diperbarui.");
  };

  return (
    <div className="space-y-4">
      {live && (
        <Callout tone="amber" icon={<LuLock />} title="Struktur angkatan ini terkunci">
          Angkatan sudah punya peserta (BR-09). Anda tetap bisa memperbaiki isi materi dan menonaktifkan materi. Untuk menambah/menghapus/mengurutkan ulang,{" "}
          <button type="button" onClick={onNewBatch} className="font-semibold underline">buat angkatan baru</button>.
        </Callout>
      )}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onModuleDrag}>
        <SortableContext items={batch.modules.map((m) => m.id)} strategy={verticalListSortingStrategy}>
          <ol className="space-y-3">
            {batch.modules.map((m, i) => (
              <SortableModule key={m.id} batch={batch} module={m} index={i} live={live} guardLive={guardLive} onEditMaterial={setEditMat} onEdit={() => setEditMod(m)} onDelete={() => setDelMod(m)} />
            ))}
          </ol>
        </SortableContext>
      </DndContext>

      {batch.modules.length === 0 && <EmptyState icon={<LuBookOpen />} title="Belum ada modul" description="Tambahkan modul pertama untuk mulai menyusun materi." />}

      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (guardLive(addModule(batch.id, newModule), "Modul ditambahkan.")) setNewModule("");
        }}
      >
        <label className="min-w-[220px] flex-1">
          <span className="sr-only">Judul modul baru</span>
          <Input value={newModule} onChange={(e) => setNewModule(e.target.value)} placeholder="Judul modul baru…" className="h-10" />
        </label>
        <Button type="submit" variant="secondary" disabled={!newModule.trim()}><LuPlus className="size-4" /> Tambah modul</Button>
      </form>

      {editMat && <MaterialEditor batch={batch} materialId={editMat} onClose={() => setEditMat(undefined)} />}
      {editMod && <ModuleEditor batch={batch} module={editMod} onClose={() => setEditMod(undefined)} />}
      <ConfirmDialog open={!!delMod} onClose={() => setDelMod(undefined)} title="Hapus modul" danger confirmLabel="Hapus" description={`Modul “${delMod?.judul}” beserta ${delMod?.materials.length ?? 0} materinya dihapus.`} onConfirm={() => guardLive(deleteModule(batch.id, delMod!.id), "Modul dihapus.")} />
    </div>
  );
}

function SortableModule({ batch, module: m, index, live, guardLive, onEditMaterial, onEdit, onDelete }: { batch: CourseBatch; module: Module; index: number; live: boolean; guardLive: GuardLive; onEditMaterial: (id: string) => void; onEdit: () => void; onDelete: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: m.id, disabled: live });
  const [adding, setAdding] = useState<MaterialType | null>(null);
  const [title, setTitle] = useState("");
  const [delMat, setDelMat] = useState<Material>();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const onDrag = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const ids = m.materials.map((x) => x.id);
    guardLive(reorderMaterials(batch.id, m.id, arrayMove(ids, ids.indexOf(String(e.active.id)), ids.indexOf(String(e.over.id)))), "Urutan materi diperbarui.");
  };

  const add = () => {
    if (!adding) return;
    if (guardLive(addMaterial(batch.id, m.id, adding, title), `${TYPE_LABEL[adding]} ditambahkan. Lengkapi isinya.`)) {
      setAdding(null);
      setTitle("");
    }
  };

  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={cn("rounded-2xl border border-stone-200 bg-white shadow-sm", isDragging && "relative z-10 shadow-lg ring-2 ring-teal-600/30")}>
      <div className="flex items-center gap-2 border-b border-stone-100 px-3 py-2.5">
        <button type="button" {...attributes} {...listeners} disabled={live} className="grid size-8 cursor-grab place-items-center rounded-lg text-stone-400 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40" aria-label={`Geser modul ${m.judul}`}>
          <LuGripVertical className="size-4" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-stone-400">Modul {index + 1}</p>
          <p className="truncate font-semibold text-stone-900">{m.judul}</p>
        </div>
        <Button size="sm" variant="ghost" onClick={onEdit} aria-label={`Ubah modul ${m.judul}`}><LuPencil className="size-3.5" /></Button>
        <Button size="sm" variant="ghost" className="text-rose-600" onClick={onDelete} disabled={live} aria-label={`Hapus modul ${m.judul}`}><LuTrash2 className="size-3.5" /></Button>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDrag}>
        <SortableContext items={m.materials.map((x) => x.id)} strategy={verticalListSortingStrategy}>
          <ul className="divide-y divide-stone-100">
            {m.materials.map((mat) => (
              <SortableMaterial key={mat.id} batch={batch} mat={mat} live={live} onEdit={() => onEditMaterial(mat.id)} onDelete={() => setDelMat(mat)} />
            ))}
            {m.materials.length === 0 && <li className="px-4 py-3 text-[13px] text-stone-400">Belum ada materi.</li>}
          </ul>
        </SortableContext>
      </DndContext>

      <div className="border-t border-stone-100 px-3 py-2.5">
        {adding ? (
          <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); add(); }}>
            <Badge tone="teal">{TYPE_LABEL[adding]}</Badge>
            <label className="min-w-[180px] flex-1">
              <span className="sr-only">Judul materi</span>
              <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Judul materi…" className="h-9 text-[13.5px]" />
            </label>
            <Button size="sm" type="submit" disabled={!title.trim()}>Tambah</Button>
            <Button size="sm" variant="ghost" onClick={() => setAdding(null)}>Batal</Button>
          </form>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {(["reading", "video", "quiz"] as MaterialType[]).map((t) => {
              const Icon = TYPE_ICON[t];
              return <Button key={t} size="sm" variant="ghost" onClick={() => setAdding(t)}><LuPlus className="size-3.5" /><Icon className="size-3.5" /> {TYPE_LABEL[t]}</Button>;
            })}
          </div>
        )}
      </div>
      <ConfirmDialog open={!!delMat} onClose={() => setDelMat(undefined)} title="Hapus materi" danger confirmLabel="Hapus" description={`Materi “${delMat?.judul}” dihapus dari angkatan draf ini.`} onConfirm={() => guardLive(deleteMaterial(batch.id, delMat!.id), "Materi dihapus.")} />
    </li>
  );
}

function SortableMaterial({ batch, mat, live, onEdit, onDelete }: { batch: CourseBatch; mat: Material; live: boolean; onEdit: () => void; onDelete: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: mat.id, disabled: live });
  const Icon = TYPE_ICON[mat.tipe];
  const meta =
    mat.tipe === "video" ? `${clock(mat.video?.durasiDetik ?? 0)} · ambang ${mat.video?.ambang}%` : mat.tipe === "quiz" ? `${mat.quiz?.jenis === "pre" ? "Pre-test" : mat.quiz?.jenis === "post" ? "Post-test" : "Quiz modul"} · ${mat.quiz?.questionIds.length ?? 0} soal` : `${mat.estimasiMenit} menit baca`;
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={cn("flex items-center gap-2 bg-white px-3 py-2", isDragging && "relative z-10 shadow-md", !mat.aktif && "opacity-60")}>
      <button type="button" {...attributes} {...listeners} disabled={live} className="grid size-7 cursor-grab place-items-center rounded text-stone-300 hover:bg-stone-100 hover:text-stone-500 disabled:cursor-not-allowed disabled:opacity-40" aria-label={`Geser materi ${mat.judul}`}>
        <LuGripVertical className="size-3.5" />
      </button>
      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-800"><Icon className="size-3.5" /></span>
      <button type="button" onClick={onEdit} className="min-w-0 flex-1 text-left">
        <span className="block truncate text-[13.5px] font-medium text-stone-900 hover:text-teal-800">{mat.judul}</span>
        <span className="block font-mono text-[11.5px] text-stone-500">{meta}{mat.quiz && !mat.quiz.questionIds.length ? " · belum ada soal" : ""}</span>
      </button>
      {!mat.aktif && <Badge tone="neutral">Nonaktif</Badge>}
      <Button size="sm" variant="ghost" onClick={() => done(toggleMaterialActive(batch.id, mat.id), mat.aktif ? "Materi dinonaktifkan — tidak dihitung di progress." : "Materi diaktifkan.")} aria-label={mat.aktif ? "Nonaktifkan materi" : "Aktifkan materi"} title={mat.aktif ? "Nonaktifkan" : "Aktifkan"}>
        {mat.aktif ? <LuEye className="size-3.5" /> : <LuEyeOff className="size-3.5" />}
      </Button>
      <Button size="sm" variant="ghost" className="text-rose-600" disabled={live} onClick={onDelete} aria-label={`Hapus ${mat.judul}`}><LuTrash2 className="size-3.5" /></Button>
    </li>
  );
}

function ModuleEditor({ batch, module: m, onClose }: { batch: CourseBatch; module: Module; onClose: () => void }) {
  const [judul, setJudul] = useState(m.judul);
  const [deskripsi, setDeskripsi] = useState(m.deskripsi);
  return (
    <Modal open onClose={onClose} title="Ubah modul" footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={() => done(updateModule(batch.id, m.id, { judul, deskripsi }), "Modul disimpan.") && onClose()}>Simpan</Button></>}>
      <div className="space-y-4">
        <Field label="Judul modul" required>{(p) => <Input {...p} value={judul} onChange={(e) => setJudul(e.target.value)} />}</Field>
        <Field label="Deskripsi">{(p) => <Textarea {...p} value={deskripsi} onChange={(e) => setDeskripsi(e.target.value)} className="min-h-20" />}</Field>
      </div>
    </Modal>
  );
}

// -------------------------------------------------------- Material editor

function MaterialEditor({ batch, materialId, onClose }: { batch: CourseBatch; materialId: string; onClose: () => void }) {
  const { s } = useApp();
  const mat = batch.modules.flatMap((m) => m.materials).find((x) => x.id === materialId)!;
  const [judul, setJudul] = useState(mat.judul);
  const [estimasi, setEstimasi] = useState(mat.estimasiMenit);
  const [blocks, setBlocks] = useState((mat.reading?.blocks ?? []).join("\n"));
  const [video, setVideo] = useState(mat.video);
  const [quiz, setQuiz] = useState<QuizContent | undefined>(mat.quiz);
  const [qFilter, setQFilter] = useState("semua");

  const pool = useMemo(() => s.questions.filter((q) => (q.aktif || quiz?.questionIds.includes(q.id)) && (qFilter === "semua" || q.kategori === qFilter)), [s.questions, qFilter, quiz?.questionIds]);
  const kategori = [...new Set(s.questions.map((q) => q.kategori))];

  const save = () => {
    const patch: Partial<Material> = { judul, estimasiMenit: estimasi };
    if (mat.reading) patch.reading = { ...mat.reading, blocks: blocks.split("\n").map((b) => b.trimEnd()).filter((b) => b.trim()) };
    if (video) patch.video = video;
    if (quiz) patch.quiz = quiz;
    if (done(updateMaterial(batch.id, mat.id, patch), "Materi disimpan.")) onClose();
  };
  const setQ = <K extends keyof QuizContent>(k: K, v: QuizContent[K]) => setQuiz((x) => (x ? { ...x, [k]: v } : x));
  const toggleQ = (id: string) => setQuiz((x) => (x ? { ...x, questionIds: x.questionIds.includes(id) ? x.questionIds.filter((y) => y !== id) : [...x.questionIds, id] } : x));

  return (
    <Modal open onClose={onClose} title={`${TYPE_LABEL[mat.tipe]} · ${mat.judul}`} size="xl" footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={save}>Simpan materi</Button></>}>
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
          <Field label="Judul" required>{(p) => <Input {...p} value={judul} onChange={(e) => setJudul(e.target.value)} />}</Field>
          <Field label="Estimasi (menit)">{(p) => <Input {...p} type="number" min={1} value={estimasi} onChange={(e) => setEstimasi(Number(e.target.value))} />}</Field>
        </div>

        {mat.reading && (
          <Field label="Isi bacaan" hint="Satu blok per baris · “## ” subjudul · “- ” butir · “> ” kotak catatan.">
            {(p) => <Textarea {...p} value={blocks} onChange={(e) => setBlocks(e.target.value)} className="min-h-64 text-[13.5px]" />}
          </Field>
        )}

        {video && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Sumber">
              {(p) => (
                <Select {...p} value={video.sumber} onChange={(e) => setVideo({ ...video, sumber: e.target.value as "upload" | "youtube" })}>
                  <option value="youtube">YouTube (unlisted)</option>
                  <option value="upload">Unggah (maks. 2 GB, transcode HLS)</option>
                </Select>
              )}
            </Field>
            <Field label="Durasi (detik)">{(p) => <Input {...p} type="number" min={1} value={video.durasiDetik} onChange={(e) => setVideo({ ...video, durasiDetik: Number(e.target.value) })} />}</Field>
            <Field label="Ambang selesai" hint={`${video.ambang}% durasi unik harus ditonton (50–100%).`}>
              {(p) => <input {...p} type="range" min={50} max={100} step={5} value={video.ambang} onChange={(e) => setVideo({ ...video, ambang: Number(e.target.value) })} className="h-11 accent-teal-700" />}
            </Field>
            <div className="flex items-end"><Toggle checked={video.subtitle} onChange={(subtitle) => setVideo({ ...video, subtitle })} label="Subtitle (.vtt) tersedia" /></div>
          </div>
        )}

        {quiz && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Jenis">
                {(p) => (
                  <Select {...p} value={quiz.jenis} onChange={(e) => setQ("jenis", e.target.value as QuizContent["jenis"])}>
                    <option value="pre">Pre-test (1×, tidak menentukan lulus)</option>
                    <option value="post">Post-test</option>
                    <option value="modul">Quiz modul</option>
                  </Select>
                )}
              </Field>
              <Field label="Waktu (menit)" hint="0 = tanpa batas.">{(p) => <Input {...p} type="number" min={0} value={quiz.waktuMenit} onChange={(e) => setQ("waktuMenit", Number(e.target.value))} />}</Field>
              <Field label="Maks. percobaan">{(p) => <Input {...p} type="number" min={1} disabled={quiz.jenis === "pre"} value={quiz.jenis === "pre" ? 1 : quiz.maksPercobaan} onChange={(e) => setQ("maksPercobaan", Number(e.target.value))} />}</Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Toggle checked={quiz.acakSoal} onChange={(v) => setQ("acakSoal", v)} label="Acak urutan soal" />
              <Toggle checked={quiz.acakOpsi} onChange={(v) => setQ("acakOpsi", v)} label="Acak urutan opsi" />
              <Toggle checked={quiz.tampilPembahasan} onChange={(v) => setQ("tampilPembahasan", v)} label="Tampilkan pembahasan setelah submit" />
              <Toggle checked={quiz.remedialAktif && quiz.jenis !== "pre"} disabled={quiz.jenis === "pre"} onChange={(v) => setQ("remedialAktif", v)} label="Remedial aktif" description="Jeda + buka ulang materi modul sebelum percobaan baru (BR-14)." />
            </div>
            {quiz.remedialAktif && quiz.jenis !== "pre" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Jeda remedial (jam)">{(p) => <Input {...p} type="number" min={0} value={quiz.cooldownJam} onChange={(e) => setQ("cooldownJam", Number(e.target.value))} />}</Field>
                <Field label="Siklus remedial">{(p) => <Input {...p} type="number" min={0} value={quiz.siklusRemedial} onChange={(e) => setQ("siklusRemedial", Number(e.target.value))} />}</Field>
              </div>
            )}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[13px] font-semibold text-stone-800">Soal dari bank soal <span className="font-mono text-teal-800">({quiz.questionIds.length} dipilih · bobot {s.questions.filter((q) => quiz.questionIds.includes(q.id)).reduce((t, q) => t + q.bobot, 0)})</span></p>
                <select aria-label="Filter kategori soal" value={qFilter} onChange={(e) => setQFilter(e.target.value)} className="h-8 rounded-lg border border-stone-300 bg-white px-2 text-[12.5px]">
                  <option value="semua">Semua kategori</option>
                  {kategori.map((k) => <option key={k}>{k}</option>)}
                </select>
              </div>
              <ul className="pc-scroll max-h-72 divide-y divide-stone-100 overflow-y-auto rounded-xl border border-stone-200">
                {pool.map((q) => (
                  <li key={q.id} className="px-3 py-2">
                    <Checkbox
                      checked={quiz.questionIds.includes(q.id)}
                      onChange={() => toggleQ(q.id)}
                      label={<span className="text-[13px]"><span className="line-clamp-2">{q.pertanyaan}</span><span className="font-mono text-[11.5px] text-stone-500">{q.tipe.toUpperCase()} · {q.kategori} · {q.kesulitan} · bobot {q.bobot}{!q.aktif ? " · nonaktif" : ""}</span></span>}
                    />
                  </li>
                ))}
                {pool.length === 0 && <li className="px-3 py-4 text-center text-[13px] text-stone-500">Tidak ada soal aktif di kategori ini.</li>}
              </ul>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

// -------------------------------------------------------- Batch settings

function BatchSettingsForm({ batch }: { batch: CourseBatch }) {
  const { s } = useApp();
  const [v, setV] = useState<BatchSettings>({
    label: batch.label,
    kkm: batch.kkm,
    modeUrutan: batch.modeUrutan,
    target: batch.target,
    approvalEnroll: batch.approvalEnroll,
    daftarMulai: batch.daftarMulai,
    daftarSelesai: batch.daftarSelesai,
    batasSelesai: batch.batasSelesai,
    batasHari: batch.batasHari,
    kuota: batch.kuota,
    wajibEvaluasi: batch.wajibEvaluasi,
    certTemplateId: batch.certTemplateId,
  });
  const [deadlineMode, setDeadlineMode] = useState<"tanggal" | "hari" | "tanpa">(batch.batasSelesai ? "tanggal" : batch.batasHari ? "hari" : "tanpa");
  const set = <K extends keyof BatchSettings>(k: K, val: BatchSettings[K]) => setV((x) => ({ ...x, [k]: val }));
  const save = () => {
    const patch: BatchSettings = { ...v, batasSelesai: deadlineMode === "tanggal" ? v.batasSelesai : undefined, batasHari: deadlineMode === "hari" ? v.batasHari : undefined };
    done(saveBatchSettings(batch.id, patch), "Pengaturan angkatan disimpan.");
  };
  return (
    <Card className="p-5">
      <form className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Label angkatan" required className="lg:col-span-2">{(p) => <Input {...p} value={v.label} onChange={(e) => set("label", e.target.value)} />}</Field>
        <Field label="KKM" hint="Nilai minimum kelulusan post-test.">{(p) => <Input {...p} type="number" min={0} max={100} value={v.kkm} onChange={(e) => set("kkm", Number(e.target.value))} />}</Field>
        <Field label="Mode urutan materi">
          {(p) => <Select {...p} value={v.modeUrutan} onChange={(e) => set("modeUrutan", e.target.value as BatchSettings["modeUrutan"])}><option value="berurutan">Berurutan (terkunci)</option><option value="bebas">Bebas</option></Select>}
        </Field>
        <Field label="Target peserta">
          {(p) => <Select {...p} value={v.target} onChange={(e) => set("target", e.target.value as BatchSettings["target"])}><option value="semua">Semua pengguna</option><option value="asn">Hanya ASN</option></Select>}
        </Field>
        <Field label="Kuota" hint="Kosongkan = tanpa batas.">{(p) => <Input {...p} type="number" min={1} value={v.kuota ?? ""} onChange={(e) => set("kuota", e.target.value ? Number(e.target.value) : undefined)} />}</Field>
        <Field label="Pendaftaran dibuka">{(p) => <Input {...p} type="date" value={toDateInput(v.daftarMulai)} onChange={(e) => set("daftarMulai", fromDateInput(e.target.value, false))} />}</Field>
        <Field label="Pendaftaran ditutup">{(p) => <Input {...p} type="date" value={toDateInput(v.daftarSelesai)} onChange={(e) => set("daftarSelesai", fromDateInput(e.target.value))} />}</Field>
        <Field label="Batas penyelesaian">
          {(p) => <Select {...p} value={deadlineMode} onChange={(e) => setDeadlineMode(e.target.value as typeof deadlineMode)}><option value="tanggal">Tanggal tetap</option><option value="hari">N hari sejak enroll</option><option value="tanpa">Tanpa batas</option></Select>}
        </Field>
        {deadlineMode === "tanggal" && <Field label="Tanggal batas">{(p) => <Input {...p} type="date" value={toDateInput(v.batasSelesai)} onChange={(e) => set("batasSelesai", fromDateInput(e.target.value))} />}</Field>}
        {deadlineMode === "hari" && <Field label="Jumlah hari">{(p) => <Input {...p} type="number" min={1} value={v.batasHari ?? 30} onChange={(e) => set("batasHari", Number(e.target.value))} />}</Field>}
        <Field label="Template sertifikat">
          {(p) => (
            <Select {...p} value={v.certTemplateId ?? ""} onChange={(e) => set("certTemplateId", e.target.value || undefined)}>
              <option value="">— Pilih template —</option>
              {s.templates.map((t) => <option key={t.id} value={t.id}>{t.nama}</option>)}
            </Select>
          )}
        </Field>
        <div className="space-y-3 sm:col-span-2 lg:col-span-3">
          <Toggle checked={v.approvalEnroll} onChange={(x) => set("approvalEnroll", x)} label="Enroll butuh persetujuan admin" description="Pengajuan muncul di tab Pengajuan." />
          <Toggle checked={v.wajibEvaluasi} onChange={(x) => set("wajibEvaluasi", x)} label="Wajib isi evaluasi sebelum sertifikat terbit" />
        </div>
        <div className="flex justify-end sm:col-span-2 lg:col-span-3">
          <Button type="submit">Simpan pengaturan</Button>
        </div>
      </form>
      {batchHasLearners(s, batch.id) && <p className="mt-3 text-[12.5px] text-stone-500">Perubahan KKM & batas waktu berlaku untuk peserta berjalan; perpanjangan per peserta dilakukan di tab Peserta.</p>}
    </Card>
  );
}
