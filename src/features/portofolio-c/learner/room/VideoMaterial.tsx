"use client";
// F-11: a simulated player (the demo ships no media). It behaves like the real
// one: forward seeking stops at the furthest contiguous watched second, watched
// ranges are sent as a heartbeat every 15 s and validated by the "server"
// (acceptVideoHeartbeat), playback pauses when the tab is hidden, and the
// learner resumes from the last saved position.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LuCaptions, LuCircleCheck, LuMaximize, LuMinimize, LuPause, LuPlay, LuRotateCcw, LuVolume2, LuVolumeX } from "react-icons/lu";
import { Badge } from "@/components/portofolio-c/ui/primitives";
import { toast } from "@/components/portofolio-c/ui/toast";
import { clock } from "@/lib/portofolio-c/format";
import { furthestWatched, mergeRanges, videoWatchedPercent, type Range } from "@/lib/portofolio-c/rules";
import { cn } from "@/lib/utils";
import { videoProgress } from "@/stores/portofolio-c/actions";
import type { Material, MaterialProgress } from "@/types/portofolio-c";

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
const TICK_MS = 250;
const BEAT_MS = 15_000;

export function VideoMaterial({ material, progress, hue }: { material: Material; progress?: MaterialProgress; hue: number }) {
  const v = material.video!;
  const duration = v.durasiDetik;
  const done = progress?.status === "selesai";
  const saved = useMemo<Range[]>(() => (progress?.watchedRanges ?? []) as Range[], [progress?.watchedRanges]);

  const [position, setPosition] = useState(() => {
    const p = progress?.posisi ?? 0;
    return p >= duration - 1 ? 0 : p;
  });
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [subs, setSubs] = useState(v.subtitle);
  const [full, setFull] = useState(false);
  const [local, setLocal] = useState<Range[]>([]);

  const wrap = useRef<HTMLDivElement>(null);
  const segStart = useRef<number | null>(null);
  const posRef = useRef(position);
  const localRef = useRef<Range[]>([]);
  const lastBeat = useRef(Date.now());
  posRef.current = position;
  localRef.current = local;

  const allRanges = useMemo(() => mergeRanges([...saved, ...local]), [saved, local]);
  const furthest = Math.max(furthestWatched(allRanges), 0);
  const serverPct = videoWatchedPercent(saved, duration);
  const chapter = [...v.bab].reverse().find((b) => b.at <= position) ?? v.bab[0];

  /** Close the open segment [segStart, position] into the local ranges. */
  const closeSegment = useCallback(() => {
    if (segStart.current == null) return;
    const seg: Range = [segStart.current, posRef.current];
    segStart.current = null;
    if (seg[1] > seg[0]) {
      const next = mergeRanges([...localRef.current, seg]);
      localRef.current = next;
      setLocal(next);
    }
  }, []);

  const beat = useCallback(
    () => {
      const elapsed = (Date.now() - lastBeat.current) / 1000;
      if (elapsed < 10) return; // the server ignores beats closer than 10 s
      const wasOpen = segStart.current != null;
      closeSegment();
      if (wasOpen) segStart.current = posRef.current;
      const ranges = mergeRanges([...saved, ...localRef.current]);
      const res = videoProgress(material.id, posRef.current, ranges, elapsed);
      lastBeat.current = Date.now();
      if (!res.ok) return toast(res.error, "error");
      if (res.anomaly) toast("Sebagian rentang tontonan ditolak server (lebih cepat dari waktu nyata).", "info");
      if (res.completed && !done) toast("Video selesai ditonton — materi ditandai selesai.");
    },
    [closeSegment, saved, material.id, done],
  );

  // Playback clock.
  useEffect(() => {
    if (!playing) return;
    if (segStart.current == null) segStart.current = posRef.current;
    const t = setInterval(() => {
      setPosition((p) => {
        const n = Math.min(duration, p + (TICK_MS / 1000) * speed);
        posRef.current = n;
        if (n >= duration) {
          setPlaying(false);
        }
        return n;
      });
    }, TICK_MS);
    return () => clearInterval(t);
  }, [playing, speed, duration]);

  // On pause / end: close the segment and try a heartbeat.
  useEffect(() => {
    if (playing) return;
    closeSegment();
    beat();
  }, [playing, closeSegment, beat]);

  // Heartbeat every 15 s while playing.
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => beat(), BEAT_MS);
    return () => clearInterval(t);
  }, [playing, beat]);

  // Pause automatically when the tab is hidden; flush on unload/unmount.
  useEffect(() => {
    const onVis = () => document.visibilityState === "hidden" && setPlaying(false);
    const onUnload = () => {
      closeSegment();
      beat();
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("beforeunload", onUnload);
      onUnload();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [material.id]);

  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === wrap.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const seek = (target: number) => {
    const limit = Math.max(furthest, posRef.current);
    let t = Math.max(0, Math.min(duration, target));
    if (t > limit + 0.5) {
      t = limit;
      toast("Tidak bisa melompat ke bagian yang belum ditonton.", "info");
    }
    closeSegment();
    posRef.current = t;
    setPosition(t);
    if (playing) segStart.current = t;
  };

  const togglePlay = () => {
    if (position >= duration) seek(0);
    setPlaying((p) => !p);
  };

  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else wrap.current?.requestFullscreen?.().catch(() => toast("Layar penuh tidak didukung di peramban ini.", "info"));
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === " " || e.key === "k") {
      e.preventDefault();
      togglePlay();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      seek(position + 5);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      seek(position - 5);
    }
  };

  const pct = (x: number) => `${(x / duration) * 100}%`;
  const caption = chapter ? `${chapter.judul}. ${captionLine(chapter.judul, Math.floor(position / 6))}` : "";

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-4 flex flex-wrap items-center gap-2 text-[13px] text-stone-500">
        <Badge tone="teal">Video · {v.sumber === "youtube" ? "YouTube" : "HLS"}</Badge>
        <span>Durasi {clock(duration)}</span>
        {done ? <Badge tone="emerald"><LuCircleCheck className="size-3" /> Selesai</Badge> : <span>Selesai otomatis saat ≥ {v.ambang}% tertonton</span>}
      </div>
      <h1 className="mb-5 text-2xl font-bold tracking-tight text-stone-900 md:text-[28px]">{material.judul}</h1>

      <div ref={wrap} className={cn("group overflow-hidden rounded-2xl bg-stone-950 text-white shadow-xl", full && "flex flex-col justify-center rounded-none")} tabIndex={0} onKeyDown={onKey} aria-label="Pemutar video. Spasi untuk putar/jeda, panah untuk maju/mundur 5 detik.">
        <div className="relative aspect-video w-full cursor-pointer select-none" onClick={togglePlay} style={{ background: `radial-gradient(120% 90% at 20% 10%, hsl(${hue} 45% 32%), hsl(${hue + 30} 50% 10%))` }}>
          <div className="pc-dots absolute inset-0 opacity-20" aria-hidden />
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-300/90">{chapter?.judul}</p>
            <p className="mt-2 max-w-[28ch] text-balance text-xl font-bold md:text-3xl">{material.judul}</p>
            <div className="mt-6 flex h-8 items-end gap-1" aria-hidden>
              {Array.from({ length: 24 }, (_, i) => (
                <span key={i} className="w-1 rounded-full bg-white/50 transition-[height] duration-200" style={{ height: playing ? `${8 + ((Math.sin(position * 3 + i) + 1) / 2) * 24}px` : "6px" }} />
              ))}
            </div>
          </div>
          {!playing && (
            <span className="absolute left-1/2 top-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-stone-900 shadow-xl transition-transform group-hover:scale-105">
              {position >= duration ? <LuRotateCcw className="size-7" /> : <LuPlay className="ml-1 size-7" />}
            </span>
          )}
          {subs && playing && (
            <p className="absolute inset-x-0 bottom-4 mx-auto w-fit max-w-[90%] rounded bg-black/70 px-3 py-1 text-center text-[14px] md:text-[16px]">{caption}</p>
          )}
          <span className="absolute right-3 top-3 rounded bg-black/40 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white/80">Simulasi</span>
        </div>

        {/* Timeline */}
        <div className="px-4 pt-3">
          <div
            role="slider"
            tabIndex={0}
            aria-label="Posisi video"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(position)}
            aria-valuetext={`${clock(position)} dari ${clock(duration)}`}
            onKeyDown={onKey}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              seek(((e.clientX - rect.left) / rect.width) * duration);
            }}
            className="relative h-3 cursor-pointer rounded-full bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            {allRanges.map(([a, b], i) => (
              <span key={i} className="absolute inset-y-0 rounded-full bg-teal-400/50" style={{ left: pct(a), width: pct(b - a) }} />
            ))}
            <span className="absolute inset-y-0 left-0 rounded-full bg-amber-400" style={{ width: pct(position) }} />
            <span className="absolute -top-1 bottom-[-4px] w-0.5 bg-white/70" style={{ left: pct(furthest) }} title="Posisi terjauh yang sudah ditonton" />
            {v.bab.slice(1).map((b) => (
              <span key={b.at} className="absolute inset-y-0 w-0.5 bg-stone-950" style={{ left: pct(b.at) }} title={b.judul} />
            ))}
            <span className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow" style={{ left: pct(position) }} />
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-3">
          <button type="button" onClick={togglePlay} className="grid size-9 place-items-center rounded-lg hover:bg-white/10" aria-label={playing ? "Jeda" : "Putar"}>
            {playing ? <LuPause className="size-5" /> : <LuPlay className="size-5" />}
          </button>
          <span className="font-mono text-[13px] tabular-nums text-white/80">{clock(position)} / {clock(duration)}</span>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setMuted((m) => !m)} className="grid size-9 place-items-center rounded-lg hover:bg-white/10" aria-label={muted ? "Nyalakan suara" : "Bisukan"}>
              {muted || volume === 0 ? <LuVolumeX className="size-5" /> : <LuVolume2 className="size-5" />}
            </button>
            <input type="range" min={0} max={1} step={0.05} value={muted ? 0 : volume} onChange={(e) => { setVolume(Number(e.target.value)); setMuted(false); }} className="hidden w-20 accent-amber-400 sm:block" aria-label="Volume" />
          </div>
          <div className="ml-auto flex items-center gap-1">
            <label className="sr-only" htmlFor={`speed-${material.id}`}>Kecepatan</label>
            <select id={`speed-${material.id}`} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="h-9 rounded-lg bg-white/10 px-2 text-[13px] font-semibold text-white focus:outline-none focus:ring-2 focus:ring-amber-300">
              {SPEEDS.map((sp) => <option key={sp} value={sp} className="text-stone-900">{sp.toLocaleString("id-ID")}×</option>)}
            </select>
            <button type="button" onClick={() => setSubs((x) => !x)} disabled={!v.subtitle} className={cn("grid size-9 place-items-center rounded-lg hover:bg-white/10 disabled:opacity-30", subs && "text-amber-300")} aria-pressed={subs} aria-label="Subtitle">
              <LuCaptions className="size-5" />
            </button>
            <button type="button" onClick={toggleFull} className="grid size-9 place-items-center rounded-lg hover:bg-white/10" aria-label={full ? "Keluar layar penuh" : "Layar penuh"}>
              {full ? <LuMinimize className="size-5" /> : <LuMaximize className="size-5" />}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
        <div>
          <div className="mb-1.5 flex justify-between text-[13px]">
            <span className="text-stone-600">Tertonton (tercatat server)</span>
            <span className="font-mono font-semibold tabular-nums text-stone-900">{Math.floor(serverPct)}% <span className="font-normal text-stone-400">/ ambang {v.ambang}%</span></span>
          </div>
          <div className="relative h-2 rounded-full bg-stone-200">
            <div className="h-full rounded-full bg-teal-600 transition-[width] duration-500" style={{ width: `${serverPct}%` }} />
            <span className="absolute -top-1 h-4 w-0.5 bg-amber-500" style={{ left: `${v.ambang}%` }} aria-hidden />
          </div>
          <p className="mt-1.5 text-[12px] text-stone-500">Progress dikirim tiap 15 detik dan saat dijeda. Kecepatan 2× tetap dihitung; lompat ke depan tidak.</p>
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-4">
        <h2 className="mb-2 text-[14px] font-semibold text-stone-900">Bab</h2>
        <ol className="space-y-1">
          {v.bab.map((b) => {
            const reachable = b.at <= Math.max(furthest, position) + 0.5;
            return (
              <li key={b.at}>
                <button type="button" onClick={() => seek(b.at)} disabled={!reachable} className={cn("flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-[13.5px] hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50", chapter?.at === b.at && "bg-teal-50 font-semibold text-teal-900")}>
                  <span className="font-mono text-[12px] tabular-nums text-stone-500">{clock(b.at)}</span> {b.judul}
                </button>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

const LINES = [
  "Mari kita lihat contohnya di meja layanan.",
  "Perhatikan sumber informasi sebelum bertindak.",
  "Langkah ini menjaga data warga tetap aman.",
  "Diskusikan dengan atasan bila ragu.",
  "Catat setiap keputusan agar dapat ditelusuri.",
];
function captionLine(seed: string, n: number) {
  return LINES[(seed.length + n) % LINES.length];
}
