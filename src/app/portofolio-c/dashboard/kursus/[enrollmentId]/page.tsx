"use client";
import { useParams } from "next/navigation";
import { ProgressDetailView } from "@/features/portofolio-c/learner/ProgressDetailView";

export default function Page() {
  const { enrollmentId } = useParams<{ enrollmentId: string }>();
  return <ProgressDetailView enrollmentId={enrollmentId} />;
}
