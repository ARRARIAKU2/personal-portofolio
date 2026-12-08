"use client";
import { useParams } from "next/navigation";
import { CertificatePrint } from "@/features/portofolio-c/learner/CertificatePrint";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <CertificatePrint id={id} />;
}
