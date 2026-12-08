"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LuChevronDown, LuInstagram, LuLayoutDashboard, LuMail, LuMapPin, LuMenu, LuPhone, LuRotateCcw, LuX, LuYoutube } from "react-icons/lu";
import { cn } from "@/lib/utils";
import { PUBLIC_NAV } from "@/features/portofolio-c/shared/nav";
import { BASE, currentUser, isAdmin } from "@/stores/portofolio-c/selectors";
import { resetDemo, usePortal } from "@/stores/portofolio-c/store";
import { Logo } from "../ui/art";
import { ButtonLink } from "../ui/Button";
import { Avatar } from "../ui/primitives";
import { toast } from "../ui/toast";

function isActive(pathname: string, href: string) {
  if (href === BASE) return pathname === BASE;
  const root = href.split("/").slice(0, 3).join("/");
  return pathname.startsWith(root);
}

export function PublicNavbar() {
  const pathname = usePathname();
  const s = usePortal();
  const user = s ? currentUser(s) : undefined;
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const dashHref = user && isAdmin(user) ? `${BASE}/admin` : `${BASE}/dashboard`;

  return (
    <header className={cn("sticky top-0 z-50 transition-[background-color,border-color,box-shadow]", scrolled ? "border-b border-stone-200 bg-[var(--pc-bg)]/90 shadow-[0_1px_0_rgba(0,0,0,0.02)] backdrop-blur-md" : "border-b border-transparent bg-[var(--pc-bg)]")}>
      <a href="#konten" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:shadow">
        Lewati ke konten
      </a>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 md:h-[72px] md:px-6">
        <Link href={BASE} className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600" aria-label="BPSDM Arunika — Beranda">
          <Logo />
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
          {PUBLIC_NAV.map((item) =>
            "children" in item ? (
              <div key={item.label} className="group relative">
                <Link
                  href={item.href}
                  className={cn("inline-flex items-center gap-1 rounded-lg px-3 py-2 text-[14px] font-semibold transition-colors", isActive(pathname, item.href) ? "text-teal-800" : "text-stone-600 hover:text-stone-900")}
                  aria-haspopup="true"
                >
                  {item.label}
                  <LuChevronDown className="size-3.5 transition-transform group-hover:rotate-180 group-focus-within:rotate-180" />
                </Link>
                <div className="invisible absolute left-1/2 top-full w-72 -translate-x-1/2 pt-2 opacity-0 transition-all group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  <div className="rounded-2xl border border-stone-200 bg-white p-2 shadow-xl shadow-stone-900/5">
                    {item.children.map((c) => (
                      <Link key={c.href} href={c.href} className="block rounded-xl px-3 py-2.5 hover:bg-stone-50 focus-visible:bg-stone-50 focus-visible:outline-none">
                        <span className="block text-[14px] font-semibold text-stone-900">{c.label}</span>
                        <span className="block text-[12.5px] text-stone-500">{c.desc}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
                className={cn("rounded-lg px-3 py-2 text-[14px] font-semibold transition-colors", isActive(pathname, item.href) ? "text-teal-800" : "text-stone-600 hover:text-stone-900")}
              >
                {item.label}
              </Link>
            ),
          )}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <Link href={dashHref} className="hidden items-center gap-2 rounded-xl border border-stone-200 bg-white py-1 pl-1 pr-3 text-[13.5px] font-semibold text-stone-800 hover:border-stone-300 sm:inline-flex">
              <Avatar name={user.nama} size={30} />
              <span className="flex items-center gap-1.5">
                <LuLayoutDashboard className="size-3.5 text-teal-700" /> Dashboard
              </span>
            </Link>
          ) : (
            <>
              <ButtonLink href={`${BASE}/daftar`} variant="ghost" size="md" className="hidden sm:inline-flex">
                Daftar
              </ButtonLink>
              <ButtonLink href={`${BASE}/masuk`} size="md" className="hidden sm:inline-flex">
                Masuk
              </ButtonLink>
            </>
          )}
          <button type="button" onClick={() => setOpen((v) => !v)} className="grid size-10 place-items-center rounded-xl text-stone-700 hover:bg-stone-100 lg:hidden" aria-expanded={open} aria-controls="menu-mobile" aria-label={open ? "Tutup menu" : "Buka menu"}>
            {open ? <LuX className="size-5" /> : <LuMenu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div id="menu-mobile" className="fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto bg-[var(--pc-bg)] px-4 pb-10 pt-2 lg:hidden">
          <nav aria-label="Navigasi seluler" className="flex flex-col">
            {PUBLIC_NAV.map((item) => (
              <div key={item.label} className="border-b border-stone-200 py-1">
                <Link href={item.href} className="block py-3 text-[17px] font-semibold text-stone-900">
                  {item.label}
                </Link>
                {"children" in item && (
                  <div className="mb-2 grid grid-cols-2 gap-1">
                    {item.children.map((c) => (
                      <Link key={c.href} href={c.href} className="rounded-lg px-2 py-2 text-[14px] text-stone-600 hover:bg-stone-100">
                        {c.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>
          <div className="mt-6 grid gap-2">
            {user ? (
              <ButtonLink href={dashHref} size="lg">Buka dashboard</ButtonLink>
            ) : (
              <>
                <ButtonLink href={`${BASE}/masuk`} size="lg">Masuk</ButtonLink>
                <ButtonLink href={`${BASE}/daftar`} variant="secondary" size="lg">Daftar akun</ButtonLink>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export function PublicFooter() {
  const s = usePortal();
  const k = s?.settings.kontak;
  return (
    <footer className="mt-24 bg-[#0d2b29] text-white/80">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-12 md:px-6">
        <div className="md:col-span-4">
          <Logo inverted />
          <p className="mt-4 max-w-[36ch] text-[14px] leading-relaxed text-white/60">
            {s?.settings.identitas.nama ?? "Badan Pengembangan Sumber Daya Manusia Kota Arunika"}. {s?.settings.identitas.tagline}
          </p>
          <div className="mt-5 flex gap-2">
            <a href="#" aria-label="Instagram" className="grid size-9 place-items-center rounded-lg bg-white/10 hover:bg-white/20"><LuInstagram className="size-4" /></a>
            <a href="#" aria-label="YouTube" className="grid size-9 place-items-center rounded-lg bg-white/10 hover:bg-white/20"><LuYoutube className="size-4" /></a>
          </div>
        </div>
        <div className="md:col-span-3">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-amber-300">Kontak</p>
          <ul className="mt-4 space-y-3 text-[14px]">
            <li className="flex gap-2.5"><LuMapPin className="mt-1 size-4 shrink-0 text-white/50" />{k?.alamat ?? "—"}</li>
            <li className="flex gap-2.5"><LuPhone className="mt-1 size-4 shrink-0 text-white/50" />{k?.telepon ?? "—"}</li>
            <li className="flex gap-2.5"><LuMail className="mt-1 size-4 shrink-0 text-white/50" />{k?.email ?? "—"}</li>
          </ul>
          <p className="mt-3 text-[13px] text-white/50">{k?.jamLayanan}</p>
        </div>
        <div className="md:col-span-2">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-amber-300">Layanan</p>
          <ul className="mt-4 space-y-2.5 text-[14px]">
            <li><Link href={`${BASE}/pelatihan`} className="hover:text-white">Katalog pelatihan</Link></li>
            <li><Link href={`${BASE}/webinar`} className="hover:text-white">Jadwal webinar</Link></li>
            <li><Link href={`${BASE}/verifikasi`} className="hover:text-white">Verifikasi sertifikat</Link></li>
            <li><Link href={`${BASE}/berita`} className="hover:text-white">Berita & pengumuman</Link></li>
          </ul>
        </div>
        <div className="md:col-span-3">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-amber-300">Tautan terkait</p>
          <ul className="mt-4 space-y-2.5 text-[14px] text-white/70">
            <li>Pemerintah Kota Arunika</li>
            <li>Badan Kepegawaian Daerah</li>
            <li>Inspektorat Kota Arunika</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 text-[12.5px] text-white/50 sm:flex-row sm:items-center sm:justify-between md:px-6">
          <p>© {new Date().getFullYear()} BPSDM Kota Arunika · Instansi fiktif untuk demo portofolio. Data tersimpan di browser Anda.</p>
          <button
            type="button"
            onClick={() => {
              resetDemo();
              toast("Data demo dikembalikan ke kondisi awal.", "info");
            }}
            className="inline-flex items-center gap-1.5 self-start rounded-lg px-2 py-1 text-white/70 hover:bg-white/10 hover:text-white"
          >
            <LuRotateCcw className="size-3.5" /> Reset data demo
          </button>
        </div>
      </div>
    </footer>
  );
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PublicNavbar />
      <main id="konten">{children}</main>
      <PublicFooter />
    </>
  );
}
