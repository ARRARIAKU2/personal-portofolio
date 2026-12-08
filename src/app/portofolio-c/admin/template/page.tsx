import type { Metadata } from "next";
import { TemplateView } from "@/features/portofolio-c/admin/TemplateView";

export const metadata: Metadata = { title: "Template sertifikat · Admin", robots: { index: false } };

export default function Page() {
  return <TemplateView />;
}
