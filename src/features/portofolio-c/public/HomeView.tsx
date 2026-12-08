"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import CountUp from "react-countup";
import {
  LuArrowRight,
  LuAward,
  LuBadgeCheck,
  LuBookOpen,
  LuChevronLeft,
  LuChevronRight,
  LuGraduationCap,
  LuMonitorPlay,
  LuPause,
  LuPlay,
  LuQrCode,
  LuUsers,
} from "react-icons/lu";
import { cn } from "@/lib/utils";
import { BASE, publishedNews, webinarPublicStatus } from "@/stores/portofolio-c/selectors";
import { useNow, usePortal } from "@/stores/portofolio-c/store";
import type { PortalState } from "@/types/portofolio-c";
import { CoverArt, PseudoQr } from "@/components/portofolio-c/ui/art";
import { ButtonLink } from "@/components/portofolio-c/ui/Button";
import { Avatar, PageSkeleton } from "@/components/portofolio-c/ui/primitives";
import { Container, CourseCard, NewsCard, SectionHeading, WebinarCard } from "./common";

const SLIDE_MS = 7000;

function HeroSlider({ s }: { s: PortalState }) {
  const banners = useMemo(() => s.banners.filter((b) => b.aktif).sort((a, b) => a.urutan - b.urutan).slice(0, 5), [s.banners]);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = banners.length;

  useEffect(() => {
    if (paused || count < 2) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const t = setInterval(() => setI((v) => (v + 1) % count), SLIDE_MS);
    return () => clearInterval(t);
  }, [paused, count]);

  if (!count) return null;
  const b = banners[i % count]!;
  const validCert = s.certificates.find((c) => c.status === "sah" && c.sourceType === "course");

  return (
    <section aria-roledescription="carousel" aria-label="Sorotan" className="relative overflow-hidden">
      <div className="pc-dots absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_70%_40%,black,transparent_70%)]" aria-hidden />
      <Container className="relative grid gap-12 pb-16 pt-10 md:pt-16 lg:grid-cols-12 lg:gap-8 lg:pb-24">
        <div className="lg:col-span-7">
          <p className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white px-3 py-1 text-[12.5px] font-semibold text-teal-800">
            <span className="size-1.5 rounded-full bg-amber-400" aria-hidden />
            Portal resmi · {s.settings.identitas.singkatan}
          </p>
          <div key={b.id} aria-roledescription="slide" aria-label={`${(i % count) + 1} dari ${count}`} className="animate-in fade-in slide-in-from-bottom-2 duration-500">
            <h1 className="mt-6 max-w-[16ch] text-[38px] font-extrabold leading-[1.06] tracking-[-0.025em] text-stone-900 sm:text-[52px] lg:text-[60px]">{b.judul}</h1>
            <p className="mt-5 max-w-[52ch] text-[16.5px] leading-relaxed text-stone-600">{b.subjudul}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <ButtonLink href={b.link} size="lg">
                {b.ctaTeks} <LuArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink href={`${BASE}/tentang/profil`} size="lg" variant="secondary">
                Tentang kami
              </ButtonLink>
            </div>
          </div>
          {count > 1 && (
            <div className="mt-10 flex items-center gap-3">
              <button type="button" onClick={() => setI((v) => (v - 1 + count) % count)} className="grid size-9 place-items-center rounded-full border border-stone-300 bg-white text-stone-700 hover:border-stone-400" aria-label="Sorotan sebelumnya">
                <LuChevronLeft className="size-4" />
              </button>
              <div className="flex items-center gap-1.5">
                {banners.map((x, k) => (
                  <button
                    key={x.id}
                    type="button"
                    onClick={() => setI(k)}
                    aria-label={`Sorotan ${k + 1}`}
                    aria-current={k === i % count}
                    className={cn("h-1.5 rounded-full transition-all", k === i % count ? "w-8 bg-teal-800" : "w-3 bg-stone-300 hover:bg-stone-400")}
                  />
                ))}
              </div>
              <button type="button" onClick={() => setI((v) => (v + 1) % count)} className="grid size-9 place-items-center rounded-full border border-stone-300 bg-white text-stone-700 hover:border-stone-400" aria-label="Sorotan berikutnya">
                <LuChevronRight className="size-4" />
              </button>
              <button type="button" onClick={() => setPaused((p) => !p)} className="ml-1 inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[12.5px] font-semibold text-stone-500 hover:text-stone-800" aria-pressed={paused}>
                {paused ? <LuPlay className="size-3.5" /> : <LuPause className="size-3.5" />}
                {paused ? "Putar" : "Jeda"}
              </button>
            </div>
          )}
        </div>

        {/* Composed visual: a certificate being verified. */}
        <div className="relative hidden lg:col-span-5 lg:block" aria-hidden>
          <div className="absolute -right-10 top-4 h-[420px] w-[420px] rounded-full bg-teal-800/[0.06]" />
          <div className="relative ml-auto mt-4 w-[92%] rotate-[2.5deg] rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_30px_60px_-20px_rgba(15,60,58,0.25)]">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-400">Sertifikat</p>
              <p className="font-mono text-[10.5px] text-stone-400">{validCert?.nomor ?? "BPSDM-ARN/LIT-DIG/2026/00142"}</p>
            </div>
            <p className="mt-6 text-[12px] text-stone-500">diberikan kepada</p>
            <p className="text-[24px] font-bold tracking-tight text-stone-900">{validCert?.snapshot.nama ?? "Rina Kartikasari"}</p>
            <div className="my-4 h-px w-24 bg-amber-400" />
            <p className="text-[13px] text-stone-600">telah menyelesaikan pelatihan</p>
            <p className="text-[15px] font-semibold text-stone-900">{validCert?.snapshot.judul ?? "Literasi Digital untuk ASN"}</p>
            <div className="mt-6 flex items-end justify-between">
              <PseudoQr value={validCert?.token ?? "demo"} size={64} />
              <div className="text-right">
                <div className="ml-auto h-6 w-24 rounded bg-[repeating-linear-gradient(90deg,#d6d3d1_0_2px,transparent_2px_6px)] opacity-60" />
                <p className="mt-2 text-[11px] font-semibold text-stone-700">Kepala Badan</p>
              </div>
            </div>
          </div>
          <div className="absolute -left-2 bottom-10 w-60 -rotate-[2deg] rounded-2xl border border-emerald-200 bg-white p-4 shadow-xl shadow-stone-900/10">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><LuBadgeCheck className="size-5" /></span>
              <div>
                <p className="text-[13px] font-bold text-emerald-800">Sah</p>
                <p className="text-[11.5px] text-stone-500">Terverifikasi lewat QR</p>
              </div>
            </div>
          </div>
          <div className="absolute right-2 -bottom-4 flex items-center gap-3 rounded-2xl bg-teal-900 px-4 py-3 text-white shadow-xl">
            <LuGraduationCap className="size-5 text-amber-300" />
            <div>
              <p className="font-mono text-[18px] font-bold leading-none">{validCert?.snapshot.jp ?? 12} JP</p>
              <p className="text-[11px] text-white/60">tercatat otomatis</p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

function Stats({ s }: { s: PortalState }) {
  const stats = [
    { label: "Peserta terdaftar", value: s.users.filter((u) => u.role === "user" && u.status === "active").length, icon: LuUsers },
    { label: "Pelatihan daring", value: s.courses.filter((c) => c.status === "published").length, icon: LuBookOpen },
    { label: "Webinar diselenggarakan", value: s.webinars.filter((w) => w.status === "published").length, icon: LuMonitorPlay },
    { label: "Sertifikat terbit", value: s.certificates.filter((c) => c.status === "sah").length, icon: LuAward },
  ];
  return (
    <section aria-label="Statistik" className="border-y border-stone-200 bg-white">
      <Container>
        <dl className="grid grid-cols-2 divide-stone-200 lg:grid-cols-4 lg:divide-x">
          {stats.map((st, k) => (
            <div key={st.label} className={cn("flex items-center gap-4 py-7 lg:px-8", k % 2 === 1 && "pl-4 lg:pl-8", k === 0 && "lg:pl-0")}>
              <st.icon className="hidden size-6 shrink-0 text-teal-700 sm:block" aria-hidden />
              <div>
                <dd className="font-mono text-[30px] font-bold leading-none tracking-tight text-stone-900 tabular-nums md:text-[36px]">
                  <CountUp end={st.value} duration={1.6} separator="." enableScrollSpy scrollSpyOnce />
                </dd>
                <dt className="mt-1.5 text-[13px] text-stone-500">{st.label}</dt>
              </div>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}

function Welcome({ s }: { s: PortalState }) {
  const page = s.pages.find((p) => p.slug === "sambutan" && p.status === "published");
  const head = [...s.officials].sort((a, b) => a.urutan - b.urutan)[0];
  if (!page || !head) return null;
  return (
    <section className="py-20 md:py-28">
      <Container className="grid gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-4">
          <div className="relative mx-auto max-w-xs lg:mx-0">
            <div className="aspect-[4/5] overflow-hidden rounded-3xl bg-gradient-to-br from-teal-800 to-teal-950">
              <div className="flex h-full flex-col items-center justify-center gap-4 text-white">
                <Avatar name={head.nama} size={120} className="ring-4 ring-white/15" />
                <p className="px-6 text-center text-[12px] text-white/50">Foto pimpinan</p>
              </div>
            </div>
            <div className="absolute -bottom-5 left-5 right-5 rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-lg">
              <p className="text-[14px] font-bold text-stone-900">{head.nama}</p>
              <p className="text-[12.5px] text-stone-500">{head.jabatan}</p>
            </div>
          </div>
        </div>
        <div className="lg:col-span-8 lg:pt-4">
          <SectionHeading kicker="Sambutan" title={page.judul} />
          <div className="mt-6 space-y-4 text-[16px] leading-[1.8] text-stone-700">
            {page.konten.map((p, k) => (
              <p key={k} className={k === 0 ? "text-[18px] font-medium text-stone-800" : undefined}>{p}</p>
            ))}
          </div>
          <Link href={`${BASE}/tentang/profil`} className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-semibold text-teal-800 hover:text-teal-950">
            Profil lembaga <LuArrowRight className="size-4" />
          </Link>
        </div>
      </Container>
    </section>
  );
}

function Services() {
  const items = [
    { href: `${BASE}/pelatihan`, title: "Pelatihan daring", desc: "Kursus berbobot JP lengkap dengan bacaan, video, dan kuis.", icon: LuBookOpen },
    { href: `${BASE}/webinar`, title: "Webinar", desc: "Sesi langsung bersama narasumber, presensi dua tahap, sertifikat otomatis.", icon: LuMonitorPlay },
    { href: `${BASE}/verifikasi`, title: "Verifikasi sertifikat", desc: "Pindai QR atau ketik nomor untuk memastikan keaslian.", icon: LuQrCode },
    { href: `${BASE}/kontak`, title: "Layanan informasi", desc: "Tanya jadwal, pengaduan, atau kerja sama lewat formulir kontak.", icon: LuUsers },
  ];
  return (
    <section className="bg-[#0d2b29] py-20 text-white md:py-24">
      <Container>
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-amber-300">Layanan</p>
            <h2 className="mt-2 text-[28px] font-bold leading-tight tracking-tight md:text-[34px]">Semua kebutuhan pengembangan kompetensi, satu pintu.</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-white/60">Daftar sekali, belajar kapan saja, dan jam pelajaran Anda tercatat otomatis untuk laporan ke BKD.</p>
          </div>
          <div className="grid gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-2 lg:col-span-8">
            {items.map((it) => (
              <Link key={it.href} href={it.href} className="group bg-[#0d2b29] p-6 transition-colors hover:bg-[#12403c] focus-visible:bg-[#12403c] focus-visible:outline-none">
                <it.icon className="size-6 text-amber-300" aria-hidden />
                <h3 className="mt-4 text-[17px] font-semibold">{it.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-white/60">{it.desc}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-white/80 group-hover:text-white">
                  Buka <LuArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}

export function HomeView() {
  const s = usePortal();
  const now = useNow(30_000);
  const data = useMemo(() => {
    if (!s) return null;
    const featured = s.courses.filter((c) => c.status === "published" && c.unggulan).slice(0, 4);
    const upcoming = s.webinars
      .filter((w) => w.status === "published" && webinarPublicStatus(s, w, now) !== "done")
      .sort((a, b) => Date.parse(a.mulaiAt) - Date.parse(b.mulaiAt))
      .slice(0, 3);
    const news = publishedNews(s, now).slice(0, 3);
    return { featured, upcoming, news };
  }, [s, now]);

  if (!s || !data) return <PageSkeleton />;

  return (
    <>
      <HeroSlider s={s} />
      <Stats s={s} />
      <Welcome s={s} />

      {data.featured.length > 0 && (
        <section className="pb-20 md:pb-28">
          <Container>
            <SectionHeading
              kicker="Pelatihan unggulan"
              title="Mulai dari yang paling banyak dibutuhkan"
              description="Dipilih pengelola diklat berdasarkan kebutuhan jabatan tahun ini. Semua gratis dan berbobot JP."
              action={<ButtonLink href={`${BASE}/pelatihan`} variant="secondary">Lihat semua pelatihan <LuArrowRight className="size-4" /></ButtonLink>}
            />
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {data.featured.map((c) => <CourseCard key={c.id} s={s} course={c} />)}
            </div>
          </Container>
        </section>
      )}

      <Services />

      {data.upcoming.length > 0 && (
        <section className="py-20 md:py-28">
          <Container className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <SectionHeading kicker="Webinar mendatang" title="Belajar langsung dari praktisi" description="Hadir, isi presensi awal dan akhir, lalu sertifikat terbit otomatis." />
              <ButtonLink href={`${BASE}/webinar`} variant="secondary" className="mt-6">Semua jadwal <LuArrowRight className="size-4" /></ButtonLink>
            </div>
            <div className="grid gap-4 lg:col-span-8">
              {data.upcoming.map((w) => <WebinarCard key={w.id} s={s} webinar={w} now={now} horizontal />)}
            </div>
          </Container>
        </section>
      )}

      {data.news.length > 0 && (
        <section className={cn(data.upcoming.length === 0 && "pt-20")}>
          <Container>
            <SectionHeading
              kicker="Berita terbaru"
              title="Kabar dari BPSDM"
              action={<ButtonLink href={`${BASE}/berita`} variant="secondary">Semua berita <LuArrowRight className="size-4" /></ButtonLink>}
            />
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {data.news.map((n) => <NewsCard key={n.id} news={n} />)}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
