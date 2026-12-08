import type { Metadata } from "next";
import { NewsListView } from "@/features/portofolio-c/public/NewsViews";

export const metadata: Metadata = { title: "Berita & Pengumuman", description: "Kabar terbaru, pengumuman, dan artikel dari instansi." };

export default function Page() {
  return <NewsListView />;
}
