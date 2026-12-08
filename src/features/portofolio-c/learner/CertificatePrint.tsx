"use client";
// Print view for a certificate (owner or admin). "Simpan PDF" uses the browser's
// print dialog; controls are hidden in print via .pc-noprint.
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { LuArrowLeft, LuPrinter, LuShieldAlert } from "react-icons/lu";
import { Button, ButtonLink } from "@/components/portofolio-c/ui/Button";
import { CertificateSheet } from "@/components/portofolio-c/ui/CertificateSheet";
import { PageSkeleton } from "@/components/portofolio-c/ui/primitives";
import { BASE, currentUser, isAdmin } from "@/stores/portofolio-c/selectors";
import { usePortal } from "@/stores/portofolio-c/store";
import { certData, templateFor } from "./certificate";

export function CertificatePrint({ id }: { id: string }) {
  const s = usePortal();
  const router = useRouter();
  const pathname = usePathname();
  const user = s ? currentUser(s) : undefined;

  useEffect(() => {
    if (s && !user) router.replace(`${BASE}/masuk?redirect=${encodeURIComponent(pathname)}`);
  }, [s, user, router, pathname]);

  if (!s || !user) return <PageSkeleton />;

  const admin = isAdmin(user);
  const cert = s.certificates.find((c) => c.id === id);
  const back = admin ? `${BASE}/admin/pengguna` : `${BASE}/dashboard/sertifikat`;

  if (!cert || (!admin && cert.userId !== user.id)) {
    return (
      <div className="grid min-h-dvh place-items-center bg-[var(--pc-bg)] px-4 text-center">
        <div className="max-w-sm">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-rose-50 text-rose-600"><LuShieldAlert className="size-6" /></span>
          <h1 className="mt-4 text-xl font-bold text-stone-900">Sertifikat tidak ditemukan</h1>
          <p className="mt-2 text-[14px] text-stone-600">Sertifikat ini tidak ada atau bukan milik akun Anda.</p>
          <ButtonLink href={back} className="mt-5">Kembali</ButtonLink>
        </div>
      </div>
    );
  }

  const revoked = cert.status === "dicabut";

  return (
    <div className="min-h-dvh bg-stone-100 print:bg-white">
      <div className="pc-noprint sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-white/95 px-4 py-3 backdrop-blur">
        <ButtonLink href={back} variant="ghost" size="sm"><LuArrowLeft className="size-4" /> Kembali</ButtonLink>
        <p className="hidden min-w-0 truncate font-mono text-[12.5px] text-stone-500 sm:block">{cert.nomor}</p>
        <Button size="sm" onClick={() => window.print()} disabled={revoked && !admin} title={revoked ? "Sertifikat sudah dicabut" : undefined}>
          <LuPrinter className="size-4" /> Cetak / Simpan PDF
        </Button>
      </div>
      {revoked && (
        <p className="pc-noprint mx-auto mt-4 max-w-5xl rounded-lg bg-rose-50 px-4 py-2 text-[13px] text-rose-700">Sertifikat ini sudah dicabut: {cert.alasanCabut}</p>
      )}
      <div className="mx-auto w-full max-w-5xl p-4 md:p-8 print:max-w-none print:p-0">
        <CertificateSheet data={certData(cert)} template={templateFor(s, cert)} instansi={s.settings.identitas.nama} />
      </div>
    </div>
  );
}
