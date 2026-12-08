import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AboutView } from "@/features/portofolio-c/public/AboutView";

const SLUGS = { profil: "Profil", "visi-misi": "Visi & Misi", struktur: "Struktur Organisasi", galeri: "Galeri" } as const;
type Slug = keyof typeof SLUGS;
type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return Object.keys(SLUGS).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: slug in SLUGS ? `Tentang Kami · ${SLUGS[slug as Slug]}` : "Tentang Kami" };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  if (!(slug in SLUGS)) notFound();
  return <AboutView slug={slug as Slug} />;
}
