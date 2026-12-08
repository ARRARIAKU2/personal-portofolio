"use client";
// F-23 Bank soal.
import { useMemo, useState } from "react";
import { LuCheck, LuPencil, LuPlus, LuTrash2, LuUpload } from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { Button } from "@/components/portofolio-c/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/portofolio-c/ui/form";
import { Modal } from "@/components/portofolio-c/ui/Modal";
import { Badge, PageHeader } from "@/components/portofolio-c/ui/primitives";
import { toast } from "@/components/portofolio-c/ui/toast";
import {
  deleteQuestion,
  importQuestions,
  parseQuestionImport,
  questionUsed,
  saveQuestion,
  setQuestionActive,
  type QuestionImportRow,
  type QuestionInput,
} from "@/stores/portofolio-c/actions-admin";
import type { Question } from "@/types/portofolio-c";
import { ConfirmDialog, done, EmptyRow, MiniSelect, SearchBox, TableCard, Td, Th } from "./ui";

const DIFF_TONE = { mudah: "emerald", sedang: "amber", sulit: "rose" } as const;
const LETTER = "ABCDE";

export function BankSoalView() {
  const { s } = useApp();
  const [q, setQ] = useState("");
  const [kategori, setKategori] = useState("semua");
  const [tipe, setTipe] = useState("semua");
  const [kesulitan, setKesulitan] = useState("semua");
  const [aktif, setAktif] = useState("semua");
  const [form, setForm] = useState<{ q?: Question } | null>(null);
  const [del, setDel] = useState<Question>();
  const [importOpen, setImportOpen] = useState(false);

  const usage = useMemo(() => {
    const m = new Map<string, number>();
    for (const b of s.batches) for (const mod of b.modules) for (const mat of mod.materials) for (const id of mat.quiz?.questionIds ?? []) m.set(id, (m.get(id) ?? 0) + 1);
    return m;
  }, [s.batches]);
  const kategoriList = useMemo(() => [...new Set(s.questions.map((x) => x.kategori))].sort(), [s.questions]);
  const rows = s.questions
    .filter((x) => kategori === "semua" || x.kategori === kategori)
    .filter((x) => tipe === "semua" || x.tipe === tipe)
    .filter((x) => kesulitan === "semua" || x.kesulitan === kesulitan)
    .filter((x) => aktif === "semua" || (aktif === "aktif") === x.aktif)
    .filter((x) => !q.trim() || x.pertanyaan.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div>
      <PageHeader
        kicker="F-23"
        title="Bank soal"
        description="Soal dipakai ulang lintas quiz. Soal yang sudah pernah dikerjakan tidak bisa dihapus — nonaktifkan saja."
        actions={
          <>
            <Button variant="secondary" onClick={() => setImportOpen(true)}><LuUpload className="size-4" /> Import</Button>
            <Button onClick={() => setForm({})}><LuPlus className="size-4" /> Soal baru</Button>
          </>
        }
      />
      <TableCard
        className="mt-5"
        toolbar={
          <>
            <SearchBox value={q} onChange={setQ} placeholder="Cari teks pertanyaan…" />
            <MiniSelect label="Kategori" value={kategori} onChange={setKategori} options={[{ value: "semua", label: "Semua kategori" }, ...kategoriList.map((k) => ({ value: k, label: k }))]} />
            <MiniSelect label="Tipe" value={tipe} onChange={setTipe} options={[{ value: "semua", label: "Semua tipe" }, { value: "pg", label: "Pilihan ganda" }, { value: "bs", label: "Benar/Salah" }]} />
            <MiniSelect label="Kesulitan" value={kesulitan} onChange={setKesulitan} options={[{ value: "semua", label: "Semua tingkat" }, { value: "mudah", label: "Mudah" }, { value: "sedang", label: "Sedang" }, { value: "sulit", label: "Sulit" }]} />
            <MiniSelect label="Status" value={aktif} onChange={setAktif} options={[{ value: "semua", label: "Aktif & nonaktif" }, { value: "aktif", label: "Aktif" }, { value: "nonaktif", label: "Nonaktif" }]} />
          </>
        }
        footer={<span className="font-mono">{rows.length} soal</span>}
      >
        <thead><tr><Th>Pertanyaan</Th><Th>Tipe</Th><Th>Kategori</Th><Th>Kesulitan</Th><Th className="text-right">Bobot</Th><Th className="text-right">Dipakai</Th><Th>Status</Th><Th className="text-right">Aksi</Th></tr></thead>
        <tbody>
          {rows.length === 0 && <EmptyRow cols={8} />}
          {rows.map((x) => {
            const used = questionUsed(s, x.id);
            return (
              <tr key={x.id} className={x.aktif ? "" : "opacity-60"}>
                <Td><p className="line-clamp-2 max-w-[420px] text-stone-900">{x.pertanyaan}</p><p className="text-[12px] text-stone-500">Kunci: <span className="font-mono font-semibold">{LETTER[x.kunci]}</span> · {x.opsi[x.kunci]}</p></Td>
                <Td className="font-mono text-[12.5px] uppercase">{x.tipe}</Td>
                <Td className="whitespace-nowrap">{x.kategori}</Td>
                <Td><Badge tone={DIFF_TONE[x.kesulitan]}>{x.kesulitan}</Badge></Td>
                <Td className="text-right font-mono">{x.bobot}</Td>
                <Td className="text-right font-mono">{usage.get(x.id) ?? 0} quiz</Td>
                <Td><Badge tone={x.aktif ? "emerald" : "neutral"} dot>{x.aktif ? "Aktif" : "Nonaktif"}</Badge></Td>
                <Td className="whitespace-nowrap text-right">
                  <Button size="sm" variant="ghost" onClick={() => done(setQuestionActive(x.id, !x.aktif), x.aktif ? "Soal dinonaktifkan." : "Soal diaktifkan.")}>{x.aktif ? "Nonaktifkan" : "Aktifkan"}</Button>
                  <Button size="sm" variant="ghost" onClick={() => setForm({ q: x })} aria-label="Ubah soal"><LuPencil className="size-3.5" /></Button>
                  <Button size="sm" variant="ghost" className="text-rose-600" disabled={used} title={used ? "Sudah dipakai di percobaan — nonaktifkan saja" : "Hapus"} onClick={() => setDel(x)} aria-label="Hapus soal"><LuTrash2 className="size-3.5" /></Button>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </TableCard>

      {form && <QuestionForm question={form.q} kategoriList={kategoriList} onClose={() => setForm(null)} />}
      <ImportQuestions open={importOpen} onClose={() => setImportOpen(false)} />
      <ConfirmDialog open={!!del} onClose={() => setDel(undefined)} title="Hapus soal" danger confirmLabel="Hapus" description="Soal dihapus dari bank dan dari semua quiz yang memakainya." onConfirm={() => done(deleteQuestion(del!.id), "Soal dihapus.")} />
    </div>
  );
}

function QuestionForm({ question, kategoriList, onClose }: { question?: Question; kategoriList: string[]; onClose: () => void }) {
  const { s } = useApp();
  const [v, setV] = useState<QuestionInput>({
    id: question?.id,
    tipe: question?.tipe ?? "pg",
    pertanyaan: question?.pertanyaan ?? "",
    opsi: question?.opsi ?? ["", "", "", ""],
    kunci: question?.kunci ?? 0,
    bobot: question?.bobot ?? 1,
    kategori: question?.kategori ?? kategoriList[0] ?? "",
    kesulitan: question?.kesulitan ?? "sedang",
    pembahasan: question?.pembahasan ?? "",
  });
  const used = !!question && questionUsed(s, question.id);
  const keyChanged = !!question && v.kunci !== question.kunci;
  const setTipe = (tipe: "pg" | "bs") => setV((x) => ({ ...x, tipe, opsi: tipe === "bs" ? ["Benar", "Salah"] : x.opsi.length === 2 ? ["", "", "", ""] : x.opsi, kunci: 0 }));
  return (
    <Modal open onClose={onClose} title={question ? "Ubah soal" : "Soal baru"} size="lg" footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={() => done(saveQuestion({ ...v, pembahasan: v.pembahasan || undefined }), "Soal disimpan.") && onClose()}>Simpan</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Tipe">{(p) => <Select {...p} value={v.tipe} onChange={(e) => setTipe(e.target.value as "pg" | "bs")}><option value="pg">Pilihan ganda</option><option value="bs">Benar/Salah</option></Select>}</Field>
          <Field label="Kesulitan">{(p) => <Select {...p} value={v.kesulitan} onChange={(e) => setV({ ...v, kesulitan: e.target.value as QuestionInput["kesulitan"] })}><option value="mudah">Mudah</option><option value="sedang">Sedang</option><option value="sulit">Sulit</option></Select>}</Field>
          <Field label="Bobot" hint="1–10">{(p) => <Input {...p} type="number" min={1} max={10} value={v.bobot} onChange={(e) => setV({ ...v, bobot: Number(e.target.value) })} />}</Field>
        </div>
        <Field label="Kategori" required hint="Pilih yang ada atau ketik baru.">
          {(p) => (
            <>
              <Input {...p} list="kategori-soal" value={v.kategori} onChange={(e) => setV({ ...v, kategori: e.target.value })} />
              <datalist id="kategori-soal">{kategoriList.map((k) => <option key={k} value={k} />)}</datalist>
            </>
          )}
        </Field>
        <Field label="Pertanyaan" required>{(p) => <Textarea {...p} value={v.pertanyaan} onChange={(e) => setV({ ...v, pertanyaan: e.target.value })} className="min-h-20" />}</Field>
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold text-stone-800">Opsi & kunci jawaban</legend>
          <ul className="space-y-2">
            {v.opsi.map((o, i) => (
              <li key={i} className="flex items-center gap-2">
                <label className={`grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg border font-mono text-[13px] font-semibold ${v.kunci === i ? "border-teal-700 bg-teal-700 text-white" : "border-stone-300 text-stone-600"}`}>
                  <input type="radio" name="kunci" className="sr-only" checked={v.kunci === i} onChange={() => setV({ ...v, kunci: i })} aria-label={`Kunci ${LETTER[i]}`} />
                  {v.kunci === i ? <LuCheck className="size-4" /> : LETTER[i]}
                </label>
                <Input value={o} disabled={v.tipe === "bs"} aria-label={`Opsi ${LETTER[i]}`} onChange={(e) => setV({ ...v, opsi: v.opsi.map((x, j) => (j === i ? e.target.value : x)) })} className="h-10" />
                {v.tipe === "pg" && v.opsi.length > 2 && (
                  <Button size="icon" variant="ghost" aria-label={`Hapus opsi ${LETTER[i]}`} onClick={() => setV({ ...v, opsi: v.opsi.filter((_, j) => j !== i), kunci: v.kunci === i ? 0 : v.kunci > i ? v.kunci - 1 : v.kunci })}><LuTrash2 className="size-3.5" /></Button>
                )}
              </li>
            ))}
          </ul>
          {v.tipe === "pg" && v.opsi.length < 5 && <Button size="sm" variant="ghost" className="mt-2" onClick={() => setV({ ...v, opsi: [...v.opsi, ""] })}><LuPlus className="size-3.5" /> Tambah opsi</Button>}
        </fieldset>
        {used && keyChanged && <p className="rounded-lg bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900">Soal ini sudah dikerjakan peserta. Mengubah kunci tidak menghitung ulang nilai lama — perubahan tercatat di audit log.</p>}
        <Field label="Pembahasan">{(p) => <Textarea {...p} value={v.pembahasan ?? ""} onChange={(e) => setV({ ...v, pembahasan: e.target.value })} className="min-h-16" />}</Field>
      </div>
    </Modal>
  );
}

const SAMPLE = `tipe;pertanyaan;opsi_a;opsi_b;opsi_c;opsi_d;opsi_e;kunci;bobot;kategori;kesulitan;pembahasan
pg;Apa kepanjangan SPBE?;Sistem Pemerintahan Berbasis Elektronik;Sistem Pelayanan Birokrasi Elektronik;Standar Pemerintahan Berbasis E-gov;Sistem Pengawasan Berbasis Elektronik;;a;2;Literasi Digital;mudah;Lihat Perpres 95/2018.
bs;Kata sandi boleh dibagikan ke rekan satu bidang.;;;;;;b;1;Keamanan Informasi;mudah;`;

function ImportQuestions({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [text, setText] = useState("");
  const [rows, setRows] = useState<QuestionImportRow[] | null>(null);
  const valid = rows?.filter((r) => !r.errors.length).length ?? 0;
  const close = () => { setText(""); setRows(null); onClose(); };
  return (
    <Modal
      open={open}
      onClose={close}
      title="Import soal"
      description="Tempel dari template Excel (pemisah ; atau tab). Dry-run dulu: baris bermasalah tidak diimpor."
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={close}>Batal</Button>
          {rows ? (
            <Button disabled={!valid} onClick={() => { const r = importQuestions(rows); if (r.ok) { toast(`${r.count} soal diimpor.`, "success"); close(); } else toast(r.error, "error"); }}>Impor {valid} soal valid</Button>
          ) : (
            <Button disabled={!text.trim()} onClick={() => setRows(parseQuestionImport(text))}>Cek (dry-run)</Button>
          )}
        </>
      }
    >
      {!rows ? (
        <div className="space-y-3">
          <Field label="Data soal" hint="tipe; pertanyaan; opsi_a … opsi_e; kunci (a–e); bobot; kategori; kesulitan; pembahasan">
            {(p) => <Textarea {...p} value={text} onChange={(e) => setText(e.target.value)} className="min-h-48 font-mono text-[12px]" placeholder={SAMPLE} />}
          </Field>
          <Button size="sm" variant="ghost" onClick={() => setText(SAMPLE)}>Isi contoh</Button>
        </div>
      ) : (
        <div>
          <p className="mb-3 text-[13px]"><span className="font-mono font-semibold text-emerald-700">{valid}</span> valid · <span className="font-mono font-semibold text-rose-600">{rows.length - valid}</span> bermasalah <button type="button" className="ml-3 text-teal-800 underline" onClick={() => setRows(null)}>Ubah data</button></p>
          <ul className="pc-scroll max-h-[50vh] divide-y divide-stone-100 overflow-y-auto rounded-xl border border-stone-200 text-[13px]">
            {rows.map((r) => (
              <li key={r.line} className={`px-3 py-2 ${r.errors.length ? "bg-rose-50/60" : ""}`}>
                <span className="font-mono text-stone-400">#{r.line}</span> {r.q?.pertanyaan || <span className="text-stone-400">(kosong)</span>}
                <span className={`block text-[12px] ${r.errors.length ? "text-rose-700" : "text-emerald-700"}`}>{r.errors.join(" · ") || `OK · ${r.q?.kategori} · kunci ${LETTER[r.q?.kunci ?? 0]}`}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  );
}
