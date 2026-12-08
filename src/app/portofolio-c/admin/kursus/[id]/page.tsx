"use client";
import { useParams } from "next/navigation";
import { KursusDetailView } from "@/features/portofolio-c/admin/KursusDetailView";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <KursusDetailView key={id} id={id} />;
}
