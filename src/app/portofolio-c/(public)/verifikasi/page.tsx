import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/portofolio-c/ui/primitives";
import { VerifyView } from "@/features/portofolio-c/public/VerifyViews";

export const metadata: Metadata = { title: "Verifikasi Sertifikat", description: "Cek keaslian e-sertifikat lewat nomor sertifikat atau kode QR." };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <VerifyView />
    </Suspense>
  );
}
