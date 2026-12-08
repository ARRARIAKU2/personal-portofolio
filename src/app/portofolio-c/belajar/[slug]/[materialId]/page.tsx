"use client";
import { useParams } from "next/navigation";
import { LearningRoom } from "@/features/portofolio-c/learner/room/LearningRoom";

export default function Page() {
  const { slug, materialId } = useParams<{ slug: string; materialId: string }>();
  return <LearningRoom slug={slug} materialId={materialId} />;
}
