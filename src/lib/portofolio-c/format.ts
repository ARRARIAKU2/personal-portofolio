// Formatting helpers. Times are stored in UTC and always displayed in WIB.
const TZ = "Asia/Jakarta";

export function fmtDate(iso?: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("id-ID", { timeZone: TZ, ...opts }).format(new Date(iso));
}

export function fmtShortDate(iso?: string): string {
  return fmtDate(iso, { day: "numeric", month: "short", year: "numeric" });
}

export function fmtTime(iso?: string): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("id-ID", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso)).replace(".", ":");
}

export function fmtDateTime(iso?: string): string {
  if (!iso) return "—";
  return `${fmtDate(iso, { day: "numeric", month: "short", year: "numeric" })}, ${fmtTime(iso)} WIB`;
}

export function fmtDay(iso?: string): string {
  return fmtDate(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

/** YYYY-MM-DD for the WIB calendar day of a timestamp. */
export function wibDayKey(ts: number | string | Date): string {
  const d = new Date(ts);
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  return parts; // en-CA yields YYYY-MM-DD
}

export function wibYear(ts: number | string | Date = Date.now()): number {
  return Number(wibDayKey(ts).slice(0, 4));
}

export function relativeTime(iso?: string, now = Date.now()): string {
  if (!iso) return "—";
  const diff = Date.parse(iso) - now;
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat("id-ID", { numeric: "auto" });
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["day", 86_400_000],
    ["hour", 3_600_000],
    ["minute", 60_000],
  ];
  for (const [unit, ms] of units) {
    if (abs >= ms || unit === "minute") return rtf.format(Math.round(diff / ms), unit);
  }
  return "baru saja";
}

export function countdown(targetIso: string, now = Date.now()): string {
  const ms = Math.max(0, Date.parse(targetIso) - now);
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  if (d > 0) return `${d} hari ${h} jam`;
  if (h > 0) return `${h} jam ${m} menit`;
  return `${m} menit`;
}

export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(h ? 2 : 1, "0");
  return h ? `${h}:${mm}:${String(sec).padStart(2, "0")}` : `${mm}:${String(sec).padStart(2, "0")}`;
}

export function fmtNumber(n: number): string {
  return new Intl.NumberFormat("id-ID").format(n);
}

export function fmtPercent(n: number, digits = 0): string {
  return `${n.toLocaleString("id-ID", { maximumFractionDigits: digits })}%`;
}

export function fmtScore(n?: number): string {
  if (n == null) return "—";
  return n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}
