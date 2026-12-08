"use client";
// Generated artwork so the demo needs no photo assets: course/webinar covers,
// a deterministic QR-style mark, and the agency logo.
import { cn } from "@/lib/utils";

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Abstract geometric cover keyed on a hue and a seed string. */
export function CoverArt({ hue, seed, label, className, variant = "course" }: { hue: number; seed: string; label?: string; className?: string; variant?: "course" | "webinar" | "news" }) {
  const h = hash(seed);
  const shapes = Array.from({ length: 5 }, (_, i) => {
    const v = (h >> (i * 5)) & 31;
    return { x: (v * 13 + i * 37) % 100, y: ((v * 7 + i * 23) % 70) + 10, r: 10 + ((v * 3) % 26), kind: (v + i) % 3 };
  });
  return (
    <div
      className={cn("relative overflow-hidden", className)}
      style={{ background: `linear-gradient(140deg, hsl(${hue} 42% 30%) 0%, hsl(${hue + 24} 48% 22%) 100%)` }}
      aria-hidden
    >
      <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <defs>
          <pattern id={`dots-${seed}`} width="6" height="6" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.6" fill="white" opacity="0.18" />
          </pattern>
        </defs>
        <rect width="160" height="90" fill={`url(#dots-${seed})`} />
        {shapes.map((s, i) =>
          s.kind === 0 ? (
            <circle key={i} cx={s.x * 1.6} cy={s.y} r={s.r} fill={`hsl(${hue + 40} 60% 70%)`} opacity={0.16 + i * 0.03} />
          ) : s.kind === 1 ? (
            <rect key={i} x={s.x * 1.6 - s.r} y={s.y - s.r / 2} width={s.r * 2} height={s.r} rx={s.r / 2} fill={`hsl(${hue - 20} 70% 80%)`} opacity={0.12 + i * 0.02} transform={`rotate(${(s.x % 4) * 15 - 30} ${s.x * 1.6} ${s.y})`} />
          ) : (
            <path key={i} d={`M${s.x * 1.6} ${s.y - s.r} l${s.r} ${s.r * 1.6} h${-s.r * 2} z`} fill="#fbbf24" opacity={0.18} />
          ),
        )}
        {variant === "webinar" && (
          <g opacity="0.9">
            <circle cx="132" cy="22" r="9" fill="white" opacity="0.15" />
            <path d="M129 17.5 l8 4.5 -8 4.5z" fill="white" />
          </g>
        )}
      </svg>
      {label && (
        <span className="absolute bottom-2.5 left-3 rounded-md bg-black/25 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tracking-wider text-white/90 backdrop-blur-sm">
          {label}
        </span>
      )}
    </div>
  );
}

/**
 * QR-style mark derived from the verification token. It mirrors the layout of a
 * real QR (finder patterns + data modules) but is NOT a scannable code — the
 * verification URL is printed beside it.
 */
export function PseudoQr({ value, size = 96, className }: { value: string; size?: number; className?: string }) {
  const n = 25;
  const cells: boolean[] = [];
  let h = hash(value);
  for (let i = 0; i < n * n; i++) {
    if (i % 16 === 0) h = hash(`${value}:${i}`);
    cells.push(((h >> (i % 16)) & 1) === 1);
  }
  const inFinder = (x: number, y: number) => (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8);
  const finder = (ox: number, oy: number) => (
    <g key={`${ox}-${oy}`}>
      <rect x={ox} y={oy} width="7" height="7" fill="currentColor" />
      <rect x={ox + 1} y={oy + 1} width="5" height="5" fill="white" />
      <rect x={ox + 2} y={oy + 2} width="3" height="3" fill="currentColor" />
    </g>
  );
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} width={size} height={size} className={cn("text-stone-900", className)} shapeRendering="crispEdges" role="img" aria-label="Kode QR verifikasi">
      <rect x="-1" y="-1" width={n + 2} height={n + 2} fill="white" />
      {cells.map((on, i) => {
        const x = i % n;
        const y = Math.floor(i / n);
        return on && !inFinder(x, y) ? <rect key={i} x={x} y={y} width="1" height="1" fill="currentColor" /> : null;
      })}
      {finder(0, 0)}
      {finder(n - 7, 0)}
      {finder(0, n - 7)}
    </svg>
  );
}

/** Agency emblem: a stylised sunrise ("arunika") over an open book. */
export function Emblem({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} className={className} aria-hidden>
      <rect width="40" height="40" rx="11" fill="#115e59" />
      <circle cx="20" cy="21" r="7.5" fill="#fbbf24" />
      <g stroke="#fbbf24" strokeWidth="1.6" strokeLinecap="round">
        <path d="M20 8.5v3" />
        <path d="M10.8 12.3l2.1 2.1" />
        <path d="M29.2 12.3l-2.1 2.1" />
      </g>
      <path d="M7 24.5c4.5-1.6 9-1.4 13 1.2 4-2.6 8.5-2.8 13-1.2v7.6c-4.5-1.6-9-1.4-13 1.2-4-2.6-8.5-2.8-13-1.2z" fill="#115e59" stroke="#f6f5f1" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M20 25.7v7.6" stroke="#f6f5f1" strokeWidth="1.4" />
    </svg>
  );
}

export function Logo({ className, inverted, compact }: { className?: string; inverted?: boolean; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Emblem size={compact ? 32 : 38} />
      <span className="flex flex-col leading-none">
        <span className={cn("text-[15px] font-bold tracking-tight", inverted ? "text-white" : "text-stone-900")}>BPSDM Arunika</span>
        {!compact && <span className={cn("mt-1 text-[11px] font-medium", inverted ? "text-white/60" : "text-stone-500")}>Portal Instansi & E-Learning</span>}
      </span>
    </span>
  );
}
