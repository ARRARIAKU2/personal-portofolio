"use client";
// Authenticated shell shared by the learner area (/dashboard) and the admin
// panel (/admin). Includes the route guard (session, role, admin 2FA — BR-13),
// role-filtered sidebar, and the notification bell (F-16).
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { LuBell, LuCheckCheck, LuExternalLink, LuLogOut, LuMenu, LuX } from "react-icons/lu";
import { cn } from "@/lib/utils";
import { relativeTime } from "@/lib/portofolio-c/format";
import { ADMIN_NAV, LEARNER_NAV, ROLE_LABEL, type AppNavItem } from "@/features/portofolio-c/shared/nav";
import { logout, markAllNotificationsRead, markNotificationRead } from "@/stores/portofolio-c/actions";
import { BASE, currentUser, isAdmin, unreadCount } from "@/stores/portofolio-c/selectors";
import { usePortal } from "@/stores/portofolio-c/store";
import type { PortalState, User } from "@/types/portofolio-c";
import { Logo } from "../ui/art";
import { Avatar, Badge, PageSkeleton } from "../ui/primitives";

type Area = "learner" | "admin";

const AppCtx = createContext<{ s: PortalState; user: User } | null>(null);

/**
 * Inside /dashboard and /admin pages: the live state and the signed-in user.
 * The shell only renders its children once the guard passed, so this is non-null.
 */
export function useApp(): { s: PortalState; user: User } {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp must be used inside <AppShell>");
  return ctx;
}

/** Returns the state + user once the session satisfies the area's rules; redirects otherwise. */
export function useGuard(area: Area): { s: PortalState; user: User } | null {
  const s = usePortal();
  const router = useRouter();
  const pathname = usePathname();
  const user = s ? currentUser(s) : undefined;
  const ok =
    !!s &&
    !!user &&
    user.status === "active" &&
    (area === "admin" ? isAdmin(user) && !!s.session?.twoFactorPassed : user.role === "user");

  useEffect(() => {
    if (!s || ok) return;
    if (!user) router.replace(`${BASE}/masuk?redirect=${encodeURIComponent(pathname)}`);
    else if (area === "admin") router.replace(isAdmin(user) ? `${BASE}/masuk?redirect=${encodeURIComponent(pathname)}` : `${BASE}/dashboard`);
    else router.replace(`${BASE}/admin`);
  }, [s, ok, user, area, router, pathname]);

  return ok ? { s: s!, user: user! } : null;
}

function NotificationBell({ s, user }: { s: PortalState; user: User }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const items = useMemo(() => s.notifications.filter((n) => n.userId === user.id).slice(0, 12), [s.notifications, user.id]);
  const unread = unreadCount(s, user.id);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} className="relative grid size-10 place-items-center rounded-xl text-stone-600 hover:bg-stone-100 hover:text-stone-900" aria-label={`Notifikasi, ${unread} belum dibaca`} aria-expanded={open}>
        <LuBell className="size-[18px]" />
        {unread > 0 && <span className="absolute right-1.5 top-1.5 grid min-w-[18px] place-items-center rounded-full bg-amber-400 px-1 text-[10.5px] font-bold text-teal-950 tabular-nums">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl shadow-stone-900/10">
          <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
            <p className="font-semibold text-stone-900">Notifikasi</p>
            <button type="button" onClick={() => markAllNotificationsRead()} disabled={!unread} className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-teal-700 hover:text-teal-900 disabled:text-stone-400">
              <LuCheckCheck className="size-3.5" /> Tandai semua dibaca
            </button>
          </div>
          <ul className="pc-scroll max-h-[420px] overflow-y-auto">
            {items.length === 0 && <li className="px-4 py-8 text-center text-sm text-stone-500">Belum ada notifikasi.</li>}
            {items.map((n) => {
              const body = (
                <>
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.readAt ? "bg-transparent" : "bg-amber-400")} aria-hidden />
                  <span className="min-w-0">
                    <span className="block text-[13.5px] font-semibold text-stone-900">{n.judul}</span>
                    <span className="mt-0.5 block text-[13px] leading-snug text-stone-600">{n.isi}</span>
                    <span className="mt-1 block text-[11.5px] text-stone-400">{relativeTime(n.at)}</span>
                  </span>
                </>
              );
              const cls = "flex gap-3 px-4 py-3 text-left hover:bg-stone-50 w-full";
              return (
                <li key={n.id} className="border-b border-stone-100 last:border-0">
                  {n.href ? (
                    <Link href={n.href} className={cls} onClick={() => { markNotificationRead(n.id); setOpen(false); }}>{body}</Link>
                  ) : (
                    <button type="button" className={cls} onClick={() => markNotificationRead(n.id)}>{body}</button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

function SideNav({ items, pathname, onNavigate }: { items: AppNavItem[]; pathname: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Menu" className="flex flex-col gap-0.5">
      {items.map((item) => {
        const root = item.href === `${BASE}/admin` || item.href === `${BASE}/dashboard`;
        const active = root ? pathname === item.href : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-semibold transition-colors",
              active ? "bg-teal-800 text-white shadow-sm" : "text-stone-600 hover:bg-stone-200/50 hover:text-stone-900",
            )}
          >
            <Icon className={cn("size-[18px] shrink-0", active ? "text-amber-300" : "text-stone-400")} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ area, children }: { area: Area; children: React.ReactNode }) {
  const guard = useGuard(area);
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  if (!guard) return <PageSkeleton />;
  const { s, user } = guard;
  const items = (area === "admin" ? ADMIN_NAV : LEARNER_NAV).filter((i) => !i.roles || i.roles.includes(user.role));

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Link href={BASE} aria-label="Ke beranda portal"><Logo compact /></Link>
      </div>
      <div className="px-3 pb-3">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400">{area === "admin" ? "Panel admin" : "Ruang peserta"}</p>
        <SideNav items={items} pathname={pathname} onNavigate={() => setOpen(false)} />
      </div>
      <div className="mt-auto space-y-2 p-3">
        <Link href={BASE} className="flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-medium text-stone-500 hover:bg-stone-200/50 hover:text-stone-800">
          <LuExternalLink className="size-4" /> Lihat situs publik
        </Link>
        <div className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-2.5">
          <Avatar name={user.nama} size={36} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-semibold text-stone-900">{user.nama}</p>
            <p className="truncate text-[12px] text-stone-500">{ROLE_LABEL[user.role]}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              router.push(`${BASE}/masuk`);
            }}
            className="grid size-8 place-items-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-rose-600"
            aria-label="Keluar"
            title="Keluar"
          >
            <LuLogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-[100dvh] border-r border-stone-200 bg-[#efeee9] lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-stone-900/40" onClick={() => setOpen(false)} aria-hidden />
          <aside className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw] bg-[#efeee9] shadow-2xl">
            <button type="button" onClick={() => setOpen(false)} className="absolute right-3 top-3.5 grid size-9 place-items-center rounded-lg text-stone-600 hover:bg-stone-200" aria-label="Tutup menu"><LuX className="size-5" /></button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="min-w-0">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-stone-200 bg-[var(--pc-bg)]/90 px-4 backdrop-blur-md md:px-8">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setOpen(true)} className="grid size-10 place-items-center rounded-xl text-stone-700 hover:bg-stone-100 lg:hidden" aria-label="Buka menu"><LuMenu className="size-5" /></button>
            <span className="lg:hidden"><Logo compact /></span>
            {area === "admin" && (
              <Badge tone={user.role === "super_admin" ? "violet" : "sky"} className="hidden sm:inline-flex" dot>
                {ROLE_LABEL[user.role]} · 2FA aktif
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1">
            {area === "learner" && <NotificationBell s={s} user={user} />}
            <span className="hidden items-center gap-2 pl-2 sm:flex">
              <Avatar name={user.nama} size={32} />
            </span>
          </div>
        </header>
        <main id="konten" className="mx-auto w-full max-w-[1280px] px-4 py-6 md:px-8 md:py-8">
          <AppCtx.Provider value={guard}>{children}</AppCtx.Provider>
        </main>
      </div>
    </div>
  );
}
