"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { LuArrowLeft, LuSearch } from "react-icons/lu";
import { fmtDay } from "@/lib/portofolio-c/format";
import { BASE, publishedNews } from "@/stores/portofolio-c/selectors";
import { useNow, usePortal } from "@/stores/portofolio-c/store";
import { CoverArt } from "@/components/portofolio-c/ui/art";
import { Segmented } from "@/components/portofolio-c/ui/form";
import { RichBlocks } from "@/components/portofolio-c/ui/RichBlocks";
import { Badge, EmptyState, PageSkeleton } from "@/components/portofolio-c/ui/primitives";
import { Container, NewsCard, NotFoundBlock, PageIntro } from "./common";

type Cat = "Semua" | "Berita" | "Pengumuman" | "Agenda";

export function NewsListView() {
  const s = usePortal();
  const now = useNow(60_000);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Cat>("Semua");
  const all = useMemo(() => (s ? publishedNews(s, now) : []), [s, now]);
  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return all.filter((n) => (cat === "Semua" || n.kategori === cat) && (!term || `${n.judul} ${n.ringkasan} ${n.tags.join(" ")}`.toLowerCase().includes(term)));
  }, [all, q, cat]);

  if (!s) return <PageSkeleton />;
  const count = (c: Cat) => (c === "Semua" ? all.length : all.filter((n) => n.kategori === c).length);

  return (
    <>
      <PageIntro kicker="Berita & pengumuman" title="Kabar terbaru dari BPSDM" description="Informasi kegiatan, pengumuman pelatihan, dan agenda webinar." crumbs={[{ href: BASE, label: "Beranda" }, { label: "Berita" }]} />
      <Container className="py-10 md:py-14">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <Segmented<Cat> value={cat} onChange={setCat} options={(["Semua", "Berita", "Pengumuman", "Agenda"] as Cat[]).map((c) => ({ value: c, label: c, count: count(c) }))} />
          <label className="relative block md:w-80">
            <span className="sr-only">Cari berita</span>
            <LuSearch className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari judul atau topik…" className="h-11 w-full rounded-xl border border-stone-300 bg-white pl-10 pr-3 text-[14px] focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20" />
          </label>
        </div>
        <p className="mt-6 text-[13px] text-stone-500" aria-live="polite">{list.length} artikel</p>
        {list.length === 0 ? (
          <EmptyState className="mt-4" icon={<LuSearch />} title="Tidak ada berita yang cocok" description="Coba kata kunci lain atau pilih kategori Semua." />
        ) : (
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((n) => <NewsCard key={n.id} news={n} />)}
          </div>
        )}
      </Container>
    </>
  );
}

export function NewsDetailView({ slug }: { slug: string }) {
  const s = usePortal();
  const now = useNow(60_000);
  if (!s) return <PageSkeleton />;
  const all = publishedNews(s, now);
  const n = all.find((x) => x.slug === slug);
  if (!n) return <NotFoundBlock title="Berita tidak ditemukan" description="Berita mungkin sudah diarsipkan atau tautannya salah." href={`${BASE}/berita`} cta="Ke daftar berita" />;
  const related = all.filter((x) => x.id !== n.id).slice(0, 3);
  return (
    <article>
      <Container className="pt-8 md:pt-12">
        <Link href={`${BASE}/berita`} className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-stone-500 hover:text-teal-800">
          <LuArrowLeft className="size-4" /> Semua berita
        </Link>
        <div className="mt-6 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-stone-500">
            <Badge tone={n.kategori === "Pengumuman" ? "amber" : n.kategori === "Agenda" ? "sky" : "teal"}>{n.kategori}</Badge>
            <time dateTime={n.publishedAt ?? n.scheduledAt}>{fmtDay(n.publishedAt ?? n.scheduledAt)}</time>
          </div>
          <h1 className="mt-4 text-[30px] font-bold leading-[1.15] tracking-tight text-stone-900 md:text-[42px]">{n.judul}</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-stone-600">{n.ringkasan}</p>
        </div>
      </Container>
      <Container className="mt-8">
        <CoverArt hue={n.hue} seed={n.slug} variant="news" className="aspect-[21/9] rounded-3xl" />
      </Container>
      <Container className="grid gap-12 py-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <RichBlocks blocks={n.konten} className="max-w-[68ch] text-[16.5px]" />
          {n.tags.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-2 border-t border-stone-200 pt-6">
              {n.tags.map((t) => <span key={t} className="rounded-full bg-stone-200/60 px-3 py-1 text-[12.5px] font-medium text-stone-600">#{t}</span>)}
            </div>
          )}
        </div>
        {related.length > 0 && (
          <aside className="lg:col-span-4">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-teal-700">Baca juga</p>
            <ul className="mt-4 divide-y divide-stone-200 border-y border-stone-200">
              {related.map((r) => (
                <li key={r.id}>
                  <Link href={`${BASE}/berita/${r.slug}`} className="group block py-4">
                    <p className="text-[12px] text-stone-500">{r.kategori}</p>
                    <p className="mt-1 font-semibold leading-snug text-stone-900 group-hover:text-teal-800">{r.judul}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </Container>
    </article>
  );
}
