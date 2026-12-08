import type { Metadata } from "next";
import { PengaturanView } from "@/features/portofolio-c/admin/PengaturanView";

export const metadata: Metadata = { title: "Pengaturan · Admin", robots: { index: false } };

export default function Page() {
  return <PengaturanView />;
}
