"use client";
// F-20 Manajemen konten profil instansi.
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { LuArrowDown, LuArrowUp, LuEye, LuImage, LuMail, LuPencil, LuPlus, LuTrash2 } from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { Button } from "@/components/portofolio-c/ui/Button";
import { Checkbox, Field, Input, Segmented, Select, Textarea, Toggle } from "@/components/portofolio-c/ui/form";
import { Modal } from "@/components/portofolio-c/ui/Modal";
import { CoverArt } from "@/components/portofolio-c/ui/art";
import { Badge, Callout, Card, EmptyState, PageHeader } from "@/components/portofolio-c/ui/primitives";
import { RichBlocks } from "@/components/portofolio-c/ui/RichBlocks";
import { fmtDate, fmtDateTime, fmtShortDate, relativeTime } from "@/lib/portofolio-c/format";
import { slugify } from "@/lib/portofolio-c/rules";
import {
  deleteAlbum,
  deleteBanner,
  deleteNews,
  deleteOfficial,
  moveBanner,
  replyMessage,
  saveAlbum,
  saveBanner,
  saveNews,
  saveOfficial,
  savePage,
  setNewsStatus,
  updateMessage,
  type NewsInput,
} from "@/stores/portofolio-c/actions-admin";
import { BASE } from "@/stores/portofolio-c/selectors";
import type { Album, Banner, ContactMessage, ContentStatus, News, Official, Page } from "@/types/portofolio-c";
import { ConfirmDialog, done, EmptyRow, fromLocalInput, MiniSelect, SearchBox, StatusBadge, TableCard, Td, Th, toLocalInput } from "./ui";

type Tab = "halaman" | "berita" | "banner" | "pejabat" | "galeri" | "pesan";
const TABS: Tab[] = ["halaman", "berita", "banner", "pejabat", "galeri", "pesan"];
const TAB_LABEL: Record<Tab, string> = { halaman: "Halaman statis", berita: "Berita", banner: "Banner", pejabat: "Pejabat", galeri: "Galeri", pesan: "Pesan kontak" };

const toLines = (blocks: string[]) => blocks.join("\n");
const fromLines = (t: string) => t.split("\n").map((x) => x.trimEnd()).filter((x) => x.trim());

export function KontenView() {
  const { s } = useApp();
  const params = useSearchParams();
  const initial = params.get("tab") as Tab | null;
  const [tab, setTab] = useState<Tab>(initial && TABS.includes(initial) ? initial : "halaman");
  const unread = s.messages.filter((m) => m.status === "baru").length;
  return (
    <div>
      <PageHeader kicker="F-20" title="Konten profil instansi" description="Halaman statis, berita & pengumuman, banner beranda, pejabat, galeri, dan kotak masuk pesan kontak." />
      <div className="pc-scroll -mx-1 mt-5 overflow-x-auto px-1 pb-1">
        <Segmented<Tab>
          value={tab}
          onChange={setTab}
          options={TABS.map((t) => ({ value: t, label: TAB_LABEL[t], count: t === "pesan" && unread ? unread : undefined }))}
        />
      </div>
      <div className="mt-5">
        {tab === "halaman" && <PagesTab />}
        {tab === "berita" && <NewsTab />}
        {tab === "banner" && <BannerTab />}
        {tab === "pejabat" && <OfficialsTab />}
        {tab === "galeri" && <GalleryTab />}
        {tab === "pesan" && <MessagesTab />}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Pages

function PagesTab() {
  const { s } = useApp();
  const [edit, setEdit] = useState<Page>();
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        {s.pages.map((p) => (
          <Card key={p.slug} className="flex items-start justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="font-semibold text-stone-900">{p.judul}</p>
              <p className="font-mono text-[12px] text-stone-500">/tentang/{p.slug}</p>
              <p className="mt-1 text-[12.5px] text-stone-500">Diubah {relativeTime(p.updatedAt)}</p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <StatusBadge status={p.status} />
              <Button size="sm" variant="secondary" onClick={() => setEdit(p)}><LuPencil className="size-3.5" /> Ubah</Button>
            </div>
          </Card>
        ))}
      </div>
      {edit && <PageEditor page={edit} onClose={() => setEdit(undefined)} />}
    </>
  );
}

function PageEditor({ page, onClose }: { page: Page; onClose: () => void }) {
  const [judul, setJudul] = useState(page.judul);
  const [konten, setKonten] = useState(toLines(page.konten));
  const [meta, setMeta] = useState(page.metaDescription);
  const [preview, setPreview] = useState(false);
  const save = (status: ContentStatus) => {
    if (done(savePage(page.slug, { judul, konten: fromLines(konten), metaDescription: meta, status }), status === "published" ? "Halaman diterbitkan." : "Draf disimpan.")) onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={`Ubah halaman · ${page.judul}`}
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={() => setPreview((x) => !x)}><LuEye className="size-4" /> {preview ? "Editor" : "Pratinjau"}</Button>
          <Button variant="secondary" onClick={() => save("draft")}>Simpan draf</Button>
          <Button onClick={() => save("published")}>Terbitkan</Button>
        </>
      }
    >
      {preview ? (
        <div className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="mb-3 text-xl font-semibold">{judul}</h2>
          <RichBlocks blocks={fromLines(konten)} />
        </div>
      ) : (
        <div className="space-y-4">
          <Field label="Judul" required>{(p) => <Input {...p} value={judul} onChange={(e) => setJudul(e.target.value)} />}</Field>
          <Field label="Konten" hint="Satu paragraf per baris. Awali “## ” untuk subjudul, “- ” untuk butir daftar.">
            {(p) => <Textarea {...p} value={konten} onChange={(e) => setKonten(e.target.value)} className="min-h-64 text-[13.5px]" />}
          </Field>
          <Field label="Meta description" hint={`${meta.length}/160 karakter · untuk mesin pencari`}>
            {(p) => <Input {...p} value={meta} maxLength={160} onChange={(e) => setMeta(e.target.value)} />}
          </Field>
        </div>
      )}
    </Modal>
  );
}

// ------------------------------------------------------------------- News

function NewsTab() {
  const { s } = useApp();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("semua");
  const [kategori, setKategori] = useState("semua");
  const [edit, setEdit] = useState<{ n?: News } | null>(null);
  const [del, setDel] = useState<News>();
  const rows = useMemo(
    () =>
      s.news
        .filter((n) => status === "semua" || n.status === status)
        .filter((n) => kategori === "semua" || n.kategori === kategori)
        .filter((n) => !q.trim() || n.judul.toLowerCase().includes(q.trim().toLowerCase())),
    [s.news, q, status, kategori],
  );
  return (
    <>
      <TableCard
        toolbar={
          <>
            <SearchBox value={q} onChange={setQ} placeholder="Cari judul berita…" />
            <MiniSelect label="Status" value={status} onChange={setStatus} options={[{ value: "semua", label: "Semua status" }, { value: "draft", label: "Draf" }, { value: "scheduled", label: "Terjadwal" }, { value: "published", label: "Tayang" }, { value: "archived", label: "Arsip" }]} />
            <MiniSelect label="Kategori" value={kategori} onChange={setKategori} options={[{ value: "semua", label: "Semua kategori" }, ...s.settings.masterData.kategoriBerita.map((k) => ({ value: k, label: k }))]} />
            <Button size="sm" onClick={() => setEdit({})}><LuPlus className="size-4" /> Tulis berita</Button>
          </>
        }
        footer={<span className="font-mono">{rows.length} berita</span>}
      >
        <thead>
          <tr><Th>Judul</Th><Th>Kategori</Th><Th>Status</Th><Th>Tayang</Th><Th className="text-right">Aksi</Th></tr>
        </thead>
        <tbody>
          {rows.length === 0 && <EmptyRow cols={5} />}
          {rows.map((n) => (
            <tr key={n.id}>
              <Td><p className="max-w-[340px] truncate font-semibold text-stone-900">{n.judul}</p><p className="font-mono text-[11.5px] text-stone-400">/berita/{n.slug}</p></Td>
              <Td><Badge tone={n.kategori === "Pengumuman" ? "amber" : n.kategori === "Agenda" ? "sky" : "teal"}>{n.kategori}</Badge></Td>
              <Td><StatusBadge status={n.status} /></Td>
              <Td className="whitespace-nowrap text-[12.5px] text-stone-500">{n.status === "scheduled" ? fmtDateTime(n.scheduledAt) : n.publishedAt ? fmtShortDate(n.publishedAt) : "—"}</Td>
              <Td className="whitespace-nowrap text-right">
                {n.status === "published" ? (
                  <Button size="sm" variant="ghost" onClick={() => done(setNewsStatus(n.id, "archived"), "Berita diarsipkan.")}>Arsipkan</Button>
                ) : (
                  <Button size="sm" variant="ghost" onClick={() => done(setNewsStatus(n.id, "published"), "Berita tayang.")}>Terbitkan</Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => setEdit({ n })} aria-label={`Ubah ${n.judul}`}><LuPencil className="size-3.5" /></Button>
                <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => setDel(n)} aria-label={`Hapus ${n.judul}`}><LuTrash2 className="size-3.5" /></Button>
              </Td>
            </tr>
          ))}
        </tbody>
      </TableCard>
      {edit && <NewsEditor news={edit.n} onClose={() => setEdit(null)} />}
      <ConfirmDialog open={!!del} onClose={() => setDel(undefined)} title="Hapus berita" danger confirmLabel="Hapus" description={`“${del?.judul}” akan dihapus permanen. Pertimbangkan mengarsipkan agar tautan lama tetap hidup.`} onConfirm={() => done(deleteNews(del!.id), "Berita dihapus.")} />
    </>
  );
}

function NewsEditor({ news, onClose }: { news?: News; onClose: () => void }) {
  const { s } = useApp();
  const [v, setV] = useState<NewsInput>({
    id: news?.id,
    slug: news?.slug ?? "",
    judul: news?.judul ?? "",
    kategori: news?.kategori ?? "Berita",
    ringkasan: news?.ringkasan ?? "",
    konten: news?.konten ?? [],
    tags: news?.tags ?? [],
    status: news?.status ?? "draft",
    scheduledAt: news?.scheduledAt,
    hue: news?.hue ?? 170,
  });
  const [body, setBody] = useState(toLines(v.konten));
  const [tags, setTags] = useState(v.tags.join(", "));
  const [preview, setPreview] = useState(false);
  const set = <K extends keyof NewsInput>(k: K, val: NewsInput[K]) => setV((x) => ({ ...x, [k]: val }));
  const save = () => {
    const r = saveNews({ ...v, slug: v.slug || slugify(v.judul), konten: fromLines(body), tags: tags.split(",").map((t) => t.trim()).filter(Boolean) });
    if (done(r, v.status === "published" ? "Berita tayang." : v.status === "scheduled" ? "Berita dijadwalkan." : "Berita disimpan.")) onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={news ? "Ubah berita" : "Tulis berita"}
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={() => setPreview((x) => !x)}><LuEye className="size-4" /> {preview ? "Editor" : "Pratinjau"}</Button>
          <Button onClick={save}>Simpan</Button>
        </>
      }
    >
      {preview ? (
        <article className="overflow-hidden rounded-xl border border-stone-200 bg-white">
          <CoverArt hue={v.hue} seed={v.judul || "x"} variant="news" className="aspect-[3/1]" />
          <div className="p-5">
            <Badge tone="teal">{v.kategori}</Badge>
            <h2 className="mt-2 text-xl font-semibold">{v.judul || "Judul berita"}</h2>
            <p className="mt-1 text-stone-500">{v.ringkasan}</p>
            <RichBlocks blocks={fromLines(body)} className="mt-4" />
          </div>
        </article>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Judul" required className="sm:col-span-2">{(p) => <Input {...p} value={v.judul} onChange={(e) => set("judul", e.target.value)} />}</Field>
          <Field label="Slug URL" hint={`/berita/${v.slug || slugify(v.judul) || "…"}`}>{(p) => <Input {...p} className="font-mono text-[13px]" value={v.slug} placeholder={slugify(v.judul)} onChange={(e) => set("slug", slugify(e.target.value))} />}</Field>
          <Field label="Kategori">
            {(p) => (
              <Select {...p} value={v.kategori} onChange={(e) => set("kategori", e.target.value as News["kategori"])}>
                {(["Berita", "Pengumuman", "Agenda"] as const).map((k) => <option key={k}>{k}</option>)}
              </Select>
            )}
          </Field>
          <Field label="Ringkasan" className="sm:col-span-2" hint="Tampil di kartu & meta description.">{(p) => <Textarea {...p} value={v.ringkasan} onChange={(e) => set("ringkasan", e.target.value)} className="min-h-16" />}</Field>
          <Field label="Isi" className="sm:col-span-2" hint="Satu paragraf per baris · “## ” subjudul · “- ” butir.">{(p) => <Textarea {...p} value={body} onChange={(e) => setBody(e.target.value)} className="min-h-48" />}</Field>
          <Field label="Tag" hint="Pisahkan dengan koma.">{(p) => <Input {...p} value={tags} onChange={(e) => setTags(e.target.value)} />}</Field>
          <Field label="Warna sampul" hint={`Hue ${v.hue}`}>{(p) => <input {...p} type="range" min={0} max={359} value={v.hue} onChange={(e) => set("hue", Number(e.target.value))} className="h-11 accent-teal-700" />}</Field>
          <Field label="Status">
            {(p) => (
              <Select {...p} value={v.status} onChange={(e) => set("status", e.target.value as ContentStatus)}>
                <option value="draft">Draf</option>
                <option value="scheduled">Terjadwal</option>
                <option value="published">Tayang sekarang</option>
                <option value="archived">Arsip</option>
              </Select>
            )}
          </Field>
          {v.status === "scheduled" && (
            <Field label="Tayang pada (WIB)" required>{(p) => <Input {...p} type="datetime-local" value={toLocalInput(v.scheduledAt)} onChange={(e) => set("scheduledAt", fromLocalInput(e.target.value))} />}</Field>
          )}
          {s.settings.masterData.kategoriBerita.length > 3 && <p className="text-[12px] text-stone-400 sm:col-span-2">Kategori tambahan di master data ditampilkan sebagai tag.</p>}
        </div>
      )}
    </Modal>
  );
}

// ----------------------------------------------------------------- Banner

function BannerTab() {
  const { s } = useApp();
  const [edit, setEdit] = useState<{ b?: Banner } | null>(null);
  const [del, setDel] = useState<Banner>();
  const list = [...s.banners].sort((a, b) => a.urutan - b.urutan);
  const active = list.filter((b) => b.aktif).length;
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] text-stone-500"><span className="font-mono font-semibold text-stone-800">{active}/5</span> banner aktif di beranda</p>
        <Button size="sm" onClick={() => setEdit({})}><LuPlus className="size-4" /> Tambah banner</Button>
      </div>
      <ul className="space-y-2">
        {list.map((b, i) => (
          <Card as="li" key={b.id} className="flex flex-wrap items-center gap-3 p-3">
            <div className="flex flex-col">
              <button type="button" disabled={i === 0} onClick={() => done(moveBanner(b.id, -1), "Urutan diperbarui.")} className="rounded p-1 text-stone-500 hover:bg-stone-100 disabled:opacity-30" aria-label="Naikkan"><LuArrowUp className="size-4" /></button>
              <button type="button" disabled={i === list.length - 1} onClick={() => done(moveBanner(b.id, 1), "Urutan diperbarui.")} className="rounded p-1 text-stone-500 hover:bg-stone-100 disabled:opacity-30" aria-label="Turunkan"><LuArrowDown className="size-4" /></button>
            </div>
            <CoverArt hue={b.hue} seed={b.id} className="h-14 w-24 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{b.judul}</p>
              <p className="truncate text-[12.5px] text-stone-500">{b.subjudul} · <span className="font-mono">{b.link}</span></p>
            </div>
            <Badge tone={b.aktif ? "emerald" : "neutral"} dot>{b.aktif ? "Aktif" : "Nonaktif"}</Badge>
            <Button size="sm" variant="ghost" onClick={() => setEdit({ b })} aria-label={`Ubah ${b.judul}`}><LuPencil className="size-3.5" /></Button>
            <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => setDel(b)} aria-label={`Hapus ${b.judul}`}><LuTrash2 className="size-3.5" /></Button>
          </Card>
        ))}
      </ul>
      {edit && <BannerForm banner={edit.b} onClose={() => setEdit(null)} />}
      <ConfirmDialog open={!!del} onClose={() => setDel(undefined)} title="Hapus banner" danger confirmLabel="Hapus" description={`Banner “${del?.judul}” dihapus dari beranda.`} onConfirm={() => done(deleteBanner(del!.id), "Banner dihapus.")} />
    </>
  );
}

function BannerForm({ banner, onClose }: { banner?: Banner; onClose: () => void }) {
  const [v, setV] = useState({ id: banner?.id, judul: banner?.judul ?? "", subjudul: banner?.subjudul ?? "", ctaTeks: banner?.ctaTeks ?? "Selengkapnya", link: banner?.link ?? `${BASE}/pelatihan`, aktif: banner?.aktif ?? true, hue: banner?.hue ?? 175 });
  return (
    <Modal open onClose={onClose} title={banner ? "Ubah banner" : "Tambah banner"} footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={() => done(saveBanner(v), "Banner disimpan.") && onClose()}>Simpan</Button></>}>
      <div className="space-y-4">
        <CoverArt hue={v.hue} seed={v.id ?? v.judul} label={v.judul} className="aspect-[3/1] rounded-xl" />
        <Field label="Judul" required>{(p) => <Input {...p} value={v.judul} onChange={(e) => setV({ ...v, judul: e.target.value })} />}</Field>
        <Field label="Subjudul">{(p) => <Input {...p} value={v.subjudul} onChange={(e) => setV({ ...v, subjudul: e.target.value })} />}</Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Teks tombol">{(p) => <Input {...p} value={v.ctaTeks} onChange={(e) => setV({ ...v, ctaTeks: e.target.value })} />}</Field>
          <Field label="Tautan">{(p) => <Input {...p} className="font-mono text-[13px]" value={v.link} onChange={(e) => setV({ ...v, link: e.target.value })} />}</Field>
        </div>
        <Field label="Warna" hint={`Hue ${v.hue}`}>{(p) => <input {...p} type="range" min={0} max={359} value={v.hue} onChange={(e) => setV({ ...v, hue: Number(e.target.value) })} className="accent-teal-700" />}</Field>
        <Toggle checked={v.aktif} onChange={(aktif) => setV({ ...v, aktif })} label="Tampilkan di beranda" description="Maksimal 5 banner aktif." />
      </div>
    </Modal>
  );
}

// -------------------------------------------------------------- Officials

function OfficialsTab() {
  const { s } = useApp();
  const [edit, setEdit] = useState<{ o?: Official } | null>(null);
  const [del, setDel] = useState<Official>();
  const list = [...s.officials].sort((a, b) => a.urutan - b.urutan);
  const nameOf = (id?: string) => s.officials.find((o) => o.id === id)?.jabatan ?? "—";
  return (
    <>
      <TableCard toolbar={<><p className="flex-1 text-[13px] text-stone-500">Bagan struktur di halaman publik dibentuk dari kolom “Atasan”.</p><Button size="sm" onClick={() => setEdit({})}><LuPlus className="size-4" /> Tambah pejabat</Button></>}>
        <thead><tr><Th>#</Th><Th>Nama</Th><Th>NIP</Th><Th>Jabatan</Th><Th>Atasan</Th><Th className="text-right">Aksi</Th></tr></thead>
        <tbody>
          {list.length === 0 && <EmptyRow cols={6} />}
          {list.map((o) => (
            <tr key={o.id}>
              <Td className="font-mono">{o.urutan}</Td>
              <Td className="font-semibold text-stone-900">{o.nama}</Td>
              <Td className="font-mono text-[12.5px]">{o.nip}</Td>
              <Td>{o.jabatan}</Td>
              <Td className="text-stone-500">{nameOf(o.parentId)}</Td>
              <Td className="whitespace-nowrap text-right">
                <Button size="sm" variant="ghost" onClick={() => setEdit({ o })} aria-label={`Ubah ${o.nama}`}><LuPencil className="size-3.5" /></Button>
                <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => setDel(o)} aria-label={`Hapus ${o.nama}`}><LuTrash2 className="size-3.5" /></Button>
              </Td>
            </tr>
          ))}
        </tbody>
      </TableCard>
      {edit && <OfficialForm official={edit.o} onClose={() => setEdit(null)} />}
      <ConfirmDialog open={!!del} onClose={() => setDel(undefined)} title="Hapus pejabat" danger confirmLabel="Hapus" description={`${del?.nama} dihapus. Bawahan langsung dipindah ke atasannya.`} onConfirm={() => done(deleteOfficial(del!.id), "Pejabat dihapus.")} />
    </>
  );
}

function OfficialForm({ official, onClose }: { official?: Official; onClose: () => void }) {
  const { s } = useApp();
  const [v, setV] = useState({ id: official?.id, nama: official?.nama ?? "", nip: official?.nip ?? "", jabatan: official?.jabatan ?? "", urutan: official?.urutan ?? s.officials.length + 1, parentId: official?.parentId });
  return (
    <Modal open onClose={onClose} title={official ? "Ubah pejabat" : "Tambah pejabat"} footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={() => done(saveOfficial(v), "Data pejabat disimpan.") && onClose()}>Simpan</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama & gelar" required className="sm:col-span-2">{(p) => <Input {...p} value={v.nama} onChange={(e) => setV({ ...v, nama: e.target.value })} />}</Field>
        <Field label="NIP" required hint="18 digit.">{(p) => <Input {...p} className="font-mono" inputMode="numeric" value={v.nip} onChange={(e) => setV({ ...v, nip: e.target.value.replace(/\D/g, "").slice(0, 18) })} />}</Field>
        <Field label="Urutan">{(p) => <Input {...p} type="number" min={1} value={v.urutan} onChange={(e) => setV({ ...v, urutan: Number(e.target.value) })} />}</Field>
        <Field label="Jabatan" required className="sm:col-span-2">{(p) => <Input {...p} value={v.jabatan} onChange={(e) => setV({ ...v, jabatan: e.target.value })} />}</Field>
        <Field label="Atasan langsung" className="sm:col-span-2">
          {(p) => (
            <Select {...p} value={v.parentId ?? ""} onChange={(e) => setV({ ...v, parentId: e.target.value || undefined })}>
              <option value="">— Puncak struktur —</option>
              {s.officials.filter((o) => o.id !== v.id).map((o) => <option key={o.id} value={o.id}>{o.jabatan}</option>)}
            </Select>
          )}
        </Field>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------- Gallery

function GalleryTab() {
  const { s } = useApp();
  const [edit, setEdit] = useState<{ a?: Album } | null>(null);
  const [del, setDel] = useState<Album>();
  return (
    <>
      <div className="mb-3 flex justify-end"><Button size="sm" onClick={() => setEdit({})}><LuPlus className="size-4" /> Album baru</Button></div>
      {s.albums.length === 0 ? <EmptyState icon={<LuImage />} title="Belum ada album" /> : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {s.albums.map((a) => (
            <Card as="li" key={a.id} className="overflow-hidden">
              <CoverArt hue={a.hue} seed={a.id} className="aspect-video" />
              <div className="flex items-start justify-between gap-2 p-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{a.nama}</p>
                  <p className="text-[12.5px] text-stone-500">{fmtDate(a.tanggal)} · <span className="font-mono">{a.foto}</span> foto · <span className="font-mono">{a.video}</span> video</p>
                </div>
                <span className="flex">
                  <Button size="sm" variant="ghost" onClick={() => setEdit({ a })} aria-label={`Ubah ${a.nama}`}><LuPencil className="size-3.5" /></Button>
                  <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => setDel(a)} aria-label={`Hapus ${a.nama}`}><LuTrash2 className="size-3.5" /></Button>
                </span>
              </div>
            </Card>
          ))}
        </ul>
      )}
      {edit && <AlbumForm album={edit.a} onClose={() => setEdit(null)} />}
      <ConfirmDialog open={!!del} onClose={() => setDel(undefined)} title="Hapus album" danger confirmLabel="Hapus" description={`Album “${del?.nama}” beserta isinya dihapus.`} onConfirm={() => done(deleteAlbum(del!.id), "Album dihapus.")} />
    </>
  );
}

function AlbumForm({ album, onClose }: { album?: Album; onClose: () => void }) {
  const [v, setV] = useState({ id: album?.id, nama: album?.nama ?? "", tanggal: album?.tanggal ?? new Date().toISOString(), foto: album?.foto ?? 0, video: album?.video ?? 0, hue: album?.hue ?? 30 });
  const [files, setFiles] = useState(0);
  return (
    <Modal open onClose={onClose} title={album ? "Ubah album" : "Album baru"} footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={() => done(saveAlbum({ ...v, foto: v.foto + files }), "Album disimpan.") && onClose()}>Simpan</Button></>}>
      <div className="space-y-4">
        <Field label="Nama album" required>{(p) => <Input {...p} value={v.nama} onChange={(e) => setV({ ...v, nama: e.target.value })} />}</Field>
        <Field label="Tanggal kegiatan">{(p) => <Input {...p} type="date" value={v.tanggal.slice(0, 10)} onChange={(e) => setV({ ...v, tanggal: new Date(`${e.target.value}T09:00:00+07:00`).toISOString() })} />}</Field>
        <Field label="Unggah foto" hint="JPG/PNG/WebP maks. 5 MB per file — dikompresi otomatis. (Demo: hanya menghitung jumlah file.)">
          {(p) => <input {...p} type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => setFiles(Array.from(e.target.files ?? []).filter((f) => f.size <= 5 * 1024 * 1024).length)} className="text-[13px]" />}
        </Field>
        <Field label="Jumlah video (embed YouTube)">{(p) => <Input {...p} type="number" min={0} value={v.video} onChange={(e) => setV({ ...v, video: Number(e.target.value) })} />}</Field>
      </div>
    </Modal>
  );
}

// --------------------------------------------------------------- Messages

const MSG_STATUS = { baru: { label: "Baru", tone: "amber" as const }, dibaca: { label: "Dibaca", tone: "sky" as const }, dibalas: { label: "Dibalas", tone: "emerald" as const } };

function MessagesTab() {
  const { s } = useApp();
  const [status, setStatus] = useState("semua");
  const [subjek, setSubjek] = useState("semua");
  const [open, setOpen] = useState<ContactMessage>();
  const rows = s.messages
    .filter((m) => status === "semua" || m.status === status)
    .filter((m) => subjek === "semua" || m.subjek === subjek)
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const openMsg = (m: ContactMessage) => {
    if (m.status === "baru") updateMessage(m.id, { status: "dibaca" });
    setOpen(m);
  };
  return (
    <>
      <TableCard
        toolbar={
          <>
            <MiniSelect label="Status" value={status} onChange={setStatus} options={[{ value: "semua", label: "Semua status" }, ...Object.entries(MSG_STATUS).map(([value, m]) => ({ value, label: m.label }))]} />
            <MiniSelect label="Subjek" value={subjek} onChange={setSubjek} options={[{ value: "semua", label: "Semua subjek" }, ...["Informasi", "Pelatihan", "Webinar", "Pengaduan", "Lainnya"].map((x) => ({ value: x, label: x }))]} />
          </>
        }
      >
        <thead><tr><Th>Pengirim</Th><Th>Subjek</Th><Th>Pesan</Th><Th>Masuk</Th><Th>Status</Th></tr></thead>
        <tbody>
          {rows.length === 0 && <EmptyRow cols={5} text="Kotak masuk kosong." />}
          {rows.map((m) => (
            <tr key={m.id} className={`cursor-pointer hover:bg-stone-50 ${m.status === "baru" ? "font-semibold" : ""}`} onClick={() => openMsg(m)}>
              <Td><button type="button" className="text-left" onClick={(e) => { e.stopPropagation(); openMsg(m); }}>{m.nama}<span className="block text-[12px] font-normal text-stone-500">{m.email}</span></button></Td>
              <Td><Badge tone={m.subjek === "Pengaduan" ? "rose" : "neutral"}>{m.subjek}</Badge></Td>
              <Td className="max-w-[320px] truncate font-normal">{m.pesan}</Td>
              <Td className="whitespace-nowrap text-[12.5px] font-normal text-stone-500">{relativeTime(m.at)}</Td>
              <Td><StatusBadge status={m.status} map={MSG_STATUS} /></Td>
            </tr>
          ))}
        </tbody>
      </TableCard>
      {open && <MessageModal id={open.id} onClose={() => setOpen(undefined)} />}
    </>
  );
}

function MessageModal({ id, onClose }: { id: string; onClose: () => void }) {
  const { s } = useApp();
  const m = s.messages.find((x) => x.id === id)!;
  const [reply, setReply] = useState(`Yth. ${m.nama},\n\nTerima kasih telah menghubungi kami. `);
  const [note, setNote] = useState("");
  return (
    <Modal
      open
      onClose={onClose}
      title={`${m.subjek} · ${m.nama}`}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={() => done(updateMessage(m.id, { catatan: [m.catatan, note.trim()].filter(Boolean).join("\n") }), "Catatan internal disimpan.") && setNote("")} disabled={!note.trim()}>Simpan catatan</Button>
          <Button onClick={() => done(replyMessage(m.id, reply), "Balasan terkirim lewat email.") && onClose()}><LuMail className="size-4" /> Kirim balasan</Button>
        </>
      }
    >
      <div className="space-y-4 text-[14px]">
        <div className="rounded-xl bg-stone-50 p-4">
          <p className="text-[12.5px] text-stone-500">{m.email}{m.noHp ? ` · ${m.noHp}` : ""} · {fmtDateTime(m.at)}</p>
          <p className="mt-2 whitespace-pre-line text-stone-800">{m.pesan}</p>
        </div>
        {m.catatan && <Callout tone="amber" title="Catatan internal"><p className="whitespace-pre-line">{m.catatan}</p></Callout>}
        <Field label="Balas via email">{(p) => <Textarea {...p} value={reply} onChange={(e) => setReply(e.target.value)} className="min-h-32" />}</Field>
        <Field label="Catatan internal (tidak dikirim)">{(p) => <Input {...p} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
        <Checkbox label="Tandai sudah dibaca" checked={m.status !== "baru"} onChange={(e) => updateMessage(m.id, { status: e.target.checked ? "dibaca" : "baru" })} disabled={m.status === "dibalas"} />
      </div>
    </Modal>
  );
}
