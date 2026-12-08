import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/portofolio-c/ui/primitives";
import { LoginView } from "@/features/portofolio-c/public/AuthViews";

export const metadata: Metadata = { title: "Masuk", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <LoginView />
    </Suspense>
  );
}
