import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/portofolio-c/ui/primitives";
import { ProgressView } from "@/features/portofolio-c/admin/ProgressView";

export const metadata: Metadata = { title: "Progress belajar · Admin", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProgressView />
    </Suspense>
  );
}
