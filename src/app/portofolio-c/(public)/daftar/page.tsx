import type { Metadata } from "next";
import { RegisterView } from "@/features/portofolio-c/public/AuthViews";

export const metadata: Metadata = { title: "Daftar Akun", robots: { index: false } };

export default function Page() {
  return <RegisterView />;
}
