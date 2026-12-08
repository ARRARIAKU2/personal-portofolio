"use client";
import { useState } from "react";
import { LuStar } from "react-icons/lu";
import { Button } from "@/components/portofolio-c/ui/Button";
import { Field, Textarea } from "@/components/portofolio-c/ui/form";
import { cn } from "@/lib/utils";

const LABELS = ["", "Sangat kurang", "Kurang", "Cukup", "Baik", "Sangat baik"];

export function StarRating({ value, onChange, name }: { value: number; onChange: (v: number) => void; name: string }) {
  return (
    <div role="radiogroup" aria-label={name} className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} — ${LABELS[n]}`}
          onClick={() => onChange(n)}
          className="rounded-md p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
        >
          <LuStar className={cn("size-7 transition-colors", n <= value ? "fill-amber-400 text-amber-500" : "text-stone-300 hover:text-amber-300")} />
        </button>
      ))}
      {value > 0 && <span className="ml-2 text-[13px] font-medium text-stone-600">{LABELS[value]}</span>}
    </div>
  );
}

export function EvaluationForm({ onSubmit, submitLabel = "Kirim evaluasi", compact }: { onSubmit: (rating: number, saran?: string) => void; submitLabel?: string; compact?: boolean }) {
  const [rating, setRating] = useState(0);
  const [saran, setSaran] = useState("");
  const [err, setErr] = useState<string>();
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!rating) return setErr("Pilih rating 1–5.");
        onSubmit(rating, saran.trim() || undefined);
      }}
    >
      <div>
        <p className="mb-1.5 text-[13px] font-semibold text-stone-800">Bagaimana penilaian Anda secara keseluruhan?</p>
        <StarRating value={rating} onChange={(v) => { setRating(v); setErr(undefined); }} name="Rating" />
        {err && <p className="mt-1 text-[12.5px] text-rose-600">{err}</p>}
      </div>
      <Field label="Saran" hint="Opsional">
        {(p) => <Textarea {...p} className={compact ? "min-h-20" : undefined} value={saran} onChange={(e) => setSaran(e.target.value)} maxLength={1000} placeholder="Apa yang bisa kami tingkatkan?" />}
      </Field>
      <Button type="submit">{submitLabel}</Button>
    </form>
  );
}
