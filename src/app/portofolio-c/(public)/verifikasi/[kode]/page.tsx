import type { Metadata } from "next";
import { VerifyCodeView } from "@/features/portofolio-c/public/VerifyViews";

type Props = { params: Promise<{ kode: string }> };

export const metadata: Metadata = { title: "Hasil Verifikasi Sertifikat", robots: { index: false } };

export default async function Page({ params }: Props) {
  const { kode } = await params;
  let decoded = kode;
  try {
    decoded = decodeURIComponent(kode);
  } catch {}
  return <VerifyCodeView kode={decoded} />;
}
