import type { Metadata } from "next";
import { WebinarDetailView } from "@/features/portofolio-c/public/WebinarViews";

type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = { title: "Detail Webinar" };

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <WebinarDetailView slug={slug} />;
}
