import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/portofolio-c/ui/primitives";
import { PenggunaView } from "@/features/portofolio-c/admin/PenggunaView";

export const metadata: Metadata = { title: "Pengguna · Admin", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PenggunaView />
    </Suspense>
  );
}
