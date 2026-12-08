import type { Metadata } from "next";
import { HomeView } from "@/features/portofolio-c/public/HomeView";

export const metadata: Metadata = { title: "Beranda", description: "Portal resmi instansi: pelatihan daring, webinar, dan e-sertifikat terverifikasi." };

export default function Page() {
  return <HomeView />;
}
