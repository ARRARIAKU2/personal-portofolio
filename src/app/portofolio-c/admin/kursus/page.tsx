import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/portofolio-c/ui/primitives";
import { KursusListView } from "@/features/portofolio-c/admin/KursusListView";

export const metadata: Metadata = { title: "Kursus & angkatan · Admin", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <KursusListView />
    </Suspense>
  );
}
