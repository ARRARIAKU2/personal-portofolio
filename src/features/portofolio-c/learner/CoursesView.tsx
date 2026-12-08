"use client";
import { useMemo, useState } from "react";
import { LuBookOpen } from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { ButtonLink } from "@/components/portofolio-c/ui/Button";
import { Segmented } from "@/components/portofolio-c/ui/form";
import { EmptyState, PageHeader } from "@/components/portofolio-c/ui/primitives";
import { BASE } from "@/stores/portofolio-c/selectors";
import { useNow } from "@/stores/portofolio-c/store";
import { CourseCard } from "./CourseCard";
import { myEnrollments } from "./helpers";

type Tab = "all" | "ongoing" | "pending" | "completed" | "expired";

export function CoursesView() {
  const { s, user } = useApp();
  const now = useNow(60_000);
  const views = useMemo(() => myEnrollments(s, user.id, now), [s, user.id, now]);
  const [tab, setTab] = useState<Tab>("all");
  const count = (st: Tab) => (st === "all" ? views.length : views.filter((v) => v.e.status === st).length);
  const list = tab === "all" ? views : views.filter((v) => v.e.status === tab);
  return (
    <div className="space-y-6">
      <PageHeader title="Kursus saya" description="Semua pelatihan yang Anda ikuti, per angkatan." actions={<ButtonLink href={`${BASE}/pelatihan`} variant="secondary">Tambah pelatihan</ButtonLink>} />
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: "all", label: "Semua", count: count("all") },
          { value: "ongoing", label: "Berjalan", count: count("ongoing") },
          { value: "pending", label: "Menunggu persetujuan", count: count("pending") },
          { value: "completed", label: "Selesai", count: count("completed") },
          { value: "expired", label: "Kedaluwarsa", count: count("expired") },
        ]}
      />
      {views.length === 0 ? (
        <EmptyState icon={<LuBookOpen />} title="Belum ada pelatihan. Jelajahi katalog" action={<ButtonLink href={`${BASE}/pelatihan`}>Buka katalog</ButtonLink>} />
      ) : list.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{list.map((v) => <CourseCard key={v.e.id} v={v} />)}</div>
      ) : (
        <p className="rounded-2xl border border-dashed border-stone-300 px-4 py-10 text-center text-sm text-stone-500">Tidak ada kursus di tab ini.</p>
      )}
    </div>
  );
}
