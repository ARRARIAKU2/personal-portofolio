"use client";
// Building blocks shared by the public pages: containers, section headings,
// and the course / webinar / news cards.
import Link from "next/link";
import { LuArrowUpRight, LuCalendar, LuClock, LuLayers, LuSearchX, LuUsers } from "react-icons/lu";
import { cn } from "@/lib/utils";
import { fmtDate, fmtNumber, fmtTime } from "@/lib/portofolio-c/format";
import type { WebinarPublicStatus } from "@/lib/portofolio-c/rules";
import { BASE, courseStats, publishedNews, webinarCounts, webinarPublicStatus } from "@/stores/portofolio-c/selectors";
import type { Course, News, PortalState, Webinar } from "@/types/portofolio-c";
import { CoverArt } from "@/components/portofolio-c/ui/art";
import { ButtonLink } from "@/components/portofolio-c/ui/Button";
import { Badge, Kicker, type Tone } from "@/components/portofolio-c/ui/primitives";

export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-4 md:px-6", className)}>{children}</div>;
}

export function SectionHeading({ kicker, title, description, action, className }: { kicker?: string; title: React.ReactNode; description?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-4 md:flex-row md:items-end md:justify-between", className)}>
      <div className="max-w-2xl">
        {kicker && <Kicker className="mb-2">{kicker}</Kicker>}
        <h2 className="text-[26px] font-bold leading-tight tracking-tight text-stone-900 md:text-[32px]">{title}</h2>
        {description && <p className="mt-2 text-[15px] leading-relaxed text-stone-600">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** Page intro band used at the top of every inner public page. */
export function PageIntro({ kicker, title, description, children, crumbs }: { kicker?: string; title: React.ReactNode; description?: React.ReactNode; children?: React.ReactNode; crumbs?: { href?: string; label: string }[] }) {
  return (
    <section className="relative overflow-hidden border-b border-stone-200/80">
      <div className="pc-dots absolute inset-y-0 right-0 hidden w-1/3 opacity-60 [mask-image:linear-gradient(to_left,black,transparent)] md:block" aria-hidden />
      <Container className="relative py-10 md:py-14">
        {crumbs && (
          <nav aria-label="Remah roti" className="mb-4 text-[13px] text-stone-500">
            <ol className="flex flex-wrap items-center gap-1.5">
              {crumbs.map((c, i) => (
                <li key={i} className="flex items-center gap-1.5">
                  {i > 0 && <span aria-hidden>/</span>}
                  {c.href ? <Link href={c.href} className="hover:text-teal-800">{c.label}</Link> : <span aria-current="page" className="text-stone-700">{c.label}</span>}
                </li>
              ))}
            </ol>
          </nav>
        )}
        {kicker && <Kicker className="mb-2">{kicker}</Kicker>}
        <h1 className="max-w-3xl text-[30px] font-bold leading-[1.15] tracking-tight text-stone-900 md:text-[42px]">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-stone-600">{description}</p>}
        {children}
      </Container>
    </section>
  );
}

export function NotFoundBlock({ title, description, href = BASE, cta = "Kembali ke Beranda" }: { title: string; description?: string; href?: string; cta?: string }) {
  return (
    <Container className="py-24">
      <div className="mx-auto max-w-md text-center">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-teal-50 text-2xl text-teal-700"><LuSearchX /></div>
        <p className="mt-5 font-mono text-[13px] font-semibold text-teal-700">404</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-stone-900">{title}</h1>
        {description && <p className="mt-2 text-stone-600">{description}</p>}
        <ButtonLink href={href} className="mt-6">{cta}</ButtonLink>
      </div>
    </Container>
  );
}

// ----------------------------------------------------------------- Course

export function CourseCard({ s, course, className }: { s: PortalState; course: Course; className?: string }) {
  const st = courseStats(s, course.id);
  return (
    <Link
      href={`${BASE}/pelatihan/${course.slug}`}
      className={cn("group flex flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-white transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-lg hover:shadow-stone-900/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600", className)}
    >
      <CoverArt hue={course.hue} seed={course.kode} label={course.kode} className="aspect-[16/9]" />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="teal">{course.kategori}</Badge>
          <Badge tone="stone">{course.level}</Badge>
        </div>
        <h3 className="mt-3 text-[16.5px] font-semibold leading-snug tracking-tight text-stone-900 group-hover:text-teal-800">{course.judul}</h3>
        <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed text-stone-500">{course.deskripsi}</p>
        <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-stone-100 pt-4 text-[12.5px] text-stone-500">
          <div className="flex items-center gap-1.5"><LuLayers className="size-3.5 text-stone-400" /><dt className="sr-only">Modul</dt><dd>{st.modul} modul</dd></div>
          <div className="flex items-center gap-1.5"><LuClock className="size-3.5 text-stone-400" /><dt className="sr-only">JP</dt><dd className="font-semibold text-stone-700">{course.jp} JP</dd></div>
          <div className="flex items-center gap-1.5"><LuUsers className="size-3.5 text-stone-400" /><dt className="sr-only">Peserta</dt><dd>{fmtNumber(st.peserta)}</dd></div>
        </dl>
      </div>
    </Link>
  );
}

// ---------------------------------------------------------------- Webinar

export const WEBINAR_STATUS: Record<WebinarPublicStatus, { label: string; tone: Tone }> = {
  open: { label: "Pendaftaran dibuka", tone: "teal" },
  full: { label: "Kuota penuh · waitlist", tone: "amber" },
  live: { label: "Sedang berlangsung", tone: "rose" },
  done: { label: "Selesai", tone: "neutral" },
};

export function WebinarCard({ s, webinar: w, now, horizontal }: { s: PortalState; webinar: Webinar; now: number; horizontal?: boolean }) {
  const status = webinarPublicStatus(s, w, now);
  const c = webinarCounts(s, w.id);
  const sisa = w.kuota != null ? Math.max(0, w.kuota - c.terdaftar) : undefined;
  const meta = WEBINAR_STATUS[status];
  return (
    <Link
      href={`${BASE}/webinar/${w.slug}`}
      className={cn(
        "group flex overflow-hidden rounded-2xl border border-stone-200/80 bg-white transition-[border-color,box-shadow] hover:border-stone-300 hover:shadow-lg hover:shadow-stone-900/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600",
        horizontal ? "flex-col sm:flex-row" : "flex-col",
      )}
    >
      <div className={cn("relative", horizontal ? "sm:w-56 sm:shrink-0" : "")}>
        <CoverArt hue={w.hue} seed={w.kode} variant="webinar" className={cn("aspect-[16/9]", horizontal && "sm:aspect-auto sm:h-full")} />
        <div className="absolute left-3 top-3 rounded-xl bg-white/95 px-2.5 py-1.5 text-center shadow-sm">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-teal-700">{fmtDate(w.mulaiAt, { month: "short" })}</p>
          <p className="font-mono text-[20px] font-bold leading-none text-stone-900">{fmtDate(w.mulaiAt, { day: "numeric" })}</p>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={meta.tone} dot>{meta.label}</Badge>
          {w.jp ? <Badge tone="stone">{w.jp} JP</Badge> : null}
        </div>
        <h3 className="mt-3 text-[16px] font-semibold leading-snug tracking-tight text-stone-900 group-hover:text-teal-800">{w.judul}</h3>
        <p className="mt-1 text-[13px] text-stone-500">{w.narasumber.map((n) => n.nama).join(", ")}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-4 text-[12.5px] text-stone-500">
          <span className="inline-flex items-center gap-1.5"><LuCalendar className="size-3.5" />{fmtDate(w.mulaiAt, { weekday: "short", day: "numeric", month: "short" })}</span>
          <span className="inline-flex items-center gap-1.5"><LuClock className="size-3.5" />{fmtTime(w.mulaiAt)}–{fmtTime(w.selesaiAt)} WIB</span>
          {sisa != null && status !== "done" && <span className={cn("font-semibold", sisa === 0 ? "text-amber-700" : "text-stone-700")}>{sisa === 0 ? "Kuota penuh" : `Sisa ${sisa} kursi`}</span>}
        </div>
      </div>
    </Link>
  );
}

// ------------------------------------------------------------------- News

export function NewsCard({ news: n, featured }: { news: News; featured?: boolean }) {
  return (
    <Link
      href={`${BASE}/berita/${n.slug}`}
      className={cn("group flex flex-col overflow-hidden rounded-2xl border border-stone-200/80 bg-white transition-shadow hover:shadow-lg hover:shadow-stone-900/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600")}
    >
      <CoverArt hue={n.hue} seed={n.slug} variant="news" className={featured ? "aspect-[16/8]" : "aspect-[16/9]"} />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-[12.5px] text-stone-500">
          <Badge tone={n.kategori === "Pengumuman" ? "amber" : n.kategori === "Agenda" ? "sky" : "teal"}>{n.kategori}</Badge>
          <time dateTime={n.publishedAt ?? n.scheduledAt}>{fmtDate(n.publishedAt ?? n.scheduledAt)}</time>
        </div>
        <h3 className={cn("mt-3 font-semibold leading-snug tracking-tight text-stone-900 group-hover:text-teal-800", featured ? "text-[20px]" : "text-[16px]")}>{n.judul}</h3>
        <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed text-stone-500">{n.ringkasan}</p>
        <span className="mt-auto inline-flex items-center gap-1 pt-4 text-[13px] font-semibold text-teal-700">
          Baca selengkapnya <LuArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}

export { publishedNews };
