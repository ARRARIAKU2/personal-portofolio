import type { Metadata } from "next";
import { NewsDetailView } from "@/features/portofolio-c/public/NewsViews";

type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = { title: "Berita" };

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <NewsDetailView slug={slug} />;
}
