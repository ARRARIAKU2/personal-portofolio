import type { Metadata } from "next";
import { ForgotPasswordView } from "@/features/portofolio-c/public/AuthViews";

export const metadata: Metadata = { title: "Lupa Password", robots: { index: false } };

export default function Page() {
  return <ForgotPasswordView />;
}
