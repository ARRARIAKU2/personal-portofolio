import type { Metadata } from "next";
import { ContactView } from "@/features/portofolio-c/public/ContactView";

export const metadata: Metadata = { title: "Kontak", description: "Alamat, jam layanan, dan formulir pesan untuk menghubungi instansi." };

export default function Page() {
  return <ContactView />;
}
