"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { LuAward, LuCopy, LuDownload, LuEye, LuHourglass, LuShieldCheck } from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { CertificateSheet } from "@/components/portofolio-c/ui/CertificateSheet";
import { Button, ButtonLink } from "@/components/portofolio-c/ui/Button";
import { Segmented, Select } from "@/components/portofolio-c/ui/form";
import { Modal } from "@/components/portofolio-c/ui/Modal";
import { Badge, Card, EmptyState, PageHeader, ProgressBar } from "@/components/portofolio-c/ui/primitives";
import { toast } from "@/components/portofolio-c/ui/toast";
import { fmtDate, fmtShortDate, wibYear } from "@/lib/portofolio-c/format";
import { BASE } from "@/stores/portofolio-c/selectors";
import type { Certificate } from "@/types/portofolio-c";
import { certData, templateFor } from "./certificate";
import { missingRequirements, myEnrollments } from "./helpers";

type Tipe = "all" | "course" | "webinar";

export function CertificatesView() {
  const { s, user } = useApp();
  const [tipe, setTipe] = useState<Tipe>("all");
  const [year, setYear] = useState<string>("all");
  const [viewing, setViewing] = useState<Certificate>();

  const mine = useMemo(() => s.certificates.filter((c) => c.userId === user.id).sort((a, b) => Date.parse(b.issuedAt) - Date.parse(a.issuedAt)), [s.certificates, user.id]);
  const years = [...new Set(mine.map((c) => wibYear(c.issuedAt)))].sort((a, b) => b - a);
  const jpPerYear = years.map((y) => ({ y, jp: mine.filter((c) => c.status === "sah" && wibYear(c.issuedAt) === y).reduce((t, c) => t + c.snapshot.jp, 0) }));
  const list = mine.filter((c) => (tipe === "all" || c.sourceType === tipe) && (year === "all" || String(wibYear(c.issuedAt)) === year));
  const pending = useMemo(() => myEnrollments(s, user.id).filter((v) => v.e.status === "ongoing" || v.e.status === "expired"), [s, user.id]);

  const copyLink = async (c: Certificate) => {
    const url = `${window.location.origin}${BASE}/verifikasi/${c.token}`;
    try {
      await navigator.clipboard.writeText(url);
      toast("Link verifikasi disalin.");
    } catch {
      toast(url, "info");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Sertifikat saya" description="Sertifikat terbit otomatis dan dapat diverifikasi pihak ketiga lewat QR atau nomor." />

      {jpPerYear.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {jpPerYear.map(({ y, jp }) => (
            <Card key={y} className="flex items-center gap-3 px-4 py-3">
              <span className="grid size-9 place-items-center rounded-lg bg-teal-50 text-teal-700"><LuAward /></span>
              <span>
                <span className="block text-[12px] text-stone-500">Total JP {y}</span>
                <span className="font-mono text-lg font-semibold tabular-nums text-stone-900">{jp} JP</span>
              </span>
            </Card>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Segmented<Tipe> value={tipe} onChange={setTipe} options={[{ value: "all", label: "Semua" }, { value: "course", label: "Kursus" }, { value: "webinar", label: "Webinar" }]} />
        <label className="sr-only" htmlFor="filter-tahun">Tahun</label>
        <Select id="filter-tahun" value={year} onChange={(e) => setYear(e.target.value)} className="h-10 sm:w-40">
          <option value="all">Semua tahun</option>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </Select>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={<LuAward />} title="Belum ada sertifikat" description="Selesaikan kursus atau hadiri webinar untuk memperoleh sertifikat berbobot JP." action={<ButtonLink href={`${BASE}/pelatihan`}>Jelajahi pelatihan</ButtonLink>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((c) => {
            const revoked = c.status === "dicabut";
            return (
              <Card as="article" key={c.id} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <span className={`grid size-10 place-items-center rounded-xl ${revoked ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-700"}`}><LuAward className="size-5" /></span>
                  <div className="flex gap-1.5">
                    <Badge tone="neutral">{c.sourceType === "course" ? "Kursus" : "Webinar"}</Badge>
                    {revoked ? <Badge tone="rose">Dicabut</Badge> : <Badge tone="emerald"><LuShieldCheck className="size-3" /> Sah</Badge>}
                  </div>
                </div>
                <h3 className="mt-3 line-clamp-2 text-[15px] font-semibold leading-snug text-stone-900">{c.snapshot.judul}</h3>
                <p className="mt-1 font-mono text-[11.5px] text-stone-500">{c.nomor}</p>
                <p className="mt-1 text-[12.5px] text-stone-500">{c.snapshot.jp} JP · terbit {fmtShortDate(c.issuedAt)}{c.versi > 1 && ` · versi ${c.versi}`}</p>
                {revoked && <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">Dicabut {fmtShortDate(c.revokedAt)}: {c.alasanCabut}</p>}
                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  <Button size="sm" variant="secondary" onClick={() => setViewing(c)}><LuEye className="size-3.5" /> Lihat</Button>
                  {revoked ? (
                    <Button size="sm" disabled><LuDownload className="size-3.5" /> Unduh PDF</Button>
                  ) : (
                    <ButtonLink href={`${BASE}/sertifikat/${c.id}/cetak`} size="sm"><LuDownload className="size-3.5" /> Unduh PDF</ButtonLink>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => copyLink(c)}><LuCopy className="size-3.5" /> Salin link</Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {pending.length > 0 && (tipe === "all" || tipe === "course") && (
        <section aria-labelledby="belum-syarat" className="space-y-3">
          <h2 id="belum-syarat" className="text-[17px] font-bold tracking-tight text-stone-900">Belum memenuhi syarat</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {pending.map((v) => (
              <Card key={v.e.id} className="p-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-stone-100 text-stone-500"><LuHourglass /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-stone-900">{v.course.judul}</p>
                    <ProgressBar value={v.progress} className="mt-2" label="Progress" />
                    <ul className="mt-2 space-y-0.5 text-[12.5px] text-stone-600">
                      {missingRequirements(s, v).map((m) => <li key={m}>· {m}</li>)}
                    </ul>
                    {v.e.status === "ongoing" && <Link href={v.href} className="mt-2 inline-block text-[13px] font-semibold text-teal-800 hover:underline">Lanjutkan belajar →</Link>}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      <Modal open={!!viewing} onClose={() => setViewing(undefined)} title="Pratinjau sertifikat" description={viewing ? `${viewing.nomor} · ${fmtDate(viewing.issuedAt)}` : undefined} size="xl"
        footer={viewing && viewing.status === "sah" ? <ButtonLink href={`${BASE}/sertifikat/${viewing.id}/cetak`}><LuDownload className="size-4" /> Unduh PDF</ButtonLink> : undefined}>
        {viewing && <CertificateSheet data={certData(viewing)} template={templateFor(s, viewing)} instansi={s.settings.identitas.nama} />}
      </Modal>
    </div>
  );
}
