"use client";
// F-12: intro → attempt (server-side timer from batasAt, autosave, ragu-ragu)
// → result, plus the remedial cycle (BR-14) and pre-test rules.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { LuCircleCheck, LuCircleX, LuClock, LuFlag, LuHourglass, LuListChecks, LuLock, LuRotateCcw, LuTimer, LuTrophy } from "react-icons/lu";
import { Button } from "@/components/portofolio-c/ui/Button";
import { Modal } from "@/components/portofolio-c/ui/Modal";
import { Badge, Callout, Card } from "@/components/portofolio-c/ui/primitives";
import { toast } from "@/components/portofolio-c/ui/toast";
import { clock, countdown, fmtDateTime, fmtScore } from "@/lib/portofolio-c/format";
import { ADMIN_GRANT_CYCLE } from "@/lib/portofolio-c/rules";
import { cn } from "@/lib/utils";
import { answerQuestion, startQuiz, submitQuiz, sweepExpiredAttempts, toggleRagu } from "@/stores/portofolio-c/actions";
import { quizStatusFor } from "@/stores/portofolio-c/selectors";
import { useNow } from "@/stores/portofolio-c/store";
import type { Course, CourseBatch, Material, PortalState, QuizAttempt } from "@/types/portofolio-c";
import { QUIZ_JENIS, materialHref } from "../helpers";

export function QuizMaterial({ s, userId, material, batch, course }: { s: PortalState; userId: string; material: Material; batch: CourseBatch; course: Course }) {
  const quiz = material.quiz!;
  const now = useNow(1000);
  const status = quizStatusFor(s, userId, material.id, now)!;
  const [view, setView] = useState<"intro" | "result">("intro");
  const [resultId, setResultId] = useState<string>();
  const ongoing = status.ongoing;

  // Simulated scheduled job: attempts whose time ran out are auto-submitted.
  useEffect(() => {
    if (!ongoing?.batasAt) return;
    if (Date.parse(ongoing.batasAt) <= now) {
      const id = ongoing.id;
      if (sweepExpiredAttempts()) {
        toast("Waktu habis — jawaban dikirim otomatis.", "info");
        setResultId(id);
        setView("result");
      }
    }
  }, [now, ongoing]);

  const finished = useMemo(() => s.attempts.filter((a) => a.userId === userId && a.materialId === material.id && a.status !== "berjalan").sort((a, b) => b.percobaanKe - a.percobaanKe), [s.attempts, userId, material.id]);

  if (ongoing) return <Attempt s={s} attempt={ongoing} quizTitle={material.judul} now={now} onSubmitted={(id) => { setResultId(id); setView("result"); }} />;

  const result = view === "result" ? finished.find((a) => a.id === resultId) ?? finished[0] : undefined;
  if (result) {
    return <Result s={s} attempt={result} material={material} batch={batch} course={course} status={status} onBack={() => setView("intro")} />;
  }

  const isPre = quiz.jenis === "pre";
  const nSoal = quiz.questionIds.length;
  const begin = () => {
    const res = startQuiz(material.id);
    if (!res.ok) toast(res.error, "error");
  };

  return (
    <div className="mx-auto max-w-2xl">
      <Badge tone="violet">{QUIZ_JENIS[quiz.jenis]}</Badge>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-stone-900 md:text-[28px]">{material.judul}</h1>
      <p className="mt-2 text-[14px] text-stone-600">
        {isPre ? "Pre-test memetakan pemahaman awal Anda. Nilainya tidak menentukan kelulusan dan hanya bisa dikerjakan sekali." : `Lulus jika nilai ≥ KKM ${batch.kkm}. Nilai yang dicatat adalah nilai tertinggi.`}
      </p>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Jumlah soal", String(nSoal)],
          ["Batas waktu", quiz.waktuMenit ? `${quiz.waktuMenit} menit` : "Tanpa batas"],
          ["KKM", isPre ? "—" : String(batch.kkm)],
          ["Sisa percobaan", isPre ? String(status.sisaReguler) : `${status.sisaReguler + status.grantsLeft}/${quiz.maksPercobaan}`],
        ].map(([k, val]) => (
          <div key={k} className="rounded-xl border border-stone-200 bg-white p-3">
            <dt className="text-[12px] text-stone-500">{k}</dt>
            <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-stone-900">{val}</dd>
          </div>
        ))}
      </dl>

      {status.best != null && (
        <p className="mt-4 flex items-center gap-2 text-[14px] text-stone-700">
          <LuTrophy className="text-amber-500" /> Nilai tertinggi sebelumnya: <span className="font-mono font-semibold">{fmtScore(status.best)}</span>
          {!isPre && <Badge tone={status.passed ? "emerald" : "rose"}>{status.passed ? "Lulus" : "Belum lulus"}</Badge>}
        </p>
      )}

      <div className="mt-6 space-y-3">
        {status.passed ? (
          <Callout tone="teal" icon={<LuCircleCheck />} title={isPre ? "Pre-test sudah dikerjakan" : "Quiz sudah lulus"}>
            Lanjutkan ke materi berikutnya.
          </Callout>
        ) : status.inRemedial ? (
          <Callout tone="amber" icon={<LuRotateCcw />} title={`Remedial siklus ${status.remedialCycle} dari ${quiz.siklusRemedial}`}>
            <p>Percobaan reguler habis. Anda mendapat +1 percobaan setelah syarat berikut terpenuhi:</p>
            <ul className="mt-2 space-y-1">
              <li className="flex items-center gap-2">
                {now >= Date.parse(status.remedialAvailableAt!) ? <LuCircleCheck className="text-emerald-600" /> : <LuHourglass />}
                Cooldown {quiz.cooldownJam} jam {now >= Date.parse(status.remedialAvailableAt!) ? "selesai" : <>— tersedia {fmtDateTime(status.remedialAvailableAt)} (<span className="font-mono">{countdown(status.remedialAvailableAt!, now)}</span> lagi)</>}
              </li>
              {batch.modules.find((m) => m.materials.some((x) => x.id === material.id))!.materials.filter((m) => m.aktif && m.tipe !== "quiz").map((m) => {
                const need = status.needsReopen.includes(m.id);
                return (
                  <li key={m.id} className="flex items-center gap-2">
                    {need ? <LuListChecks /> : <LuCircleCheck className="text-emerald-600" />}
                    {need ? <Link href={materialHref(course, m.id)} className="font-semibold underline">Buka ulang: {m.judul}</Link> : <span>Sudah dibuka ulang: {m.judul}</span>}
                  </li>
                );
              })}
            </ul>
          </Callout>
        ) : status.locked ? (
          <Callout tone="rose" icon={<LuLock />} title="Quiz terkunci">
            Percobaan dan siklus remedial sudah habis. Permintaan Anda masuk ke daftar &ldquo;Perlu tindakan&rdquo; admin; admin dapat menambah percobaan.
          </Callout>
        ) : null}

        {status.canStart && (
          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={begin}>
              <LuTimer className="size-4" /> {status.used ? "Mulai percobaan berikutnya" : "Mulai quiz"}
            </Button>
            <span className="text-[12.5px] text-stone-500">Timer berjalan di server — memuat ulang halaman tidak mengulang waktu.</span>
          </div>
        )}
        {finished.length > 0 && (
          <Button variant="ghost" onClick={() => { setResultId(finished[0]!.id); setView("result"); }}>Lihat hasil terakhir</Button>
        )}
      </div>
    </div>
  );
}

function Attempt({ s, attempt, quizTitle, now, onSubmitted }: { s: PortalState; attempt: QuizAttempt; quizTitle: string; now: number; onSubmitted: (id: string) => void }) {
  const [idx, setIdx] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const qs = attempt.order.map((id) => s.questions.find((q) => q.id === id)!).filter(Boolean);
  const q = qs[idx]!;
  const remaining = attempt.batasAt ? Math.max(0, (Date.parse(attempt.batasAt) - now) / 1000) : undefined;
  const answered = qs.filter((x) => attempt.jawaban[x.id] != null).length;
  const unanswered = qs.length - answered;

  const submit = () => {
    const res = submitQuiz(attempt.id);
    setConfirm(false);
    if (!res.ok) return toast(res.error, "error");
    onSubmitted(attempt.id);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="sticky top-0 z-10 -mx-4 mb-5 flex items-center justify-between gap-3 border-b border-stone-200 bg-[var(--pc-bg)]/95 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold text-stone-900">{quizTitle}</p>
          <p className="text-[12px] text-stone-500">Percobaan {attempt.percobaanKe}{attempt.siklusRemedial > 0 && (attempt.siklusRemedial === ADMIN_GRANT_CYCLE ? " · tambahan admin" : ` · remedial ${attempt.siklusRemedial}`)} · {answered}/{qs.length} terjawab · tersimpan otomatis</p>
        </div>
        {remaining != null && (
          <span role="timer" aria-live="off" className={cn("flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-[15px] font-semibold tabular-nums", remaining < 60 ? "bg-rose-100 text-rose-700" : remaining < 300 ? "bg-amber-100 text-amber-800" : "bg-white text-stone-900 ring-1 ring-stone-200")}>
            <LuClock className="size-4" /> {clock(remaining)}
          </span>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_200px]">
        <Card className="p-5 md:p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12.5px] font-semibold text-stone-500">Soal {idx + 1} dari {qs.length} · bobot {q.bobot}</p>
            <button type="button" onClick={() => toggleRagu(attempt.id, q.id)} aria-pressed={attempt.ragu.includes(q.id)} className={cn("inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12.5px] font-semibold", attempt.ragu.includes(q.id) ? "bg-amber-100 text-amber-800" : "text-stone-500 hover:bg-stone-100")}>
              <LuFlag className="size-3.5" /> Ragu-ragu
            </button>
          </div>
          <p className="mt-3 text-[16px] font-semibold leading-relaxed text-stone-900" id={`q-${q.id}`}>{q.pertanyaan}</p>
          <div role="radiogroup" aria-labelledby={`q-${q.id}`} className="mt-5 grid gap-2.5">
            {(attempt.opsiOrder[q.id] ?? q.opsi.map((_, i) => i)).map((oi, pos) => {
              const selected = attempt.jawaban[q.id] === oi;
              return (
                <button
                  key={oi}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => answerQuestion(attempt.id, q.id, oi)}
                  className={cn("flex items-start gap-3 rounded-xl border px-4 py-3 text-left text-[14.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600", selected ? "border-teal-600 bg-teal-50 text-teal-950" : "border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50")}
                >
                  <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border text-[12px] font-bold", selected ? "border-teal-700 bg-teal-700 text-white" : "border-stone-300 text-stone-500")}>{String.fromCharCode(65 + pos)}</span>
                  <span className="pt-0.5">{q.opsi[oi]}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-6 flex items-center justify-between gap-2">
            <Button variant="secondary" onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0}>Sebelumnya</Button>
            {idx < qs.length - 1 ? (
              <Button onClick={() => setIdx((i) => i + 1)}>Berikutnya</Button>
            ) : (
              <Button variant="accent" onClick={() => (unanswered ? setConfirm(true) : submit())}>Kumpulkan</Button>
            )}
          </div>
        </Card>

        <div>
          <p className="mb-2 text-[12.5px] font-semibold text-stone-500">Navigasi soal</p>
          <div className="grid grid-cols-8 gap-1.5 lg:grid-cols-5">
            {qs.map((x, i) => {
              const ans = attempt.jawaban[x.id] != null;
              const ragu = attempt.ragu.includes(x.id);
              return (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => setIdx(i)}
                  aria-label={`Soal ${i + 1}${ans ? ", terjawab" : ""}${ragu ? ", ragu-ragu" : ""}`}
                  aria-current={i === idx ? "step" : undefined}
                  className={cn("grid aspect-square place-items-center rounded-lg text-[13px] font-semibold tabular-nums ring-1 ring-inset", ragu ? "bg-amber-100 text-amber-800 ring-amber-300" : ans ? "bg-teal-700 text-white ring-teal-700" : "bg-white text-stone-600 ring-stone-200", i === idx && "outline outline-2 outline-offset-2 outline-teal-600")}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <ul className="mt-3 space-y-1 text-[11.5px] text-stone-500">
            <li className="flex items-center gap-2"><span className="size-3 rounded bg-teal-700" /> Terjawab</li>
            <li className="flex items-center gap-2"><span className="size-3 rounded bg-amber-200" /> Ragu-ragu</li>
            <li className="flex items-center gap-2"><span className="size-3 rounded ring-1 ring-stone-300" /> Kosong</li>
          </ul>
          <Button variant="secondary" size="sm" className="mt-4 w-full" onClick={() => (unanswered ? setConfirm(true) : submit())}>Kumpulkan sekarang</Button>
        </div>
      </div>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Kumpulkan jawaban?"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>Periksa lagi</Button>
            <Button variant="accent" onClick={submit}>Ya, kumpulkan</Button>
          </>
        }
      >
        <p className="text-sm text-stone-600">Masih ada <span className="font-semibold text-stone-900">{unanswered} soal kosong</span>. Soal kosong dinilai salah.</p>
      </Modal>
    </div>
  );
}

function Result({ s, attempt, material, batch, course, status, onBack }: { s: PortalState; attempt: QuizAttempt; material: Material; batch: CourseBatch; course: Course; status: NonNullable<ReturnType<typeof quizStatusFor>>; onBack: () => void }) {
  const quiz = material.quiz!;
  const isPre = quiz.jenis === "pre";
  const nilai = attempt.nilai ?? 0;
  const lulus = isPre || nilai >= batch.kkm;
  const exhausted = !status.canStart && !status.inRemedial && status.grantsLeft === 0;
  const showKey = quiz.tampilPembahasan && (status.passed || exhausted);
  const qs = attempt.order.map((id) => s.questions.find((q) => q.id === id)!).filter(Boolean);
  const benar = qs.filter((q) => attempt.jawaban[q.id] === q.kunci).length;
  void course;

  return (
    <div className="mx-auto max-w-2xl">
      <Card className="overflow-hidden text-center">
        <div className={cn("px-6 py-8", lulus ? "bg-teal-800 text-white" : "bg-rose-50")}>
          {lulus ? <LuCircleCheck className="mx-auto size-10 text-amber-300" /> : <LuCircleX className="mx-auto size-10 text-rose-600" />}
          <p className={cn("mt-3 text-[13px] font-semibold uppercase tracking-[0.14em]", lulus ? "text-white/70" : "text-rose-700")}>
            {isPre ? "Pre-test terkirim" : lulus ? "Lulus" : "Belum lulus"}
            {attempt.status === "habis_waktu" && " · waktu habis"}
          </p>
          <p className={cn("mt-1 font-mono text-5xl font-bold tabular-nums", !lulus && "text-stone-900")}>{fmtScore(nilai)}</p>
          <p className={cn("mt-1 text-[13.5px]", lulus ? "text-white/80" : "text-stone-600")}>{benar} dari {qs.length} soal benar{!isPre && ` · KKM ${batch.kkm}`}</p>
        </div>
        <div className="space-y-2 px-6 py-5 text-[14px] text-stone-600">
          {isPre ? (
            <p>Materi selesai. Nilai ini akan dibandingkan dengan post-test untuk melihat kenaikan pemahaman.</p>
          ) : lulus ? (
            <p>Materi ditandai selesai. Nilai tertinggi Anda: <span className="font-mono font-semibold text-stone-900">{fmtScore(status.best)}</span>.</p>
          ) : status.canStart ? (
            <p>Sisa percobaan: <span className="font-semibold text-stone-900">{status.sisaReguler + status.grantsLeft}</span>. Pelajari lagi materi modul ini sebelum mencoba.</p>
          ) : status.inRemedial ? (
            <p>Percobaan reguler habis. Remedial tersedia setelah cooldown {quiz.cooldownJam} jam dan membuka ulang materi modul ini.</p>
          ) : (
            <p>Percobaan dan remedial habis. Quiz terkunci sampai admin menambah percobaan.</p>
          )}
          <div className="flex justify-center pt-2"><Button variant="secondary" onClick={onBack}>Kembali ke ringkasan quiz</Button></div>
        </div>
      </Card>

      {showKey ? (
        <section className="mt-6 space-y-3">
          <h2 className="text-[16px] font-bold text-stone-900">Pembahasan</h2>
          {qs.map((q, i) => {
            const ok = attempt.jawaban[q.id] === q.kunci;
            return (
              <Card key={q.id} className="p-4">
                <p className="text-[14px] font-semibold text-stone-900">{i + 1}. {q.pertanyaan}</p>
                <p className="mt-2 text-[13.5px]"><span className={ok ? "text-emerald-700" : "text-rose-600"}>{ok ? "Benar" : "Salah"}</span> · Jawaban Anda: {attempt.jawaban[q.id] != null ? q.opsi[attempt.jawaban[q.id]!] : "—"}</p>
                <p className="text-[13.5px] text-stone-700">Kunci: <span className="font-semibold">{q.opsi[q.kunci]}</span></p>
                {q.pembahasan && <p className="mt-1.5 rounded-lg bg-stone-50 px-3 py-2 text-[13px] text-stone-600">{q.pembahasan}</p>}
              </Card>
            );
          })}
        </section>
      ) : quiz.tampilPembahasan ? (
        <p className="mt-4 text-center text-[12.5px] text-stone-500">Pembahasan tampil setelah lulus, atau setelah percobaan dan remedial habis.</p>
      ) : null}
    </div>
  );
}
