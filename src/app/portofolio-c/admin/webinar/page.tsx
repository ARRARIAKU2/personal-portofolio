import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/portofolio-c/ui/primitives";
import { WebinarListView } from "@/features/portofolio-c/admin/WebinarListView";

export const metadata: Metadata = { title: "Webinar · Admin", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <WebinarListView />
    </Suspense>
  );
}
