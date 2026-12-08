import type { Metadata } from "next";
import { DashboardView } from "@/features/portofolio-c/admin/DashboardView";

export const metadata: Metadata = { title: "Dashboard admin · Admin", robots: { index: false } };

export default function Page() {
  return <DashboardView />;
}
