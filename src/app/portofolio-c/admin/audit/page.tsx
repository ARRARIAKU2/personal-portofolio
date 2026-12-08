import type { Metadata } from "next";
import { AuditView } from "@/features/portofolio-c/admin/AuditView";

export const metadata: Metadata = { title: "Audit log · Admin", robots: { index: false } };

export default function Page() {
  return <AuditView />;
}
