"use client";
import Link from "next/link";
import { LuCamera, LuFilm } from "react-icons/lu";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/portofolio-c/format";
import { maskId } from "@/lib/portofolio-c/rules";
import { BASE } from "@/stores/portofolio-c/selectors";
import { usePortal } from "@/stores/portofolio-c/store";
import type { Official, PortalState } from "@/types/portofolio-c";
import { CoverArt } from "@/components/portofolio-c/ui/art";
import { RichBlocks } from "@/components/portofolio-c/ui/RichBlocks";
import { Avatar, Card, PageSkeleton } from "@/components/portofolio-c/ui/primitives";
import { Container, PageIntro } from "./common";

export const ABOUT_SLUGS = ["profil", "visi-misi", "struktur", "galeri"] as const;
export type AboutSlug = (typeof ABOUT_SLUGS)[number];

const TABS: { slug: AboutSlug; label: string }[] = [
  { slug: "profil", label: "Profil" },
  { slug: "visi-misi", label: "Visi & Misi" },
  { slug: "struktur", label: "Struktur Organisasi" },
  { slug: "galeri", label: "Galeri" },
];

function OfficialNode({ o, highlight }: { o: Official; highlight?: boolean }) {
  return (
    <div className={cn("flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left", highlight ? "border-teal-800 bg-teal-800 text-white" : "border-stone-200 bg-white")}>
      <Avatar name={o.nama} size={44} className={highlight ? "ring-2 ring-white/20" : undefined} />
      <div className="min-w-0">
        <p className={cn("text-[12px] font-semibold", highlight ? "text-amber-300" : "text-teal-700")}>{o.jabatan}</p>
        <p className={cn("text-[14px] font-semibold leading-snug", highlight ? "text-white" : "text-stone-900")}>{o.nama}</p>
      </div>
    </div>
  );
}

function OrgChart({ s }: { s: PortalState }) {
  const sorted = [...s.officials].sort((a, b) => a.urutan - b.urutan);
  const root = sorted.find((o) => !o.parentId);
  if (!root) return null;
  const children = (id: string) => sorted.filter((o) => o.parentId === id);
  const level1 = children(root.id);
  return (
    <div className="mt-10">
      <h2 className="text-lg font-bold tracking-tight text-stone-900">Bagan organisasi</h2>
      <div className="mt-6 rounded-3xl border border-stone-200 bg-white/60 p-4 md:p-8">
        <div className="mx-auto max-w-sm"><OfficialNode o={root} highlight /></div>
        <div className="mx-auto h-8 w-px bg-stone-300" aria-hidden />
        <div className="relative grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="absolute -top-0 left-[12.5%] right-[12.5%] hidden h-px bg-stone-300 lg:block" aria-hidden />
          {level1.map((o) => (
            <div key={o.id} className="relative lg:pt-6">
              <div className="absolute left-1/2 top-0 hidden h-6 w-px bg-stone-300 lg:block" aria-hidden />
              <OfficialNode o={o} />
              {children(o.id).length > 0 && (
                <ul className="mt-3 space-y-2 border-l-2 border-dashed border-stone-300 pl-4">
                  {children(o.id).map((c) => (
                    <li key={c.id} className="rounded-xl border border-stone-200 bg-white px-3 py-2.5">
                      <p className="text-[12px] font-semibold text-teal-700">{c.jabatan}</p>
                      <p className="text-[13.5px] font-semibold text-stone-900">{c.nama}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>

      <h2 className="mt-14 text-lg font-bold tracking-tight text-stone-900">Daftar pejabat</h2>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        <table className="w-full min-w-[560px] text-left text-[14px]">
          <thead className="border-b border-stone-200 bg-stone-50 text-[12px] uppercase tracking-wider text-stone-500">
            <tr><th scope="col" className="px-4 py-3 font-semibold">Nama</th><th scope="col" className="px-4 py-3 font-semibold">Jabatan</th><th scope="col" className="px-4 py-3 font-semibold">NIP</th></tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {sorted.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3 font-medium text-stone-900">{o.nama}</td>
                <td className="px-4 py-3 text-stone-600">{o.jabatan}</td>
                <td className="px-4 py-3 font-mono text-[13px] text-stone-500">{maskId(o.nip)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Gallery({ s }: { s: PortalState }) {
  const albums = [...s.albums].sort((a, b) => Date.parse(b.tanggal) - Date.parse(a.tanggal));
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {albums.map((a, k) => (
        <Card key={a.id} as="article" className={cn("group overflow-hidden", k === 0 && "sm:col-span-2 lg:col-span-2")}>
          <div className="relative">
            <CoverArt hue={a.hue} seed={a.id + a.nama} className={k === 0 ? "aspect-[16/8]" : "aspect-[4/3]"} />
            <div className="absolute bottom-3 right-3 flex gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-md bg-black/40 px-2 py-0.5 text-[11.5px] font-semibold text-white backdrop-blur"><LuCamera className="size-3" />{a.foto}</span>
              {a.video > 0 && <span className="inline-flex items-center gap-1 rounded-md bg-black/40 px-2 py-0.5 text-[11.5px] font-semibold text-white backdrop-blur"><LuFilm className="size-3" />{a.video}</span>}
            </div>
          </div>
          <div className="p-4">
            <h3 className="font-semibold tracking-tight text-stone-900">{a.nama}</h3>
            <p className="mt-0.5 text-[13px] text-stone-500">{fmtDate(a.tanggal)}</p>
          </div>
        </Card>
      ))}
    </div>
  );
}

export function AboutView({ slug }: { slug: AboutSlug }) {
  const s = usePortal();
  if (!s) return <PageSkeleton />;
  const page = slug === "galeri" ? undefined : s.pages.find((p) => p.slug === slug && p.status === "published");
  const title = slug === "galeri" ? "Galeri Kegiatan" : page?.judul ?? TABS.find((t) => t.slug === slug)!.label;

  return (
    <>
      <PageIntro
        kicker="Tentang"
        title={title}
        description={slug === "galeri" ? "Dokumentasi foto dan video kegiatan BPSDM Kota Arunika." : page?.metaDescription}
        crumbs={[{ href: BASE, label: "Beranda" }, { label: "Tentang" }, { label: title }]}
      >
        <nav aria-label="Sub-menu Tentang" className="mt-8 flex gap-1 overflow-x-auto">
          {TABS.map((t) => (
            <Link
              key={t.slug}
              href={`${BASE}/tentang/${t.slug}`}
              aria-current={t.slug === slug ? "page" : undefined}
              className={cn("whitespace-nowrap rounded-xl px-4 py-2 text-[14px] font-semibold transition-colors", t.slug === slug ? "bg-teal-800 text-white" : "text-stone-600 hover:bg-stone-200/60 hover:text-stone-900")}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      </PageIntro>
      <Container className="py-12 md:py-16">
        {slug === "galeri" ? (
          <Gallery s={s} />
        ) : (
          <div className={cn(slug !== "struktur" && "grid gap-10 lg:grid-cols-12")}>
            <article className={cn(slug !== "struktur" && "lg:col-span-8")}>
              {page ? <RichBlocks blocks={page.konten} className="max-w-[68ch]" /> : <p className="text-stone-500">Konten belum tersedia.</p>}
              {slug === "struktur" && <OrgChart s={s} />}
            </article>
            {slug !== "struktur" && (
              <aside className="lg:col-span-4">
                <Card className="sticky top-24 p-5">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-teal-700">Identitas</p>
                  <p className="mt-2 font-semibold text-stone-900">{s.settings.identitas.nama}</p>
                  <dl className="mt-4 space-y-3 text-[13.5px]">
                    <div><dt className="text-stone-500">Alamat</dt><dd className="text-stone-800">{s.settings.kontak.alamat}</dd></div>
                    <div><dt className="text-stone-500">Jam layanan</dt><dd className="text-stone-800">{s.settings.kontak.jamLayanan}</dd></div>
                    <div><dt className="text-stone-500">Email</dt><dd className="text-stone-800">{s.settings.kontak.email}</dd></div>
                  </dl>
                </Card>
              </aside>
            )}
          </div>
        )}
      </Container>
    </>
  );
}
