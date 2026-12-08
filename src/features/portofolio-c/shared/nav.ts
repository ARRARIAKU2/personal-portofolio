import type { IconType } from "react-icons";
import {
  LuAward,
  LuBookOpen,
  LuChartColumn,
  LuChartLine,
  LuFileQuestion,
  LuFileText,
  LuLayoutDashboard,
  LuNewspaper,
  LuScrollText,
  LuSettings,
  LuUserRound,
  LuUsers,
  LuVideo,
} from "react-icons/lu";
import { BASE } from "@/stores/portofolio-c/selectors";
import type { Role } from "@/types/portofolio-c";

export const PUBLIC_NAV = [
  { href: `${BASE}`, label: "Beranda" },
  {
    href: `${BASE}/tentang/profil`,
    label: "Tentang",
    children: [
      { href: `${BASE}/tentang/profil`, label: "Profil", desc: "Sejarah, dasar hukum, tugas & fungsi" },
      { href: `${BASE}/tentang/visi-misi`, label: "Visi & Misi", desc: "Arah dan komitmen lembaga" },
      { href: `${BASE}/tentang/struktur`, label: "Struktur Organisasi", desc: "Bagan dan daftar pejabat" },
      { href: `${BASE}/tentang/galeri`, label: "Galeri", desc: "Dokumentasi kegiatan" },
    ],
  },
  { href: `${BASE}/pelatihan`, label: "Pelatihan" },
  { href: `${BASE}/webinar`, label: "Webinar" },
  { href: `${BASE}/berita`, label: "Berita" },
  { href: `${BASE}/kontak`, label: "Kontak" },
] as const;

export interface AppNavItem {
  href: string;
  label: string;
  icon: IconType;
  /** Roles that can see this item. Omit = every role of the shell. */
  roles?: Role[];
}

export const LEARNER_NAV: AppNavItem[] = [
  { href: `${BASE}/dashboard`, label: "Dashboard", icon: LuLayoutDashboard },
  { href: `${BASE}/dashboard/kursus`, label: "Kursus saya", icon: LuBookOpen },
  { href: `${BASE}/dashboard/webinar`, label: "Webinar saya", icon: LuVideo },
  { href: `${BASE}/dashboard/sertifikat`, label: "Sertifikat", icon: LuAward },
  { href: `${BASE}/dashboard/profil`, label: "Profil akun", icon: LuUserRound },
];

/** F-17 … F-27 with the access matrix from the FSD. */
export const ADMIN_NAV: AppNavItem[] = [
  { href: `${BASE}/admin`, label: "Dashboard", icon: LuLayoutDashboard },
  { href: `${BASE}/admin/progress`, label: "Progress belajar", icon: LuChartLine },
  { href: `${BASE}/admin/pengguna`, label: "Pengguna", icon: LuUsers },
  { href: `${BASE}/admin/konten`, label: "Konten profil", icon: LuNewspaper },
  { href: `${BASE}/admin/kursus`, label: "Kursus & angkatan", icon: LuBookOpen },
  { href: `${BASE}/admin/bank-soal`, label: "Bank soal", icon: LuFileQuestion },
  { href: `${BASE}/admin/webinar`, label: "Webinar", icon: LuVideo },
  { href: `${BASE}/admin/template`, label: "Template sertifikat", icon: LuScrollText, roles: ["super_admin"] },
  { href: `${BASE}/admin/laporan`, label: "Laporan", icon: LuChartColumn },
  { href: `${BASE}/admin/audit`, label: "Audit log", icon: LuFileText, roles: ["super_admin"] },
  { href: `${BASE}/admin/pengaturan`, label: "Pengaturan", icon: LuSettings, roles: ["super_admin"] },
];

export const ROLE_LABEL: Record<Role, string> = {
  user: "Peserta",
  admin_konten: "Admin Konten",
  super_admin: "Super Admin",
};
