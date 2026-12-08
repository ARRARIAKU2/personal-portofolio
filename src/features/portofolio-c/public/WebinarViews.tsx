"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { LuArrowLeft, LuCalendar, LuCircleCheck, LuClock, LuHourglass, LuMonitorPlay, LuRadio, LuUsers, LuVideo } from "react-icons/lu";
import { countdown, fmtDay, fmtTime } from "@/lib/portofolio-c/format";
import { registerWebinar } from "@/stores/portofolio-c/actions";
import { BASE, currentUser, isAdmin, webinarCounts, webinarPublicStatus } from "@/stores/portofolio-c/selectors";
import { useNow, usePortal } from "@/stores/portofolio-c/store";
import type { PortalState, Webinar } from "@/types/portofolio-c";
import { CoverArt } from "@/components/portofolio-c/ui/art";
import { Button, ButtonLink } from "@/components/portofolio-c/ui/Button";
import { Segmented } from "@/components/portofolio-c/ui/form";
import { Avatar, Badge, Callout, Card, EmptyState, PageSkeleton } from "@/components/portofolio-c/ui/primitives";
import { toast } from "@/components/portofolio-c/ui/toast";
import { CompleteProfileModal } from "@/features/portofolio-c/shared/CompleteProfileModal";
import { Container, NotFoundBlock, PageIntro, WEBINAR_STATUS, WebinarCard } from "./common";

type Tab = "mendatang" | "selesai";

export function WebinarListView() {
  const s = usePortal();
  const now = useNow(30_000);
  const [tab, setTab] = useState<Tab>("mendatang");
  const { upcoming, done } = useMemo(() => {
    if (!s) return { upcoming: [], done: [] };
    const pub = s.webinars.filter((w) => w.status === "published");
    const isDone = (w: Webinar) => webinarPublicStatus(s, w, now) === "done";
    return {
      upcoming: pub.filter((w) => !isDone(w)).sort((a, b) => Date.parse(a.mulaiAt) - Date.parse(b.mulaiAt)),
      done: pub.filter(isDone).sort((a, b) => Date.parse(b.mulaiAt) - Date.parse(a.mulaiAt)),
    };
  }, [s, now]);
  if (!s) return <PageSkeleton />;
  const list = tab === "mendatang" ? upcoming : done;
  const live = upcoming.find((w) => webinarPublicStatus(s, w, now) === "live");

  return (
    <>
      <PageIntro
        kicker="Webinar"
        title="Jadwal webinar & arsip rekaman"
        description="Semua waktu dalam WIB. Kehadiran dihitung lewat tombol Gabung dan dua kode presensi; sertifikat berbobot JP terbit otomatis."
        crumbs={[{ href: BASE, label: "Beranda" }, { label: "Webinar" }]}
      />
      <Container className="py-10 md:py-12">
        {live && (
          <Link href={`${BASE}/webinar/${live.slug}`} className="mb-8 flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-4 transition-colors hover:bg-rose-50 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-center gap-3">
              <span className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-rose-600 text-white">
                <LuRadio className="size-5" />
                <span className="absolute -right-0.5 -top-0.5 size-2.5 animate-ping rounded-full bg-rose-400" aria-hidden />
              </span>
              <span>
                <span className="block text-[12px] font-semibold uppercase tracking-wider text-rose-700">Sedang berlangsung</span>
                <span className="block font-semibold text-stone-900">{live.judul}</span>
              </span>
            </span>
            <span className="text-[13px] font-semibold text-rose-700">Selesai pukul {fmtTime(live.selesaiAt)} WIB →</span>
          </Link>
        )}
        <Segmented<Tab> value={tab} onChange={setTab} options={[{ value: "mendatang", label: "Mendatang", count: upcoming.length }, { value: "selesai", label: "Selesai", count: done.length }]} />
        {list.length === 0 ? (
          <EmptyState className="mt-6" icon={<LuVideo />} title={tab === "mendatang" ? "Belum ada webinar terjadwal" : "Belum ada arsip webinar"} description="Pantau halaman ini untuk jadwal berikutnya." />
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((w) => <WebinarCard key={w.id} s={s} webinar={w} now={now} />)}
          </div>
        )}
      </Container>
    </>
  );
}

function RegisterPanel({ s, w, now }: { s: PortalState; w: Webinar; now: number }) {
  const user = currentUser(s);
  const [profileOpen, setProfileOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const status = webinarPublicStatus(s, w, now);
  const reg = user ? s.registrations.find((r) => r.webinarId === w.id && r.userId === user.id && r.status !== "batal") : undefined;
  const here = `${BASE}/webinar/${w.slug}`;

  const doRegister = () => {
    setBusy(true);
    const res = registerWebinar(w.id);
    setBusy(false);
    if (!res.ok) {
      if (res.code === "profile_incomplete") return setProfileOpen(true);
      return toast(res.error, "error");
    }
    toast(res.status === "waitlist" ? `Kuota penuh — Anda di urutan ${res.urutan} waitlist.` : "Pendaftaran berhasil. Sampai jumpa di webinar!", res.status === "waitlist" ? "info" : "success");
  };

  let body: React.ReactNode;
  if (status === "done") {
    body = reg?.status === "hadir" ? (
      <Callout tone="teal" icon={<LuCircleCheck />} title="Anda tercatat hadir">Sertifikat webinar ada di menu Sertifikat.</Callout>
    ) : (
      <p className="text-[13.5px] text-stone-600">Webinar telah selesai.{w.linkRekaman ? " Tonton rekamannya di bawah." : " Rekaman akan diunggah setelah diproses."}</p>
    );
  } else if (user && isAdmin(user)) {
    body = <Callout tone="sky">Akun admin tidak dapat mendaftar webinar.</Callout>;
  } else if (status === "live") {
    body = reg && reg.status !== "waitlist" ? (
      <>
        <ButtonLink href={`${BASE}/dashboard/webinar`} size="lg" className="w-full"><LuMonitorPlay className="size-4" /> Gabung & isi presensi</ButtonLink>
        <p className="mt-2 text-center text-[12.5px] text-stone-500">Link meeting hanya tampil di ruang peserta.</p>
      </>
    ) : (
      <Callout tone="amber" title="Sedang berlangsung">Tombol Gabung hanya untuk peserta yang sudah terdaftar.</Callout>
    );
  } else if (!user) {
    body = (
      <ButtonLink href={`${BASE}/masuk?redirect=${encodeURIComponent(here)}`} size="lg" className="w-full">
        {status === "full" ? "Masuk waitlist" : "Daftar webinar"}
      </ButtonLink>
    );
  } else if (reg?.status === "waitlist") {
    body = <Callout tone="amber" icon={<LuHourglass />} title={`Waitlist urutan ${reg.urutanWaitlist}`}>Jika ada peserta yang batal, kursi otomatis diberikan kepada Anda.</Callout>;
  } else if (reg) {
    body = (
      <>
        <Callout tone="teal" icon={<LuCircleCheck />} title="Anda sudah terdaftar">Pengingat dikirim H-1 dan 1 jam sebelum mulai.</Callout>
        <ButtonLink href={`${BASE}/dashboard/webinar`} variant="secondary" className="mt-3 w-full">Buka Webinar saya</ButtonLink>
      </>
    );
  } else {
    body = (
      <Button size="lg" className="w-full" loading={busy} onClick={() => (user.profilLengkapAt ? doRegister() : setProfileOpen(true))}>
        {status === "full" ? "Masuk waitlist" : "Daftar webinar"}
      </Button>
    );
  }

  return (
    <>
      {body}
      <CompleteProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} onDone={() => { setProfileOpen(false); doRegister(); }} />
    </>
  );
}

export function WebinarDetailView({ slug }: { slug: string }) {
  const s = usePortal();
  const now = useNow(15_000);
  if (!s) return <PageSkeleton />;
  const w = s.webinars.find((x) => x.slug === slug && x.status === "published");
  if (!w) return <NotFoundBlock title="Webinar tidak ditemukan" href={`${BASE}/webinar`} cta="Ke jadwal webinar" />;
  const status = webinarPublicStatus(s, w, now);
  const c = webinarCounts(s, w.id);
  const sisa = w.kuota != null ? Math.max(0, w.kuota - c.terdaftar) : undefined;
  const meta = WEBINAR_STATUS[status];

  return (
    <>
      <Container className="py-8 md:py-12">
        <Link href={`${BASE}/webinar`} className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-stone-500 hover:text-teal-800">
          <LuArrowLeft className="size-4" /> Semua webinar
        </Link>
        <div className="mt-6 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={meta.tone} dot>{meta.label}</Badge>
              <Badge tone="stone">{w.platform}</Badge>
              {w.jp ? <Badge tone="teal">{w.jp} JP</Badge> : null}
            </div>
            <h1 className="mt-4 text-[28px] font-bold leading-[1.15] tracking-tight text-stone-900 md:text-[40px]">{w.judul}</h1>
            <p className="mt-4 max-w-[62ch] text-[16px] leading-relaxed text-stone-600">{w.deskripsi}</p>

            {status === "done" && w.linkRekaman ? (
              <div className="mt-8 overflow-hidden rounded-3xl bg-stone-900">
                <iframe src={w.linkRekaman} title={`Rekaman ${w.judul}`} className="aspect-video w-full" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen loading="lazy" />
              </div>
            ) : (
              <CoverArt hue={w.hue} seed={w.kode} variant="webinar" className="mt-8 aspect-[21/9] rounded-3xl" />
            )}

            <h2 className="mt-12 text-lg font-bold tracking-tight text-stone-900">Narasumber</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {w.narasumber.map((n) => (
                <li key={n.nama} className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4">
                  <Avatar name={n.nama} size={48} />
                  <div>
                    <p className="font-semibold text-stone-900">{n.nama}</p>
                    <p className="text-[13px] text-stone-500">{n.jabatan}</p>
                  </div>
                </li>
              ))}
            </ul>

            <h2 className="mt-12 text-lg font-bold tracking-tight text-stone-900">Ketentuan kehadiran</h2>
            <ol className="mt-4 space-y-2.5 text-[14.5px] text-stone-700">
              <li className="flex gap-3"><span className="font-mono text-teal-700">1.</span>Buka tombol Gabung dari menu Webinar saya saat webinar berlangsung.</li>
              <li className="flex gap-3"><span className="font-mono text-teal-700">2.</span>Isi kode presensi awal (mulai s.d. 30 menit setelah mulai) dan kode presensi akhir (15 menit sebelum s.d. 30 menit setelah selesai).</li>
              {w.wajibEvaluasi && <li className="flex gap-3"><span className="font-mono text-teal-700">3.</span>Isi evaluasi singkat setelah webinar.</li>}
            </ol>
          </div>

          <aside className="lg:col-span-4">
            <Card className="sticky top-24 p-5">
              <dl className="space-y-4 text-[14px]">
                <div className="flex gap-3"><LuCalendar className="mt-0.5 size-4 shrink-0 text-teal-700" /><div><dt className="text-[12.5px] text-stone-500">Tanggal</dt><dd className="font-semibold text-stone-900">{fmtDay(w.mulaiAt)}</dd></div></div>
                <div className="flex gap-3"><LuClock className="mt-0.5 size-4 shrink-0 text-teal-700" /><div><dt className="text-[12.5px] text-stone-500">Waktu</dt><dd className="font-semibold text-stone-900">{fmtTime(w.mulaiAt)} – {fmtTime(w.selesaiAt)} WIB</dd></div></div>
                <div className="flex gap-3"><LuUsers className="mt-0.5 size-4 shrink-0 text-teal-700" /><div><dt className="text-[12.5px] text-stone-500">Peserta</dt><dd className="font-semibold text-stone-900">{c.terdaftar}{w.kuota != null && ` / ${w.kuota}`} terdaftar{c.waitlist > 0 && ` · ${c.waitlist} waitlist`}</dd></div></div>
              </dl>
              {status === "open" || status === "full" ? (
                <div className="mt-5 rounded-xl bg-stone-100 px-4 py-3 text-center">
                  <p className="text-[12px] text-stone-500">Dimulai dalam</p>
                  <p className="font-mono text-[18px] font-bold text-stone-900">{countdown(w.mulaiAt, now)}</p>
                  {sisa != null && <p className="mt-0.5 text-[12.5px] font-semibold text-stone-600">{sisa === 0 ? "Kuota penuh" : `Sisa ${sisa} kursi`}</p>}
                </div>
              ) : null}
              <div className="mt-5"><RegisterPanel s={s} w={w} now={now} /></div>
            </Card>
          </aside>
        </div>
      </Container>
    </>
  );
}
