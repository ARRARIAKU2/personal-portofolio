"use client";
import { useMemo, useState } from "react";
import { LuAward, LuCalendarClock, LuCircleCheck, LuFlaskConical, LuPlay, LuUsers, LuVideo, LuX } from "react-icons/lu";
import { useApp } from "@/components/portofolio-c/layout/AppShell";
import { CoverArt } from "@/components/portofolio-c/ui/art";
import { Button, ButtonLink } from "@/components/portofolio-c/ui/Button";
import { Input, Segmented } from "@/components/portofolio-c/ui/form";
import { Modal } from "@/components/portofolio-c/ui/Modal";
import { Badge, Callout, Card, EmptyState, PageHeader } from "@/components/portofolio-c/ui/primitives";
import { toast } from "@/components/portofolio-c/ui/toast";
import { countdown, fmtDateTime, fmtTime } from "@/lib/portofolio-c/format";
import { canCancelRegistration, presensiWindow } from "@/lib/portofolio-c/rules";
import { cancelWebinar, evaluateWebinar, joinWebinar, submitAttendance } from "@/stores/portofolio-c/actions";
import { BASE, webinarPublicStatus } from "@/stores/portofolio-c/selectors";
import { useNow } from "@/stores/portofolio-c/store";
import type { Webinar, WebinarRegistration } from "@/types/portofolio-c";
import { EvaluationForm } from "./EvaluationForm";

type Tab = "terdaftar" | "waitlist" | "selesai";

const REG_BADGE: Record<WebinarRegistration["status"], { label: string; tone: "teal" | "amber" | "emerald" | "rose" | "neutral" }> = {
  terdaftar: { label: "Terdaftar", tone: "teal" },
  waitlist: { label: "Waitlist", tone: "amber" },
  hadir: { label: "Hadir", tone: "emerald" },
  tidak_hadir: { label: "Tidak hadir", tone: "rose" },
  batal: { label: "Batal", tone: "neutral" },
};

export function WebinarsView() {
  const { s, user } = useApp();
  const now = useNow(1000);
  const [tab, setTab] = useState<Tab>("terdaftar");

  const rows = useMemo(
    () =>
      s.registrations
        .filter((r) => r.userId === user.id && r.status !== "batal")
        .map((r) => ({ r, w: s.webinars.find((w) => w.id === r.webinarId)! }))
        .filter((x) => x.w),
    [s.registrations, s.webinars, user.id],
  );
  const done = (w: Webinar) => Date.parse(w.selesaiAt) <= now;
  const groups: Record<Tab, typeof rows> = {
    terdaftar: rows.filter(({ r, w }) => r.status !== "waitlist" && !done(w)).sort((a, b) => Date.parse(a.w.mulaiAt) - Date.parse(b.w.mulaiAt)),
    waitlist: rows.filter(({ r, w }) => r.status === "waitlist" && !done(w)),
    selesai: rows.filter(({ r, w }) => done(w) && r.status !== "waitlist").sort((a, b) => Date.parse(b.w.mulaiAt) - Date.parse(a.w.mulaiAt)),
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Webinar saya" description="Gabung saat live, isi presensi awal & akhir, lalu evaluasi untuk mendapat sertifikat." actions={<ButtonLink href={`${BASE}/webinar`} variant="secondary">Cari webinar</ButtonLink>} />
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        options={[
          { value: "terdaftar", label: "Terdaftar", count: groups.terdaftar.length },
          { value: "waitlist", label: "Waitlist", count: groups.waitlist.length },
          { value: "selesai", label: "Selesai", count: groups.selesai.length },
        ]}
      />
      {groups[tab].length === 0 ? (
        <EmptyState icon={<LuVideo />} title={tab === "waitlist" ? "Tidak ada antrean waitlist" : tab === "selesai" ? "Belum ada webinar selesai" : "Belum ada webinar terdaftar"} description="Daftar webinar dari halaman jadwal publik." action={<ButtonLink href={`${BASE}/webinar`}>Lihat jadwal webinar</ButtonLink>} />
      ) : (
        <div className="space-y-4">
          {groups[tab].map(({ r, w }) => (
            <WebinarRow key={r.id} r={r} w={w} now={now} hasCert={s.certificates.find((c) => c.userId === user.id && c.sourceType === "webinar" && c.sourceId === w.id)?.id} liveStatus={webinarPublicStatus(s, w, now)} />
          ))}
        </div>
      )}
    </div>
  );
}

function WebinarRow({ r, w, now, hasCert, liveStatus }: { r: WebinarRegistration; w: Webinar; now: number; hasCert?: string; liveStatus: string }) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const live = liveStatus === "live";
  const isDone = liveStatus === "done";
  const badge = REG_BADGE[r.status];
  const needsEval = r.status === "hadir" && !r.evaluasi;

  const gabung = () => {
    const res = joinWebinar(w.id);
    if (!res.ok) return toast(res.error, "error");
    window.open(res.link, "_blank", "noopener,noreferrer");
    toast("Waktu Gabung tercatat. Isi presensi saat jendelanya dibuka.", "info");
  };

  return (
    <Card as="article" className="overflow-hidden">
      <div className="grid md:grid-cols-[180px_1fr]">
        <CoverArt hue={w.hue} seed={w.kode} variant="webinar" label={w.kode} className="h-28 md:h-full" />
        <div className="p-5">
          <div className="flex flex-wrap items-center gap-1.5">
            {live && <Badge tone="rose" dot>Sedang berlangsung</Badge>}
            <Badge tone={badge.tone}>{r.status === "waitlist" ? `Waitlist · urutan ${r.urutanWaitlist}` : badge.label}</Badge>
            {w.jp ? <Badge tone="neutral">{w.jp} JP</Badge> : null}
            {w.wajibEvaluasi && <Badge tone="stone">Wajib evaluasi</Badge>}
          </div>
          <h3 className="mt-2 text-[16px] font-semibold leading-snug text-stone-900">{w.judul}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-stone-500">
            <span className="flex items-center gap-1"><LuCalendarClock className="size-3.5" /> {fmtDateTime(w.mulaiAt)} – {fmtTime(w.selesaiAt)} WIB</span>
            <span className="flex items-center gap-1"><LuUsers className="size-3.5" /> {w.narasumber.map((n) => n.nama).join(", ")}</span>
          </p>

          {!isDone && !live && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[13px] text-stone-600">Mulai dalam <span className="font-mono font-semibold tabular-nums text-stone-900">{countdown(w.mulaiAt, now)}</span> · pengingat dikirim H-1 dan 1 jam sebelum.</p>
              {canCancelRegistration(w, now) ? (
                <Button size="sm" variant="ghost" onClick={() => setConfirmCancel(true)}><LuX className="size-3.5" /> {r.status === "waitlist" ? "Keluar waitlist" : "Batalkan"}</Button>
              ) : (
                <span className="text-[12px] text-stone-400">Pembatalan ditutup 1 jam sebelum mulai</span>
              )}
            </div>
          )}

          {live && (r.status === "terdaftar" || r.status === "hadir") && (
            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <Button onClick={gabung}><LuPlay className="size-4" /> Gabung ({w.platform})</Button>
                <span className="text-[13px] text-stone-500">{r.joinAt ? <>Gabung tercatat {fmtTime(r.joinAt)} WIB</> : "Buka Gabung dulu — syarat presensi sah (BR-12)."}</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <AttendanceBox w={w} tahap="awal" doneAt={r.presensiAwalAt} joined={!!r.joinAt} now={now} />
                <AttendanceBox w={w} tahap="akhir" doneAt={r.presensiAkhirAt} joined={!!r.joinAt} now={now} />
              </div>
              <Callout tone="sky" icon={<LuFlaskConical />} title="Mode demo">
                Di sesi nyata kode ditampilkan narasumber di layar. Untuk mencoba alur ini: kode awal <code className="rounded bg-white px-1.5 py-0.5 font-mono font-semibold">{w.kodeAwal}</code>, kode akhir <code className="rounded bg-white px-1.5 py-0.5 font-mono font-semibold">{w.kodeAkhir}</code>. Kode akhir hanya diterima mulai 15 menit sebelum selesai ({fmtTime(new Date(presensiWindow(w, "akhir").start).toISOString())} WIB).
              </Callout>
            </div>
          )}

          {(isDone || r.status === "hadir") && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {isDone && r.status === "terdaftar" && <p className="text-[13px] text-stone-500">Kehadiran sedang direkap.</p>}
              {r.status === "tidak_hadir" && <p className="text-[13px] text-stone-500">Presensi tidak lengkap. Hubungi admin bila ada kendala teknis.</p>}
              {hasCert && (
                <ButtonLink href={`${BASE}/dashboard/sertifikat`} size="sm" variant="subtle"><LuAward className="size-3.5" /> Sertifikat terbit</ButtonLink>
              )}
              {isDone && w.linkRekaman && (
                <ButtonLink href={`${BASE}/webinar/${w.slug}`} size="sm" variant="secondary"><LuPlay className="size-3.5" /> Tonton rekaman</ButtonLink>
              )}
              {r.evaluasi && <span className="flex items-center gap-1 text-[13px] text-emerald-700"><LuCircleCheck className="size-4" /> Evaluasi terkirim</span>}
            </div>
          )}

          {needsEval && (
            <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50/70 p-4">
              <p className="mb-3 text-[14px] font-semibold text-stone-900">Evaluasi webinar {w.wajibEvaluasi ? "(wajib sebelum sertifikat terbit)" : "(opsional)"}</p>
              <EvaluationForm
                compact
                onSubmit={(rating, saran) => {
                  const res = evaluateWebinar(w.id, rating, saran);
                  if (!res.ok) return toast(res.error, "error");
                  toast(w.certTemplateId ? "Terima kasih! Sertifikat webinar diterbitkan." : "Terima kasih atas evaluasinya.");
                }}
              />
            </div>
          )}
        </div>
      </div>

      <Modal
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title={r.status === "waitlist" ? "Keluar dari waitlist?" : "Batalkan pendaftaran?"}
        description={r.status === "waitlist" ? undefined : "Kursi Anda akan langsung diberikan ke urutan waitlist teratas."}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmCancel(false)}>Tidak</Button>
            <Button
              variant="danger"
              onClick={() => {
                const res = cancelWebinar(w.id);
                setConfirmCancel(false);
                if (!res.ok) return toast(res.error, "error");
                toast("Pendaftaran dibatalkan.", "info");
              }}
            >
              Ya, batalkan
            </Button>
          </>
        }
      >
        <p className="text-sm text-stone-600">{w.judul}</p>
      </Modal>
    </Card>
  );
}

function AttendanceBox({ w, tahap, doneAt, joined, now }: { w: Webinar; tahap: "awal" | "akhir"; doneAt?: string; joined: boolean; now: number }) {
  const [kode, setKode] = useState("");
  const win = presensiWindow(w, tahap);
  const state = doneAt ? "done" : now < win.start ? "soon" : now > win.end ? "closed" : "open";
  const id = `presensi-${w.id}-${tahap}`;
  return (
    <form
      className="rounded-xl border border-stone-200 p-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        const res = submitAttendance(w.id, tahap, kode);
        if (!res.ok) return toast(res.error, "error");
        setKode("");
        toast(res.hadir ? "Presensi lengkap — status Anda hadir." : `Presensi ${tahap} tercatat.`);
      }}
    >
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-[13px] font-semibold text-stone-800">Presensi {tahap}</label>
        {state === "done" ? (
          <Badge tone="emerald">Tercatat {fmtTime(doneAt)}</Badge>
        ) : state === "open" ? (
          <Badge tone="teal" dot>Dibuka s.d. {fmtTime(new Date(win.end).toISOString())}</Badge>
        ) : state === "soon" ? (
          <Badge tone="neutral">Dibuka {fmtTime(new Date(win.start).toISOString())}</Badge>
        ) : (
          <Badge tone="rose">Ditutup</Badge>
        )}
      </div>
      {state !== "done" && (
        <div className="mt-2.5 flex gap-2">
          <Input id={id} value={kode} onChange={(e) => setKode(e.target.value.toUpperCase())} maxLength={6} placeholder="Kode 6 karakter" autoComplete="off" className="h-10 font-mono uppercase tracking-[0.2em]" disabled={state !== "open" || !joined} />
          <Button type="submit" size="md" disabled={state !== "open" || !joined || kode.length < 6}>Kirim</Button>
        </div>
      )}
      {state === "open" && !joined && <p className="mt-1.5 text-[12px] text-stone-500">Klik Gabung terlebih dahulu.</p>}
    </form>
  );
}

