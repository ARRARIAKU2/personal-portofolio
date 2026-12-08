"use client";
import Link from "next/link";
import { LuArrowRight, LuCalendarClock, LuChartLine, LuLock, LuRotateCcw } from "react-icons/lu";
import { CoverArt } from "@/components/portofolio-c/ui/art";
import { Badge, Card, ProgressBar } from "@/components/portofolio-c/ui/primitives";
import { fmtShortDate } from "@/lib/portofolio-c/format";
import { BASE } from "@/stores/portofolio-c/selectors";
import { ENROLL_STATUS, type EnrollmentView } from "./helpers";

export function CourseCard({ v }: { v: EnrollmentView }) {
  const st = ENROLL_STATUS[v.e.status];
  return (
    <Card as="article" className="flex flex-col overflow-hidden">
      <CoverArt hue={v.course.hue} seed={v.course.kode} label={v.course.kode} className="h-24" />
      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={st.tone} dot>{st.label}</Badge>
          {v.remedial && <Badge tone="amber"><LuRotateCcw className="size-3" /> Remedial</Badge>}
          {v.quizLocked && <Badge tone="rose"><LuLock className="size-3" /> Quiz terkunci</Badge>}
        </div>
        <h3 className="mt-2 line-clamp-2 text-[15px] font-semibold leading-snug text-stone-900">{v.course.judul}</h3>
        <p className="mt-0.5 text-[12.5px] text-stone-500">{v.batch.label} · {v.course.jp} JP</p>
        {v.e.status !== "pending" && (
          <div className="mt-3">
            <div className="mb-1 flex justify-between text-[12px] text-stone-500">
              <span>Progress · quiz {v.quizzesPassed}/{v.quizzesTotal} lulus</span>
              <span className="font-mono font-semibold tabular-nums text-stone-800">{v.progress}%</span>
            </div>
            <ProgressBar value={v.progress} label={`Progress ${v.course.judul}`} />
          </div>
        )}
        <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-[12.5px]">
          <span className="flex items-center gap-1 text-stone-500">
            <LuCalendarClock className="size-3.5" />
            {v.e.status === "completed"
              ? `Selesai ${fmtShortDate(v.e.completedAt)}`
              : v.e.status === "pending"
                ? `Diajukan ${fmtShortDate(v.e.enrolledAt)}`
                : v.daysLeft != null
                  ? v.daysLeft >= 0 ? `Sisa ${v.daysLeft} hari` : `Lewat ${fmtShortDate(v.e.batasSelesai)}`
                  : "Tanpa batas waktu"}
          </span>
          <span className="flex items-center gap-3">
            {v.e.status !== "pending" && (
              <Link href={`${BASE}/dashboard/kursus/${v.e.id}`} className="inline-flex items-center gap-1 font-semibold text-stone-600 hover:text-teal-800">
                <LuChartLine className="size-3.5" /> Detail
              </Link>
            )}
            {v.e.status === "ongoing" && (
              <Link href={v.href} className="inline-flex items-center gap-1 font-semibold text-teal-800 hover:text-teal-600">
                Lanjutkan <LuArrowRight className="size-3.5" />
              </Link>
            )}
          </span>
        </div>
      </div>
    </Card>
  );
}
