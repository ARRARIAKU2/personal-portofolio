"use client";
// F-10: rich text or (simulated) PDF. "Tandai selesai" unlocks only after the
// learner reaches the end; the scroll position is saved and restored.
import { useEffect, useMemo, useRef, useState } from "react";
import { LuChevronLeft, LuChevronRight, LuCircleCheck, LuClock, LuFileText } from "react-icons/lu";
import { Button } from "@/components/portofolio-c/ui/Button";
import { Badge } from "@/components/portofolio-c/ui/primitives";
import { RichBlocks } from "@/components/portofolio-c/ui/RichBlocks";
import { toast } from "@/components/portofolio-c/ui/toast";
import { readingMinutes } from "@/lib/portofolio-c/rules";
import { completeReading, saveScroll } from "@/stores/portofolio-c/actions";
import type { Material, MaterialProgress } from "@/types/portofolio-c";

export function ReadingMaterial({ material, progress, scrollRef }: { material: Material; progress?: MaterialProgress; scrollRef: React.RefObject<HTMLDivElement | null> }) {
  const r = material.reading!;
  const done = progress?.status === "selesai";
  const minutes = readingMinutes(r.blocks);
  const [reachedEnd, setReachedEnd] = useState(done);
  const sentinel = useRef<HTMLDivElement>(null);

  // Restore the last scroll position once, then save it (throttled) while reading.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || r.format === "pdf") return;
    const ratio = progress?.posisiScroll ?? 0;
    if (ratio > 0 && !done) requestAnimationFrame(() => (el.scrollTop = ratio * (el.scrollHeight - el.clientHeight)));
    let last = 0;
    const onScroll = () => {
      const t = Date.now();
      if (t - last < 1500) return;
      last = t;
      const max = el.scrollHeight - el.clientHeight;
      if (max > 0) saveScroll(material.id, el.scrollTop / max);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [material.id]);

  // Reaching the sentinel at the end enables the button (short content: immediately).
  useEffect(() => {
    if (r.format === "pdf" || !sentinel.current) return;
    const io = new IntersectionObserver(([e]) => e?.isIntersecting && setReachedEnd(true), { root: scrollRef.current, threshold: 0.5 });
    io.observe(sentinel.current);
    return () => io.disconnect();
  }, [r.format, scrollRef, material.id]);

  const markDone = () => {
    const res = completeReading(material.id);
    if (!res.ok) return toast(res.error, "error");
    toast("Materi ditandai selesai.");
  };

  return (
    <article className="mx-auto max-w-[72ch]">
      <div className="mb-6 flex flex-wrap items-center gap-2 text-[13px] text-stone-500">
        <Badge tone="teal">{r.format === "pdf" ? "PDF" : "Bacaan"}</Badge>
        <span className="flex items-center gap-1"><LuClock className="size-3.5" /> Estimasi {minutes} menit baca</span>
        {done && <Badge tone="emerald"><LuCircleCheck className="size-3" /> Selesai</Badge>}
      </div>
      <h1 className="mb-6 text-2xl font-bold tracking-tight text-stone-900 md:text-[28px]">{material.judul}</h1>

      {r.format === "pdf" ? (
        <PdfViewer blocks={r.blocks} pages={r.pdfHalaman ?? 4} title={material.judul} onLastPage={() => setReachedEnd(true)} />
      ) : (
        <>
          <RichBlocks blocks={r.blocks} />
          <div ref={sentinel} className="h-px" aria-hidden />
        </>
      )}

      <div className="mt-10 flex flex-col items-start gap-3 rounded-2xl border border-stone-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[13.5px] text-stone-600">
          {done ? "Materi ini sudah selesai." : reachedEnd ? "Anda sudah sampai akhir materi." : r.format === "pdf" ? "Buka sampai halaman terakhir untuk menandai selesai." : "Gulir sampai akhir untuk menandai selesai."}
        </p>
        <Button onClick={markDone} disabled={done || !reachedEnd}>
          <LuCircleCheck className="size-4" /> {done ? "Sudah selesai" : "Tandai selesai"}
        </Button>
      </div>
    </article>
  );
}

function PdfViewer({ blocks, pages, title, onLastPage }: { blocks: string[]; pages: number; title: string; onLastPage: () => void }) {
  const [page, setPage] = useState(1);
  const chunks = useMemo(() => {
    const per = Math.ceil(blocks.length / pages);
    return Array.from({ length: pages }, (_, i) => blocks.slice(i * per, (i + 1) * per));
  }, [blocks, pages]);
  useEffect(() => {
    if (page === pages) onLastPage();
  }, [page, pages, onLastPage]);
  return (
    <div className="overflow-hidden rounded-2xl border border-stone-300 bg-stone-700">
      <div className="flex items-center justify-between gap-2 bg-stone-800 px-3 py-2 text-[12.5px] text-white/80">
        <span className="flex min-w-0 items-center gap-1.5 truncate"><LuFileText className="size-3.5 shrink-0" /> {title}.pdf</span>
        <span className="shrink-0">Unduh dinonaktifkan admin</span>
      </div>
      <div className="p-3 sm:p-6">
        <div className="mx-auto aspect-[210/297] max-h-[70vh] w-full max-w-[520px] overflow-hidden rounded bg-white p-[7%] shadow-xl">
          <p className="mb-3 text-right font-mono text-[10px] text-stone-400">Halaman {page}</p>
          <RichBlocks blocks={chunks[page - 1]?.length ? chunks[page - 1]! : ["(halaman lampiran)"]} className="text-[12.5px] leading-relaxed" />
        </div>
      </div>
      <div className="flex items-center justify-center gap-3 bg-stone-800 px-3 py-2 text-white">
        <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="grid size-8 place-items-center rounded-lg hover:bg-white/10 disabled:opacity-30" aria-label="Halaman sebelumnya"><LuChevronLeft /></button>
        <span className="font-mono text-[13px] tabular-nums" aria-live="polite">{page} / {pages}</span>
        <button type="button" onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page === pages} className="grid size-8 place-items-center rounded-lg hover:bg-white/10 disabled:opacity-30" aria-label="Halaman berikutnya"><LuChevronRight /></button>
      </div>
    </div>
  );
}
