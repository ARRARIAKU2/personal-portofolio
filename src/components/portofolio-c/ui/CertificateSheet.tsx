"use client";
// A4-landscape certificate (F-14 / F-25). Used by the learner's certificate
// page, the print view, the public verification page and the admin template
// preview. Long names shrink automatically so they never get cut off.
import { fmtDate } from "@/lib/portofolio-c/format";
import { cn } from "@/lib/utils";
import type { CertTemplate } from "@/types/portofolio-c";
import { Emblem, PseudoQr } from "./art";

export interface CertificateData {
  nama: string;
  nipMasked?: string;
  judul: string;
  jp: number;
  tanggal: string;
  nomor: string;
  token: string;
  jenis: "course" | "webinar";
  revoked?: boolean;
}

export function CertificateSheet({ data, template, instansi, className }: { data: CertificateData; template: CertTemplate; instansi: string; className?: string }) {
  const nameSize = data.nama.length > 60 ? 22 : data.nama.length > 40 ? 26 : data.nama.length > 28 ? 30 : 34;
  const hue = template.hue;
  const modern = template.tema === "modern";
  return (
    <div
      className={cn("pc-print-sheet relative aspect-[297/210] w-full overflow-hidden rounded-lg bg-white text-stone-900 shadow-xl ring-1 ring-stone-200 [container-type:inline-size]", className)}
      style={{ fontSize: "1.6cqw" }}
    >
      {/* Frame */}
      {modern ? (
        <div className="absolute inset-y-0 left-0 w-[22%]" style={{ background: `linear-gradient(170deg, hsl(${hue} 45% 26%), hsl(${hue + 30} 50% 18%))` }}>
          <svg viewBox="0 0 100 200" preserveAspectRatio="none" className="h-full w-full opacity-25">
            <circle cx="20" cy="40" r="50" fill="none" stroke="#fbbf24" strokeWidth="1" />
            <circle cx="20" cy="40" r="70" fill="none" stroke="#fbbf24" strokeWidth="0.6" />
            <circle cx="80" cy="170" r="40" fill="none" stroke="white" strokeWidth="0.6" />
          </svg>
        </div>
      ) : (
        <>
          <div className="absolute inset-[2.2%] rounded-sm border-[0.35em]" style={{ borderColor: `hsl(${hue} 40% 30%)` }} />
          <div className="absolute inset-[3.4%] rounded-sm border-[0.12em] border-amber-500/70" />
        </>
      )}

      <div className={cn("absolute inset-0 flex flex-col items-center px-[9%] pb-[6%] pt-[6.5%] text-center", modern && "left-[22%] px-[6%]")}>
        <div className="flex items-center gap-[0.6em]">
          <Emblem size={0} className="h-[2.6em] w-[2.6em]" />
          <div className="text-left leading-tight">
            <p className="text-[0.7em] font-semibold uppercase tracking-[0.18em] text-stone-500">Pemerintah Kota Arunika</p>
            <p className="text-[0.85em] font-bold">{instansi}</p>
          </div>
        </div>
        <p className="mt-[1.6em] font-mono text-[0.66em] tracking-wider text-stone-500">No. {data.nomor}</p>
        <h2 className="mt-[0.4em] text-[2.1em] font-black uppercase tracking-[0.2em]" style={{ color: `hsl(${hue} 45% 26%)` }}>
          Sertifikat
        </h2>
        <p className="text-[0.85em] text-stone-500">diberikan kepada</p>
        <p className="mt-[0.5em] font-bold leading-tight tracking-tight" style={{ fontSize: `${nameSize / 16}em` }}>
          {data.nama}
        </p>
        {data.nipMasked && <p className="mt-[0.2em] font-mono text-[0.72em] text-stone-500">NIP {data.nipMasked}</p>}
        <div className="mt-[0.8em] h-px w-[40%] bg-amber-500/70" />
        <p className="mt-[0.9em] max-w-[85%] text-[0.85em] text-stone-600">
          telah {data.jenis === "course" ? "menyelesaikan pelatihan" : "mengikuti webinar"}
        </p>
        <p className="mt-[0.2em] max-w-[85%] text-[1.15em] font-semibold leading-snug">{data.judul}</p>
        <p className="mt-[0.4em] text-[0.8em] text-stone-600">
          dengan bobot <span className="font-semibold text-stone-900">{data.jp} Jam Pelajaran (JP)</span> · {fmtDate(data.tanggal)}
        </p>

        <div className="mt-auto flex w-full items-end justify-between">
          <div className="flex items-end gap-[0.7em] text-left">
            <PseudoQr value={data.token} size={0} className="h-[5.4em] w-[5.4em]" />
            <div className="pb-[0.2em] text-[0.58em] leading-snug text-stone-500">
              <p className="font-semibold text-stone-700">Verifikasi keaslian</p>
              <p>arunika.go.id/verifikasi</p>
              <p className="font-mono">{data.token.slice(0, 16)}…</p>
            </div>
          </div>
          <div className="text-center text-[0.7em]">
            <p className="text-stone-500">Kota Arunika, {fmtDate(data.tanggal)}</p>
            <p className="text-stone-600">{template.penandatangan.jabatan}</p>
            <svg viewBox="0 0 120 40" className="mx-auto my-[0.3em] h-[2.6em] w-[8em]" aria-hidden>
              <path d="M8 28c10-18 18-20 22-8s-6 14 2 2 14-18 18-6-4 10 6 2 18-10 26-6 12 4 30-2" fill="none" stroke={`hsl(${hue} 40% 25%)`} strokeWidth="2" strokeLinecap="round" />
            </svg>
            <p className="font-semibold text-stone-900">{template.penandatangan.nama}</p>
            <p className="font-mono text-[0.85em] text-stone-500">NIP {template.penandatangan.nip}</p>
          </div>
        </div>
      </div>

      {data.revoked && (
        <div className="absolute inset-0 grid place-items-center bg-white/40">
          <span className="-rotate-12 rounded-lg border-[0.25em] border-rose-600 px-[1em] py-[0.3em] text-[2.4em] font-black uppercase tracking-[0.2em] text-rose-600">Dicabut</span>
        </div>
      )}
    </div>
  );
}
