import type { Metadata } from "next";
import { BankSoalView } from "@/features/portofolio-c/admin/BankSoalView";

export const metadata: Metadata = { title: "Bank soal · Admin", robots: { index: false } };

export default function Page() {
  return <BankSoalView />;
}
