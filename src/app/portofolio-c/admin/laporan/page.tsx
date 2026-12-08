import type { Metadata } from "next";
import { LaporanView } from "@/features/portofolio-c/admin/LaporanView";

export const metadata: Metadata = { title: "Laporan · Admin", robots: { index: false } };

export default function Page() {
  return <LaporanView />;
}
