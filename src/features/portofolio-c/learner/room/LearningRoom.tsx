"use client";
// F-09: full-screen learning room — syllabus sidebar, material viewer, prev/next,
// heartbeat while the tab is visible, course evaluation and completion banner.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { LuArrowLeft, LuArrowRight, LuBookOpen, LuCircleCheck, LuCircleDot, LuCircle, LuClipboardList, LuLock, LuMenu, LuPartyPopper, LuPlay, LuShieldAlert, LuX } from "react-icons/lu";
import { useGuard } from "@/components/portofolio-c/layout/AppShell";
import { Button, ButtonLink } from "@/components/portofolio-c/ui/Button";
import { Logo } from "@/components/portofolio-c/ui/art";
import { Callout, PageSkeleton, ProgressBar } from "@/components/portofolio-c/ui/primitives";
import { toast } from "@/components/portofolio-c/ui/toast";
import { countdown } from "@/lib/portofolio-c/format";
import { activeMaterials, courseProgress, materialState, moduleProgress } from "@/lib/portofolio-c/rules";
import { cn } from "@/lib/utils";
import { heartbeat, openMaterial, submitCourseEvaluation } from "@/stores/portofolio-c/actions";
import { BASE, batchById, courseBySlug, enrollmentForCourse, progressMap } from "@/stores/portofolio-c/selectors";
import { useNow } from "@/stores/portofolio-c/store";
import type { Material } from "@/types/portofolio-c";
import { EvaluationForm } from "../EvaluationForm";
import { materialHref } from "../helpers";
import { QuizMaterial } from "./QuizMaterial";
import { ReadingMaterial } from "./ReadingMaterial";
import { VideoMaterial } from "./VideoMaterial";

const TYPE_ICON = { reading: LuBookOpen, video: LuPlay, quiz: LuClipboardList } as const;

export function LearningRoom({ slug, materialId }: { slug: string; materialId: string }) {
  const g = useGuard("learner");
  const router = useRouter();
  const now = useNow(30_000);
  const mainRef = useRef<HTMLDivElement>(null);
  const [drawer, setDrawer] = useState(false);
  const [openErr, setOpenErr] = useState<{ code?: string; error: string }>();

  const s = g?.s;
  const user = g?.user;
  const course = s ? courseBySlug(s, slug) : undefined;
  const enrollment = s && user && course ? enrollmentForCourse(s, user.id, course.id) : undefined;
  const batch = s && enrollment ? batchById(s, enrollment.batchId) : undefined;
  const pmap = useMemo(() => (s && user ? progressMap(s, user.id) : {}), [s, user]);
  const material = batch?.modules.flatMap((m) => m.materials).find((m) => m.id === materialId);

  // Open the material (records dibukaAt / last position, enforces lock & batas waktu).
  useEffect(() => {
    if (!g || !material) return;
    const res = openMaterial(material.id);
    setOpenErr(res.ok ? undefined : { code: res.code, error: res.error });
    setDrawer(false);
    mainRef.current?.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!g, material?.id]);

  // Heartbeat: 30 s of active time while the tab is visible.
  useEffect(() => {
    if (!material || openErr) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") heartbeat(material.id, 30);
    }, 30_000);
    return () => window.clearInterval(id);
  }, [material, openErr]);

  if (!g || !s || !user) return <PageSkeleton />;

  if (!course || !enrollment || !batch || enrollment.status === "pending" || enrollment.status === "rejected") {
    return (
      <Blocked
        title={!course ? "Kursus tidak ditemukan" : enrollment?.status === "pending" ? "Pendaftaran menunggu persetujuan" : "Anda belum terdaftar di kursus ini"}
        body={!course ? "Periksa kembali tautan yang Anda buka." : enrollment?.status === "pending" ? "Admin instansi sedang meninjau pendaftaran Anda. Materi terbuka setelah disetujui." : "Daftar ke angkatan yang sedang dibuka untuk mengakses materi."}
        href={course ? `${BASE}/pelatihan/${course.slug}` : `${BASE}/pelatihan`}
        cta={course ? "Lihat halaman kursus" : "Jelajahi pelatihan"}
      />
    );
  }
  if (!material || !material.aktif) {
    return <Blocked title="Materi tidak ditemukan" body="Materi ini tidak tersedia atau sudah dinonaktifkan admin." href={`${BASE}/dashboard/kursus`} cta="Kembali ke kursus saya" />;
  }
  if (openErr?.code === "enrollment_expired") {
    return <Blocked title="Batas waktu angkatan sudah lewat" body={openErr.error} href={`${BASE}/dashboard/kursus/${enrollment.id}`} cta="Lihat progres" />;
  }
  if (openErr?.code === "not_enrolled") {
    return <Blocked title="Anda belum terdaftar" body={openErr.error} href={`${BASE}/pelatihan/${course.slug}`} cta="Lihat halaman kursus" />;
  }

  const mats = activeMaterials(batch);
  const idx = mats.findIndex((m) => m.id === material.id);
  const prev = mats[idx - 1];
  const next = mats[idx + 1];
  const progress = courseProgress(batch, pmap);
  const state = materialState(batch, material.id, pmap);
  const locked = openErr?.code === "material_locked" || (state === "terkunci" && enrollment.status !== "completed");
  const doneHere = pmap[material.id]?.status === "selesai";
  const canNext = !!next && (batch.modeUrutan === "bebas" || doneHere || enrollment.status === "completed");
  const allDone = progress >= 100;
  const needEval = allDone && batch.wajibEvaluasi && !enrollment.evaluasi;
  const daysLeft = enrollment.batasSelesai ? Math.ceil((Date.parse(enrollment.batasSelesai) - now) / 86_400_000) : Infinity;

  const syllabus = (
    <nav aria-label="Silabus" className="space-y-5 p-4">
      {batch.modules.map((mod, mi) => {
        const visible = mod.materials.filter((m) => m.aktif);
        if (!visible.length) return null;
        return (
          <div key={mod.id}>
            <div className="mb-2 flex items-baseline justify-between gap-2 px-2">
              <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-stone-500">Modul {mi + 1}</p>
              <span className="font-mono text-[11px] tabular-nums text-stone-400">{moduleProgress(mod, pmap)}%</span>
            </div>
            <p className="mb-2 px-2 text-[13.5px] font-semibold leading-snug text-stone-900">{mod.judul}</p>
            <ul className="space-y-0.5">
              {visible.map((m) => {
                const st = enrollment.status === "completed" && materialState(batch, m.id, pmap) === "terkunci" ? "belum_mulai" : materialState(batch, m.id, pmap);
                const Icon = TYPE_ICON[m.tipe];
                const current = m.id === material.id;
                const inner = (
                  <>
                    <span className={cn("grid size-6 shrink-0 place-items-center rounded-md", current ? "bg-teal-700 text-white" : "bg-stone-100 text-stone-500")}><Icon className="size-3.5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[13px] leading-snug">{m.judul}</span>
                      <span className="text-[11.5px] text-stone-400">{m.estimasiMenit} menit</span>
                    </span>
                    {st === "selesai" ? <LuCircleCheck className="size-4 shrink-0 text-emerald-600" aria-label="Selesai" /> : st === "terkunci" ? <LuLock className="size-3.5 shrink-0 text-stone-400" aria-label="Terkunci" /> : st === "berjalan" ? <LuCircleDot className="size-4 shrink-0 text-amber-500" aria-label="Berjalan" /> : <LuCircle className="size-4 shrink-0 text-stone-300" aria-label="Belum mulai" />}
                  </>
                );
                const cls = cn("flex items-start gap-2.5 rounded-lg px-2 py-2 text-left", current ? "bg-teal-50 text-teal-950" : "text-stone-700");
                return (
                  <li key={m.id}>
                    {st === "terkunci" ? (
                      <span className={cn(cls, "cursor-not-allowed opacity-60")} title="Selesaikan materi sebelumnya">{inner}</span>
                    ) : (
                      <Link href={materialHref(course, m.id)} aria-current={current ? "page" : undefined} className={cn(cls, !current && "hover:bg-stone-100")}>{inner}</Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="flex h-dvh flex-col bg-[var(--pc-bg)]">
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-stone-200 bg-white px-3 md:px-5">
        <button type="button" className="grid size-9 place-items-center rounded-lg text-stone-600 hover:bg-stone-100 lg:hidden" onClick={() => setDrawer(true)} aria-label="Buka silabus"><LuMenu /></button>
        <Link href={`${BASE}/dashboard`} className="hidden shrink-0 sm:block" aria-label="Beranda dashboard"><Logo /></Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-semibold text-stone-900">{course.judul}</p>
          <div className="mt-1 flex items-center gap-2">
            <ProgressBar value={progress} className="max-w-48 flex-1" />
            <span className="font-mono text-[11.5px] tabular-nums text-stone-500">{progress}%</span>
            {enrollment.status === "ongoing" && enrollment.batasSelesai && (
              <span className={cn("hidden text-[11.5px] md:inline", daysLeft <= 7 ? "text-rose-600" : "text-stone-500")}>· sisa {countdown(enrollment.batasSelesai, now)}</span>
            )}
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => router.push(`${BASE}/dashboard`)}><LuX className="size-4" /> <span className="hidden sm:inline">Keluar</span></Button>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-80 shrink-0 overflow-y-auto border-r border-stone-200 bg-white lg:block">{syllabus}</aside>

        {drawer && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Silabus">
            <button type="button" className="absolute inset-0 bg-stone-900/40" onClick={() => setDrawer(false)} aria-label="Tutup silabus" />
            <div className="absolute inset-y-0 left-0 w-[85%] max-w-sm overflow-y-auto bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
                <p className="font-semibold text-stone-900">Silabus</p>
                <button type="button" onClick={() => setDrawer(false)} className="grid size-8 place-items-center rounded-lg hover:bg-stone-100" aria-label="Tutup"><LuX /></button>
              </div>
              {syllabus}
            </div>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <main ref={mainRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-10" id="konten">
            {enrollment.status === "completed" && (
              <Callout tone="teal" icon={<LuPartyPopper />} title="Kursus selesai" className="mx-auto mb-6 max-w-3xl">
                Selamat! Sertifikat Anda sudah terbit. <Link href={`${BASE}/dashboard/sertifikat`} className="font-semibold underline">Lihat sertifikat</Link>
              </Callout>
            )}
            {needEval && (
              <div className="mx-auto mb-8 max-w-2xl rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
                <p className="font-semibold text-stone-900">Satu langkah lagi: evaluasi kursus</p>
                <p className="mt-1 text-[13.5px] text-stone-600">Semua materi selesai. Isi evaluasi singkat agar sertifikat dapat diterbitkan.</p>
                <div className="mt-4">
                  <EvaluationForm
                    compact
                    submitLabel="Kirim & terbitkan sertifikat"
                    onSubmit={(rating, saran) => {
                      const res = submitCourseEvaluation(batch.id, rating, saran);
                      if (!res.ok) return toast(res.error, "error");
                      toast("Terima kasih! Evaluasi terkirim.");
                    }}
                  />
                </div>
              </div>
            )}

            {locked ? (
              <div className="mx-auto max-w-md py-16 text-center">
                <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-stone-100 text-stone-500"><LuLock className="size-6" /></span>
                <h1 className="mt-4 text-xl font-bold text-stone-900">Materi masih terkunci</h1>
                <p className="mt-2 text-[14px] text-stone-600">Angkatan ini memakai urutan berurutan. Selesaikan materi sebelumnya terlebih dahulu.</p>
                {prev && <ButtonLink href={materialHref(course, prev.id)} className="mt-5"><LuArrowLeft className="size-4" /> Ke materi sebelumnya</ButtonLink>}
              </div>
            ) : (
              <MaterialView key={material.id} material={material} s={s} userId={user.id} hue={course.hue} batch={batch} course={course} pmap={pmap} mainRef={mainRef} />
            )}
          </main>

          <footer className="flex h-16 shrink-0 items-center justify-between gap-2 border-t border-stone-200 bg-white px-3 md:px-6">
            {prev ? (
              <ButtonLink href={materialHref(course, prev.id)} variant="secondary" size="sm"><LuArrowLeft className="size-4" /> <span className="hidden sm:inline">Sebelumnya</span></ButtonLink>
            ) : <span />}
            <span className="truncate text-center font-mono text-[12px] tabular-nums text-stone-500">{idx + 1} / {mats.length}</span>
            {next ? (
              canNext ? (
                <ButtonLink href={materialHref(course, next.id)} size="sm"><span className="hidden sm:inline">Berikutnya</span> <LuArrowRight className="size-4" /></ButtonLink>
              ) : (
                <Button size="sm" disabled title="Selesaikan materi ini dulu"><LuLock className="size-3.5" /> <span className="hidden sm:inline">Berikutnya</span></Button>
              )
            ) : (
              <ButtonLink href={`${BASE}/dashboard/kursus/${enrollment.id}`} size="sm" variant="secondary">Ringkasan</ButtonLink>
            )}
          </footer>
        </div>
      </div>
    </div>
  );
}

function MaterialView({ material, s, userId, hue, batch, course, pmap, mainRef }: {
  material: Material;
  s: NonNullable<ReturnType<typeof useGuard>>["s"];
  userId: string;
  hue: number;
  batch: NonNullable<ReturnType<typeof batchById>>;
  course: NonNullable<ReturnType<typeof courseBySlug>>;
  pmap: ReturnType<typeof progressMap>;
  mainRef: React.RefObject<HTMLDivElement | null>;
}) {
  if (material.tipe === "reading") return <ReadingMaterial material={material} progress={pmap[material.id]} scrollRef={mainRef} />;
  if (material.tipe === "video") return <VideoMaterial material={material} progress={pmap[material.id]} hue={hue} />;
  return <QuizMaterial s={s} userId={userId} material={material} batch={batch} course={course} />;
}

function Blocked({ title, body, href, cta }: { title: string; body: string; href: string; cta: string }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-[var(--pc-bg)] px-4">
      <div className="max-w-md text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-rose-50 text-rose-600"><LuShieldAlert className="size-6" /></span>
        <p className="mt-4 font-mono text-[12px] text-stone-400">403</p>
        <h1 className="mt-1 text-xl font-bold text-stone-900">{title}</h1>
        <p className="mt-2 text-[14px] text-stone-600">{body}</p>
        <div className="mt-6 flex justify-center gap-2">
          <ButtonLink href={href}>{cta}</ButtonLink>
          <ButtonLink href={`${BASE}/dashboard`} variant="ghost">Dashboard</ButtonLink>
        </div>
      </div>
    </div>
  );
}
