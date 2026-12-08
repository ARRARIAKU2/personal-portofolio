import type { Metadata } from "next";
import { CatalogView } from "@/features/portofolio-c/public/CourseViews";

export const metadata: Metadata = { title: "Katalog Pelatihan", description: "Pelatihan daring mandiri bersertifikat untuk ASN dan masyarakat umum." };

export default function Page() {
  return <CatalogView />;
}
