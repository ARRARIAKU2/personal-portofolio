"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LuBadgeCheck, LuQrCode, LuSearch, LuSearchX, LuShieldX } from "react-icons/lu";
import { fmtDate } from "@/lib/portofolio-c/format";
import { DEMO_CERT_TOKENS } from "@/mocks/portofolio-c/seed";
import { BASE } from "@/stores/portofolio-c/selectors";
import { usePortal } from "@/stores/portofolio-c/store";
import type { Certificate, PortalState } from "@/types/portofolio-c";
import { Button } from "@/components/portofolio-c/ui/Button";
import { CertificateSheet } from "@/components/portofolio-c/ui/CertificateSheet";
import { Card, PageSkeleton } from "@/components/portofolio-c/ui/primitives";
import { Container, PageIntro } from "./common";

function findCert(s: PortalState, kode: string): Certificate | undefined {
  const k = kode.trim();
  return s.certificates.find((c) => c.token === k) ?? s.certificates.find((c) => c.nomor.toLowerCase() === k.toLowerCase());
}

function templateFor(s: PortalState, c: Certificate) {
  const id = c.sourceType === "course" ? s.batches.find((b) => b.id === c.batchId)?.certTemplateId : s.webinars.find((w) => w.id === c.sourceId)?.certTemplateId;
  return s.templates.find((t) => t.id === id) ?? s.templates[0];
}

function SearchForm({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const v = value.trim();
        if (!v) return;
        // Tokens get their own URL (as encoded in the QR); numbers contain "/" so go in the query.
        router.push(v.includes("/") ? `${BASE}/verifikasi?nomor=${encodeURIComponent(v)}` : `${BASE}/verifikasi/${encodeURIComponent(v)}`);
      }}
      className="mt-8 flex max-w-2xl flex-col gap-2 sm:flex-row"
      role="search"
    >
      <label className="relative block flex-1">
        <span className="sr-only">Nomor sertifikat atau kode QR</span>
        <LuSearch className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="BPSDM-ARN/LIT-DIG/2026/00142 atau kode QR"
          className="h-12 w-full rounded-xl border border-stone-300 bg-white pl-11 pr-3 font-mono text-[14px] focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
        />
      </label>
      <Button type="submit" size="lg">Verifikasi</Button>
    </form>
  );
}

export function VerifyResult({ s, kode }: { s: PortalState; kode: string }) {
  const c = findCert(s, kode);
  if (!c) {
    return (
      <Card className="flex flex-col items-start gap-4 border-stone-300 p-6 sm:flex-row" role="status">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-stone-100 text-2xl text-stone-500"><LuSearchX /></span>
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wider text-stone-500">Hasil verifikasi</p>
          <h2 className="mt-0.5 text-xl font-bold text-stone-900">Sertifikat tidak ditemukan</h2>
          <p className="mt-1 text-[14px] text-stone-600">Periksa ulang nomor sertifikat (termasuk tanda “/”) atau pindai ulang kode QR. Kode yang dicari: <span className="break-all font-mono">{kode}</span></p>
        </div>
      </Card>
    );
  }
  const revoked = c.status === "dicabut";
  const t = templateFor(s, c);
  const rows: [string, React.ReactNode][] = [
    ["Nama peserta", c.snapshot.nama],
    ["NIP", c.snapshot.nipMasked ?? "—"],
    [c.sourceType === "course" ? "Pelatihan" : "Webinar", c.snapshot.judul],
    ["Bobot", `${c.snapshot.jp} JP`],
    ["Tanggal terbit", fmtDate(c.issuedAt)],
    ["Nomor", <span key="n" className="break-all font-mono text-[13px]">{c.nomor}</span>],
    ["Versi", `v${c.versi}${c.versi > 1 ? " (terbaru)" : ""}`],
  ];
  return (
    <div className="grid gap-8 lg:grid-cols-12" role="status">
      <Card className={`overflow-hidden lg:col-span-5 ${revoked ? "border-rose-200" : "border-emerald-200"}`}>
        <div className={`flex items-center gap-4 px-6 py-5 ${revoked ? "bg-rose-50" : "bg-emerald-50"}`}>
          <span className={`grid size-12 shrink-0 place-items-center rounded-2xl text-2xl text-white ${revoked ? "bg-rose-600" : "bg-emerald-600"}`}>{revoked ? <LuShieldX /> : <LuBadgeCheck />}</span>
          <div>
            <p className={`text-[12px] font-semibold uppercase tracking-wider ${revoked ? "text-rose-700" : "text-emerald-700"}`}>Status sertifikat</p>
            <p className={`text-2xl font-extrabold tracking-tight ${revoked ? "text-rose-700" : "text-emerald-800"}`}>{revoked ? "Tidak sah" : "Sah"}</p>
          </div>
        </div>
        {revoked && (
          <div className="border-b border-rose-100 px-6 py-4 text-[14px] text-rose-900">
            <p className="font-semibold">Dicabut pada {fmtDate(c.revokedAt)}</p>
            <p className="mt-0.5">Alasan: {c.alasanCabut}</p>
          </div>
        )}
        <dl className="divide-y divide-stone-100 px-6 text-[14px]">
          {rows.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[120px_1fr] gap-3 py-3">
              <dt className="text-stone-500">{k}</dt>
              <dd className="font-medium text-stone-900">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="border-t border-stone-100 px-6 py-4 text-[12.5px] text-stone-500">
          Diterbitkan oleh {s.settings.identitas.nama}. Data pribadi lain (NIK, email, no. HP) tidak ditampilkan.
        </p>
      </Card>
      <div className="lg:col-span-7">
        {t && (
          <CertificateSheet
            data={{ ...c.snapshot, tanggal: c.issuedAt, nomor: c.nomor, token: c.token, jenis: c.sourceType, revoked }}
            template={t}
            instansi={s.settings.identitas.nama}
          />
        )}
        <p className="mt-3 text-center text-[12.5px] text-stone-500">Pratinjau sesuai data yang tercetak pada sertifikat.</p>
      </div>
    </div>
  );
}

function Examples({ s }: { s: PortalState }) {
  const valid = s.certificates.find((c) => c.token === DEMO_CERT_TOKENS.valid);
  return (
    <div className="mt-6 flex flex-wrap items-center gap-2 text-[13px] text-stone-500">
      <span>Coba contoh demo:</span>
      <Link href={`${BASE}/verifikasi/${DEMO_CERT_TOKENS.valid}`} className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-semibold text-emerald-800 hover:bg-emerald-100">QR sertifikat sah</Link>
      <Link href={`${BASE}/verifikasi/${DEMO_CERT_TOKENS.revoked}`} className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 font-semibold text-rose-700 hover:bg-rose-100">QR sertifikat dicabut</Link>
      {valid && <Link href={`${BASE}/verifikasi?nomor=${encodeURIComponent(valid.nomor)}`} className="rounded-full border border-stone-300 bg-white px-3 py-1 font-semibold text-stone-700 hover:bg-stone-50">Cari via nomor</Link>}
    </div>
  );
}

export function VerifyView() {
  const s = usePortal();
  const params = useSearchParams();
  const nomor = params.get("nomor") ?? "";
  if (!s) return <PageSkeleton />;
  return (
    <>
      <PageIntro
        kicker="Verifikasi sertifikat"
        title="Cek keaslian e-sertifikat"
        description="Untuk BKD, atasan, atau panitia seleksi. Ketik nomor sertifikat, atau pindai kode QR pada sertifikat untuk langsung membuka hasil verifikasi."
        crumbs={[{ href: BASE, label: "Beranda" }, { label: "Verifikasi" }]}
      >
        <SearchForm key={nomor} initial={nomor} />
        <Examples s={s} />
      </PageIntro>
      <Container className="py-10 md:py-14">
        {nomor ? (
          <VerifyResult s={s} kode={nomor} />
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { icon: LuQrCode, t: "Pindai QR", d: "Kamera ponsel membuka halaman verifikasi sertifikat secara langsung." },
              { icon: LuSearch, t: "Atau ketik nomor", d: "Format [KODE-INSTANSI]/[KODE]/[TAHUN]/[URUT], mis. BPSDM-ARN/LIT-DIG/2026/00142." },
              { icon: LuBadgeCheck, t: "Lihat statusnya", d: "Sah, tidak sah (dicabut, beserta alasan), atau tidak ditemukan." },
            ].map((x) => (
              <Card key={x.t} className="p-5">
                <x.icon className="size-6 text-teal-700" aria-hidden />
                <p className="mt-3 font-semibold text-stone-900">{x.t}</p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-stone-600">{x.d}</p>
              </Card>
            ))}
          </div>
        )}
      </Container>
    </>
  );
}

export function VerifyCodeView({ kode }: { kode: string }) {
  const s = usePortal();
  if (!s) return <PageSkeleton />;
  return (
    <>
      <PageIntro kicker="Verifikasi sertifikat" title="Hasil verifikasi" crumbs={[{ href: BASE, label: "Beranda" }, { href: `${BASE}/verifikasi`, label: "Verifikasi" }, { label: "Hasil" }]}>
        <SearchForm />
      </PageIntro>
      <Container className="py-10 md:py-14">
        <VerifyResult s={s} kode={kode} />
      </Container>
    </>
  );
}
