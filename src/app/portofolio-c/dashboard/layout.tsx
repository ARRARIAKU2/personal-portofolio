"use client";
import { AppShell } from "@/components/portofolio-c/layout/AppShell";

export default function LearnerLayout({ children }: { children: React.ReactNode }) {
  return <AppShell area="learner">{children}</AppShell>;
}
