"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  LuArrowLeft,
  LuArrowRight,
  LuBookOpen,
  LuCalendar,
  LuCircleCheck,
  LuClipboardCheck,
  LuClock,
  LuFileText,
  LuHourglass,
  LuLayers,
  LuListChecks,
  LuMonitorPlay,
  LuSearch,
  LuTarget,
  LuUsers,
} from "react-icons/lu";
import { cn } from "@/lib/utils";
import { fmtDate, fmtNumber } from "@/lib/portofolio-c/format";
import { activeMaterials, nextOpenMaterial } from "@/lib/portofolio-c/rules";
import { enroll } from "@/stores/portofolio-c/actions";
import {
  BASE,
  batchById,
  courseBySlug,
  courseStats,
  currentUser,
  enrollmentForCourse,
  enrollmentProgress,
  isAdmin,
  openBatch,
  progressMap,
} from "@/stores/portofolio-c/selectors";
import { useNow, usePortal } from "@/stores/portofolio-c/store";
import type { CourseBatch, CourseLevel, Material, PortalState } from "@/types/portofolio-c";
import { CoverArt } from "@/components/portofolio-c/ui/art";
import { Button, ButtonLink } from "@/components/portofolio-c/ui/Button";
import { Segmented, Select } from "@/components/portofolio-c/ui/form";
import { Badge, Callout, Card, EmptyState, PageSkeleton, ProgressBar } from "@/components/portofolio-c/ui/primitives";
import { toast } from "@/components/portofolio-c/ui/toast";
import { CompleteProfileModal } from "@/features/portofolio-c/shared/CompleteProfileModal";
import { Container, CourseCard, NotFoundBlock, PageIntro } from "./common";

// ================================================================ Catalog

type Level = "Semua" | CourseLevel;
type Sort = "terbaru" | "terpopuler";

export function CatalogView() {
  const s = usePortal();
  const [q, setQ] = useState("");
  const [kategori, setKategori] = useState("");
  const [level, setLevel] = useState<Level>("Semua");
  const [sort, setSort] = useState<Sort>("terbaru");

  const published = useMemo(() => (s ? s.courses.filter((c) => c.status === "published") : []), [s]);
  const list = useMemo(() => {
    if (!s) return [];
    const term = q.trim().toLowerCase();
    const rows = published.filter(
      (c) => (!kategori || c.kategori === kategori) && (level === "Semua" || c.level === level) && (!term || `${c.judul} ${c.deskripsi} ${c.kode}`.toLowerCase().includes(term)),
    );
    return rows.sort((a, b) => (sort === "terbaru" ? Date.parse(b.createdAt) - Date.parse(a.createdAt) : courseStats(s, b.id).peserta - courseStats(s, a.id).peserta));
  }, [s, published, q, kategori, level, sort]);

  if (!s) return <PageSkeleton />;
  const categories = Array.from(new Set([...s.settings.masterData.kategoriKursus, ...published.map((c) => c.kategori)]));
  const totalJp = published.reduce((t, c) => t + c.jp, 0);
  const filtered = q || kategori || level !== "Semua";

  return (
    <>
      <PageIntro
        kicker="Pelatihan"
        title="Katalog pelatihan daring"
        description="Pelatihan gratis untuk ASN dan masyarakat. Selesaikan materi, lulus kuis, dan dapatkan e-sertifikat berbobot JP."
        crumbs={[{ href: BASE, label: "Beranda" }, { label: "Pelatihan" }]}
      >
        <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-3 text-[13.5px] text-stone-600">
          <div><dt className="inline">Pelatihan tersedia: </dt><dd className="inline font-mono font-semibold text-stone-900">{published.length}</dd></div>
          <div><dt className="inline">Total bobot: </dt><dd className="inline font-mono font-semibold text-stone-900">{totalJp} JP</dd></div>
        </dl>
      </PageIntro>
      <Container className="py-10 md:py-12">
        <div className="grid gap-3 rounded-2xl border border-stone-200 bg-white p-3 md:grid-cols-[1fr_220px_180px] md:items-center">
          <label className="relative block">
            <span className="sr-only">Cari pelatihan</span>
            <LuSearch className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari judul pelatihan…" className="h-11 w-full rounded-xl border border-stone-300 bg-white pl-10 pr-3 text-[14px] focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20" />
          </label>
          <Select aria-label="Kategori" value={kategori} onChange={(e) => setKategori(e.target.value)}>
            <option value="">Semua kategori</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Select aria-label="Urutkan" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="terbaru">Terbaru</option>
            <option value="terpopuler">Terpopuler</option>
          </Select>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Segmented<Level> size="sm" value={level} onChange={setLevel} options={(["Semua", "Dasar", "Menengah", "Lanjut"] as Level[]).map((l) => ({ value: l, label: l }))} />
          <p className="text-[13px] text-stone-500" aria-live="polite">
            {list.length} pelatihan
            {filtered && (
              <button type="button" className="ml-3 font-semibold text-teal-700 hover:text-teal-900" onClick={() => { setQ(""); setKategori(""); setLevel("Semua"); }}>
                Hapus filter
              </button>
            )}
          </p>
        </div>
        {list.length === 0 ? (
          <EmptyState className="mt-6" icon={<LuSearch />} title="Belum ada pelatihan yang cocok" description="Ubah kata kunci atau filter untuk melihat pelatihan lain." />
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((c) => <CourseCard key={c.id} s={s} course={c} />)}
          </div>
        )}
      </Container>
    </>
  );
}

// ================================================================= Detail

const TYPE_META: Record<Material["tipe"], { label: string; icon: typeof LuFileText }> = {
  reading: { label: "Bacaan", icon: LuFileText },
  video: { label: "Video", icon: LuMonitorPlay },
  quiz: { label: "Quiz", icon: LuClipboardCheck },
};

function quizLabel(m: Material) {
  const j = m.quiz?.jenis;
  return j === "pre" ? "Pre-test" : j === "post" ? "Post-test" : "Kuis modul";
}

function deadlineText(b: CourseBatch) {
  if (b.batasSelesai) return fmtDate(b.batasSelesai);
  if (b.batasHari) return `${b.batasHari} hari sejak enroll`;
  return "Tanpa batas waktu";
}

function Syllabus({ batch }: { batch: CourseBatch }) {
  let n = 0;
  return (
    <ol className="space-y-4">
      {batch.modules.map((mod, mi) => {
        const mats = mod.materials.filter((m) => m.aktif);
        return (
          <li key={mod.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <div className="flex items-start justify-between gap-4 border-b border-stone-100 bg-stone-50/70 px-5 py-4">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-wider text-teal-700">Modul {mi + 1}</p>
                <h3 className="mt-0.5 font-semibold text-stone-900">{mod.judul}</h3>
                <p className="text-[13px] text-stone-500">{mod.deskripsi}</p>
              </div>
              <span className="shrink-0 text-[12.5px] text-stone-500">{mats.length} materi</span>
            </div>
            <ul className="divide-y divide-stone-100">
              {mats.map((m) => {
                n += 1;
                const meta = TYPE_META[m.tipe];
                return (
                  <li key={m.id} className="flex items-center gap-3 px-5 py-3 text-[14px]">
                    <span className="w-5 font-mono text-[12px] text-stone-400">{String(n).padStart(2, "0")}</span>
                    <meta.icon className="size-4 shrink-0 text-stone-400" aria-hidden />
                    <span className="min-w-0 flex-1 text-stone-800">{m.judul}</span>
                    <span className="hidden text-[12.5px] text-stone-500 sm:inline">{m.tipe === "quiz" ? quizLabel(m) : meta.label}</span>
                    <span className="w-14 text-right font-mono text-[12px] text-stone-400">{m.estimasiMenit} mnt</span>
                  </li>
                );
              })}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}

function EnrollPanel({ s, courseId, slug, batch }: { s: PortalState; courseId: string; slug: string; batch: CourseBatch }) {
  const router = useRouter();
  const now = useNow(60_000);
  const user = currentUser(s);
  const [profileOpen, setProfileOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const e = user ? enrollmentForCourse(s, user.id, courseId) : undefined;
  const here = `${BASE}/pelatihan/${slug}`;

  const doEnroll = () => {
    setBusy(true);
    const res = enroll(courseId);
    setBusy(false);
    if (!res.ok) {
      if (res.code === "profile_incomplete") return setProfileOpen(true);
      return toast(res.error, "error");
    }
    if (res.status === "pending") return toast("Pengajuan terkirim. Menunggu persetujuan admin.", "info");
    toast("Berhasil terdaftar. Selamat belajar!");
    if (res.materialId) router.push(`${BASE}/belajar/${slug}/${res.materialId}`);
  };

  const taken = s.enrollments.filter((x) => x.batchId === batch.id && x.status !== "rejected").length;
  const notOpenYet = batch.daftarMulai && now < Date.parse(batch.daftarMulai);
  const closed = batch.daftarSelesai && now > Date.parse(batch.daftarSelesai);
  const full = batch.kuota != null && taken >= batch.kuota;

  let action: React.ReactNode;
  if (!user) {
    action = (
      <>
        <ButtonLink href={`${BASE}/masuk?redirect=${encodeURIComponent(here)}`} size="lg" className="w-full">Ikuti Pelatihan</ButtonLink>
        <p className="mt-2 text-center text-[12.5px] text-stone-500">Masuk atau <Link href={`${BASE}/daftar`} className="font-semibold text-teal-700 hover:underline">daftar akun</Link> untuk mengikuti.</p>
      </>
    );
  } else if (isAdmin(user)) {
    action = <Callout tone="sky">Akun admin tidak dapat mengikuti pelatihan. Gunakan pratinjau di panel admin.</Callout>;
  } else if (e?.status === "completed") {
    action = (
      <>
        <Callout tone="teal" icon={<LuCircleCheck />} title="Anda sudah lulus pelatihan ini">Selesai {fmtDate(e.completedAt)}.</Callout>
        <ButtonLink href={`${BASE}/dashboard/sertifikat`} variant="secondary" size="lg" className="mt-3 w-full">Lihat sertifikat</ButtonLink>
      </>
    );
  } else if (e?.status === "ongoing") {
    const b = batchById(s, e.batchId)!;
    const pct = enrollmentProgress(s, e);
    const target = e.lastMaterialId ?? nextOpenMaterial(b, progressMap(s, user.id))?.id ?? activeMaterials(b)[0]?.id;
    action = (
      <>
        <div className="mb-4">
          <div className="mb-1.5 flex justify-between text-[13px]"><span className="text-stone-600">Progress Anda</span><span className="font-mono font-semibold text-stone-900">{pct}%</span></div>
          <ProgressBar value={pct} label="Progress pelatihan" />
          {e.batasSelesai && <p className="mt-2 text-[12.5px] text-stone-500">Batas selesai {fmtDate(e.batasSelesai)}</p>}
        </div>
        <ButtonLink href={`${BASE}/belajar/${slug}/${target}`} size="lg" className="w-full">Lanjutkan Belajar <LuArrowRight className="size-4" /></ButtonLink>
      </>
    );
  } else if (e?.status === "pending") {
    action = <Callout tone="amber" icon={<LuHourglass />} title="Menunggu persetujuan">Pengajuan Anda dikirim {fmtDate(e.enrolledAt)}. Kami kabari lewat notifikasi dan email.</Callout>;
  } else if (e?.status === "expired") {
    action = <Callout tone="rose" title="Batas waktu terlewati">Progress Anda tersimpan, tetapi materi tidak bisa dibuka. Hubungi admin untuk perpanjangan.</Callout>;
  } else if (user.profilLengkapAt && batch.target === "asn" && user.kategori !== "asn") {
    action = <Callout tone="amber" title="Tidak memenuhi target peserta">Pelatihan ini khusus ASN sesuai target peserta angkatan.</Callout>;
  } else if (notOpenYet || closed) {
    action = <Callout tone="amber" title="Pendaftaran ditutup">{notOpenYet ? `Pendaftaran dibuka ${fmtDate(batch.daftarMulai)}.` : `Pendaftaran berakhir ${fmtDate(batch.daftarSelesai)}.`}</Callout>;
  } else if (full) {
    action = <Callout tone="amber" title="Kuota penuh">Kuota angkatan ini sudah terisi.</Callout>;
  } else {
    action = (
      <>
        <Button size="lg" className="w-full" loading={busy} onClick={() => (user.profilLengkapAt ? doEnroll() : setProfileOpen(true))}>
          {batch.approvalEnroll ? "Ajukan Pendaftaran" : "Ikuti Pelatihan"}
        </Button>
        {batch.approvalEnroll && <p className="mt-2 text-center text-[12.5px] text-stone-500">Angkatan ini memerlukan persetujuan admin.</p>}
      </>
    );
  }

  return (
    <>
      {action}
      <CompleteProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        onDone={() => {
          setProfileOpen(false);
          toast("Profil tersimpan.");
          doEnroll();
        }}
      />
    </>
  );
}

export function CourseDetailView({ slug }: { slug: string }) {
  const s = usePortal();
  if (!s) return <PageSkeleton />;
  const course = courseBySlug(s, slug);
  if (!course || course.status !== "published") return <NotFoundBlock title="Pelatihan tidak ditemukan" description="Pelatihan ini tidak tersedia atau sudah diarsipkan." href={`${BASE}/pelatihan`} cta="Ke katalog pelatihan" />;
  const batch = openBatch(s, course.id);
  const st = courseStats(s, course.id);
  const taken = batch ? s.enrollments.filter((x) => x.batchId === batch.id && x.status !== "rejected").length : 0;
  const hasPost = batch ? activeMaterials(batch).some((m) => m.quiz && m.quiz.jenis !== "pre") : false;

  return (
    <>
      <section className="border-b border-stone-200/80">
        <Container className="py-8 md:py-12">
          <Link href={`${BASE}/pelatihan`} className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-stone-500 hover:text-teal-800">
            <LuArrowLeft className="size-4" /> Katalog pelatihan
          </Link>
          <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap gap-1.5">
                <Badge tone="teal">{course.kategori}</Badge>
                <Badge tone="stone">{course.level}</Badge>
                {batch?.approvalEnroll && <Badge tone="amber">Perlu persetujuan</Badge>}
                {batch?.target === "asn" && <Badge tone="violet">Khusus ASN</Badge>}
              </div>
              <h1 className="mt-4 text-[30px] font-bold leading-[1.12] tracking-tight text-stone-900 md:text-[42px]">{course.judul}</h1>
              <p className="mt-4 max-w-[60ch] text-[16px] leading-relaxed text-stone-600">{course.deskripsi}</p>
              <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-[13.5px] text-stone-600">
                <div className="flex items-center gap-2"><LuClock className="size-4 text-teal-700" /><dt className="sr-only">Bobot</dt><dd><b className="font-mono text-stone-900">{course.jp}</b> JP</dd></div>
                <div className="flex items-center gap-2"><LuLayers className="size-4 text-teal-700" /><dt className="sr-only">Modul</dt><dd>{st.modul} modul · {st.materi} materi</dd></div>
                <div className="flex items-center gap-2"><LuBookOpen className="size-4 text-teal-700" /><dt className="sr-only">Durasi</dt><dd>± {st.menit} menit</dd></div>
                <div className="flex items-center gap-2"><LuUsers className="size-4 text-teal-700" /><dt className="sr-only">Peserta</dt><dd>{fmtNumber(st.peserta)} peserta</dd></div>
              </dl>
            </div>
            <div className="lg:col-span-5">
              <CoverArt hue={course.hue} seed={course.kode} label={course.kode} className="aspect-[16/10] rounded-3xl" />
            </div>
          </div>
        </Container>
      </section>

      <Container className="grid gap-10 py-10 lg:grid-cols-12 lg:py-14">
        <div className="space-y-12 lg:col-span-8">
          <section>
            <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-stone-900"><LuTarget className="size-5 text-teal-700" /> Tujuan pembelajaran</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {course.tujuan.map((t) => (
                <li key={t} className="flex gap-3 rounded-xl border border-stone-200 bg-white p-4 text-[14px] text-stone-700">
                  <LuCircleCheck className="mt-0.5 size-4 shrink-0 text-teal-700" />
                  {t}
                </li>
              ))}
            </ul>
          </section>
          {batch && (
            <section>
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-stone-900"><LuListChecks className="size-5 text-teal-700" /> Silabus</h2>
              <p className="mt-1 text-[13.5px] text-stone-500">Isi materi terbuka setelah Anda masuk dan terdaftar.{batch.modeUrutan === "berurutan" && " Materi dibuka berurutan."}</p>
              <div className="mt-5"><Syllabus batch={batch} /></div>
            </section>
          )}
          {batch && (
            <section>
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-stone-900"><LuClipboardCheck className="size-5 text-teal-700" /> Syarat kelulusan</h2>
              <ol className="mt-4 space-y-2.5 text-[14.5px] text-stone-700">
                <li className="flex gap-3"><span className="font-mono text-teal-700">1.</span>Menyelesaikan seluruh materi bacaan dan video (video ditonton minimal {activeMaterials(batch).find((m) => m.video)?.video?.ambang ?? s.settings.pembelajaran.ambangVideo}%).</li>
                {hasPost && <li className="flex gap-3"><span className="font-mono text-teal-700">2.</span>Lulus post-test dan kuis modul dengan nilai minimal {batch.kkm} (KKM). Pre-test tidak menentukan kelulusan.</li>}
                {batch.wajibEvaluasi && <li className="flex gap-3"><span className="font-mono text-teal-700">{hasPost ? 3 : 2}.</span>Mengisi evaluasi pelatihan.</li>}
                <li className="flex gap-3"><span className="font-mono text-teal-700">{1 + (hasPost ? 1 : 0) + (batch.wajibEvaluasi ? 1 : 0) + 1}.</span>Selesai sebelum batas waktu angkatan.</li>
              </ol>
              <p className="mt-4 text-[13px] text-stone-500">Sertifikat {course.jp} JP terbit otomatis setelah semua syarat terpenuhi.</p>
            </section>
          )}
        </div>

        <aside className="lg:col-span-4">
          <Card className="sticky top-24 p-5">
            {batch ? (
              <>
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-teal-700">Angkatan aktif</p>
                <p className="mt-1 text-[18px] font-bold tracking-tight text-stone-900">{batch.label}</p>
                <dl className="mt-4 divide-y divide-stone-100 border-y border-stone-100 text-[13.5px]">
                  <Row icon={<LuCalendar />} label="Periode daftar" value={batch.daftarMulai || batch.daftarSelesai ? `${fmtDate(batch.daftarMulai, { day: "numeric", month: "short" })} – ${fmtDate(batch.daftarSelesai, { day: "numeric", month: "short", year: "numeric" })}` : "Selama angkatan dibuka"} />
                  <Row icon={<LuHourglass />} label="Batas selesai" value={deadlineText(batch)} />
                  <Row icon={<LuUsers />} label="Kuota" value={batch.kuota != null ? `${taken} / ${batch.kuota}` : "Tidak dibatasi"} />
                  <Row icon={<LuTarget />} label="Target peserta" value={batch.target === "asn" ? "Khusus ASN" : "ASN & masyarakat"} />
                  <Row icon={<LuClipboardCheck />} label="Persetujuan" value={batch.approvalEnroll ? "Perlu persetujuan admin" : "Langsung aktif"} />
                </dl>
                <div className="mt-5"><EnrollPanel s={s} courseId={course.id} slug={course.slug} batch={batch} /></div>
              </>
            ) : (
              <Callout tone="amber" title="Belum ada angkatan dibuka">Pantau halaman ini atau menu Berita untuk jadwal angkatan berikutnya.</Callout>
            )}
          </Card>
        </aside>
      </Container>
    </>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className={cn("flex items-start justify-between gap-3 py-2.5")}>
      <dt className="flex items-center gap-2 text-stone-500"><span className="text-stone-400">{icon}</span>{label}</dt>
      <dd className="text-right font-medium text-stone-800">{value}</dd>
    </div>
  );
}
