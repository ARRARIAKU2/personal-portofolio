import type { Metadata } from "next";
import { WebinarListView } from "@/features/portofolio-c/public/WebinarViews";

export const metadata: Metadata = { title: "Webinar", description: "Jadwal webinar mendatang dan rekaman webinar yang telah selesai." };

export default function Page() {
  return <WebinarListView />;
}
