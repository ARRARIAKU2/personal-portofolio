import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/portofolio-c/ui/primitives";
import { KontenView } from "@/features/portofolio-c/admin/KontenView";

export const metadata: Metadata = { title: "Konten profil · Admin", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <KontenView />
    </Suspense>
  );
}
