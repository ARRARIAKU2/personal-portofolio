"use client";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/portofolio-c/format";

export type Tone = "neutral" | "teal" | "amber" | "rose" | "sky" | "violet" | "emerald" | "stone";

const TONES: Record<Tone, string> = {
  neutral: "bg-stone-100 text-stone-700 ring-stone-200",
  stone: "bg-white text-stone-600 ring-stone-200",
  teal: "bg-teal-50 text-teal-800 ring-teal-200",
  emerald: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  rose: "bg-rose-50 text-rose-700 ring-rose-200",
  sky: "bg-sky-50 text-sky-800 ring-sky-200",
  violet: "bg-violet-50 text-violet-800 ring-violet-200",
};

export function Badge({ tone = "neutral", className, children, dot }: { tone?: Tone; className?: string; children: React.ReactNode; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-semibold ring-1 ring-inset", TONES[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current opacity-80" aria-hidden />}
      {children}
    </span>
  );
}

export function Card({ className, children, as: As = "div", ...props }: React.HTMLAttributes<HTMLElement> & { as?: "div" | "section" | "article" | "li" }) {
  return (
    <As className={cn("min-w-0 rounded-2xl border border-stone-200/80 bg-white shadow-[0_1px_2px_rgba(20,32,31,0.04)]", className)} {...props}>
      {children}
    </As>
  );
}

export function CardHeader({ title, description, action, className }: { title: React.ReactNode; description?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-start justify-between gap-4 px-5 pt-5", className)}>
      <div className="min-w-0">
        <h3 className="text-[15px] font-semibold tracking-tight text-stone-900">{title}</h3>
        {description && <p className="mt-0.5 text-[13px] text-stone-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function ProgressBar({ value, className, tone = "teal", label }: { value: number; className?: string; tone?: "teal" | "amber" | "rose"; label?: string }) {
  const color = tone === "amber" ? "bg-amber-500" : tone === "rose" ? "bg-rose-500" : "bg-teal-600";
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-stone-200/80", className)}
    >
      <div className={cn("h-full rounded-full transition-[width] duration-500 ease-out", color)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export function ProgressRing({ value, size = 112, stroke = 10, children, label }: { value: number; size?: number; stroke?: number; children?: React.ReactNode; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={label ?? `${Math.round(pct)}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e7e5df" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#0f766e"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (pct / 100) * c}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function EmptyState({ icon, title, description, action, className }: { icon?: React.ReactNode; title: string; description?: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white/60 px-6 py-12 text-center", className)}>
      {icon && <div className="mb-3 grid size-11 place-items-center rounded-xl bg-teal-50 text-xl text-teal-700">{icon}</div>}
      <p className="font-semibold text-stone-900">{title}</p>
      {description && <p className="mt-1 max-w-[46ch] text-sm text-stone-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, icon, trend, className }: { label: string; value: React.ReactNode; hint?: React.ReactNode; icon?: React.ReactNode; trend?: number; className?: string }) {
  return (
    <Card className={cn("p-4", className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12.5px] font-medium text-stone-500">{label}</p>
        {icon && <span className="text-base text-teal-700">{icon}</span>}
      </div>
      <p className="mt-2 font-mono text-[26px] font-semibold tracking-tight text-stone-900 tabular-nums">{value}</p>
      {(hint || trend != null) && (
        <div className="mt-1 flex items-center gap-1.5 text-xs text-stone-500">
          {trend != null && (
            <span className={cn("font-semibold tabular-nums", trend >= 0 ? "text-emerald-700" : "text-rose-600")}>
              {trend >= 0 ? "▲" : "▼"} {Math.abs(trend)}%
            </span>
          )}
          {hint}
        </div>
      )}
    </Card>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-stone-200/70", className)} />;
}

export function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-10" aria-busy="true" aria-label="Memuat">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <div className="grid gap-4 pt-4 sm:grid-cols-3">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-64" />
    </div>
  );
}

const AVATAR_HUES = [168, 28, 212, 262, 340, 128, 48, 190];

export function Avatar({ name, size = 36, className }: { name: string; size?: number; className?: string }) {
  const hue = AVATAR_HUES[[...name].reduce((s, ch) => s + ch.charCodeAt(0), 0) % AVATAR_HUES.length];
  return (
    <span
      aria-hidden
      className={cn("inline-grid shrink-0 place-items-center rounded-full font-semibold text-white", className)}
      style={{ width: size, height: size, fontSize: size * 0.38, background: `linear-gradient(135deg, hsl(${hue} 45% 38%), hsl(${hue + 30} 50% 28%))` }}
    >
      {initials(name) || "?"}
    </span>
  );
}

export function Kicker({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("text-[12px] font-semibold uppercase tracking-[0.14em] text-teal-700", className)}>{children}</p>;
}

export function PageHeader({ title, description, actions, kicker, className }: { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; kicker?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {kicker && <Kicker className="mb-1.5">{kicker}</Kicker>}
        <h1 className="text-2xl font-bold tracking-tight text-stone-900 md:text-[28px]">{title}</h1>
        {description && <p className="mt-1 max-w-[65ch] text-[14px] text-stone-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Small callout used for demo hints, rule explanations and inline alerts. */
export function Callout({ tone = "teal", title, children, icon, className }: { tone?: "teal" | "amber" | "rose" | "sky"; title?: React.ReactNode; children?: React.ReactNode; icon?: React.ReactNode; className?: string }) {
  const map = {
    teal: "border-teal-200 bg-teal-50/70 text-teal-900",
    amber: "border-amber-200 bg-amber-50 text-amber-900",
    rose: "border-rose-200 bg-rose-50 text-rose-900",
    sky: "border-sky-200 bg-sky-50 text-sky-900",
  };
  return (
    <div role={tone === "rose" ? "alert" : undefined} className={cn("flex gap-3 rounded-xl border px-4 py-3 text-[13.5px]", map[tone], className)}>
      {icon && <span className="mt-0.5 shrink-0 text-base">{icon}</span>}
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title && "mt-0.5", "opacity-90")}>{children}</div>}
      </div>
    </div>
  );
}
