"use client";
import { useParams } from "next/navigation";
import { WebinarDetailView } from "@/features/portofolio-c/admin/WebinarDetailView";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <WebinarDetailView key={id} id={id} />;
}
