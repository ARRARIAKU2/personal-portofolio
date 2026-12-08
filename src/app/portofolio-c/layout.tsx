import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "@/components/portofolio-c/ui/toast";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-pc-sans", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-pc-mono", display: "swap" });

const BRAND = "BPSDM Kota Arunika";
const DESCRIPTION =
  "Portal resmi BPSDM Kota Arunika: profil instansi, pelatihan daring, webinar, dan e-sertifikat terverifikasi untuk ASN dan masyarakat.";

export const metadata: Metadata = {
  title: { default: `${BRAND} — Portal Instansi & E-Learning`, template: `%s · ${BRAND}` },
  description: DESCRIPTION,
  applicationName: BRAND,
  icons: { icon: "/favicon.ico" },
  alternates: { canonical: "/portofolio-c" },
  openGraph: { type: "website", title: `${BRAND} — Portal Instansi & E-Learning`, description: DESCRIPTION, url: "/portofolio-c", siteName: BRAND, locale: "id_ID" },
  twitter: { card: "summary", title: BRAND, description: DESCRIPTION },
};

export default function PortofolioCLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      lang="id"
      className={`pc ${jakarta.variable} ${mono.variable} min-h-[100dvh] antialiased`}
      style={{ fontFamily: "var(--font-pc-sans), ui-sans-serif, system-ui, sans-serif" }}
    >
      {children}
      <Toaster />
    </div>
  );
}
