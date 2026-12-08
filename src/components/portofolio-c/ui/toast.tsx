"use client";
import { useSyncExternalStore } from "react";
import { LuCircleAlert, LuCircleCheck, LuInfo } from "react-icons/lu";
import { cn } from "@/lib/utils";

type ToastTone = "success" | "error" | "info";
interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
}

let toasts: Toast[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function toast(message: string, tone: ToastTone = "success") {
  const id = ++seq;
  toasts = [...toasts, { id, message, tone }].slice(-4);
  emit();
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    emit();
  }, 4200);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const EMPTY: Toast[] = [];

export function Toaster() {
  const list = useSyncExternalStore(subscribe, () => toasts, () => EMPTY);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[200] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end sm:pr-6">
      {list.map((t) => (
        <div
          key={t.id}
          role={t.tone === "error" ? "alert" : "status"}
          className={cn(
            "pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-xl border bg-white px-4 py-3 text-[13.5px] text-stone-800 shadow-lg animate-in fade-in slide-in-from-bottom-2",
            t.tone === "error" ? "border-rose-200" : t.tone === "info" ? "border-sky-200" : "border-teal-200",
          )}
        >
          {t.tone === "error" ? <LuCircleAlert className="mt-0.5 size-4 shrink-0 text-rose-600" /> : t.tone === "info" ? <LuInfo className="mt-0.5 size-4 shrink-0 text-sky-600" /> : <LuCircleCheck className="mt-0.5 size-4 shrink-0 text-teal-700" />}
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
