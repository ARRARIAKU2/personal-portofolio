"use client";
import { AppShell } from "@/components/portofolio-c/layout/AppShell";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AppShell area="admin">{children}</AppShell>;
}
