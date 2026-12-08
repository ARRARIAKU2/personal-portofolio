import type { Metadata } from "next";
import { CourseDetailView } from "@/features/portofolio-c/public/CourseViews";

type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = { title: "Detail Pelatihan" };

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <CourseDetailView slug={slug} />;
}
