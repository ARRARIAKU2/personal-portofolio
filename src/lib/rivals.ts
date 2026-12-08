// Marvel Rivals stats — types, rank-icon mapping, formatters, and static fallback.
// The fallback mirrors the Discord application-identities payload so the card
// renders without a live token (it is the last live snapshot). See
// src/app/api/rivals/route.ts for the live fetch.

export interface RivalsStats {
  username: string;
  season: string;
  rank_name: string;
  highest_rank: string;
  featured_played_character: string;
  playtime_hours: number;
  total_wins: number;
  total_games: number;
  total_kills: number;
  total_assists: number;
  total_deaths: number;
}

// rank_name -> DanIcon number (rivalsmeta.com CDN).
const RANK_DAN: Record<string, string> = {
  Bronze: "01",
  Silver: "02",
  Gold: "03",
  Platinum: "04",
  Diamond: "05",
  GrandMaster: "06",
  Celestial: "07",
  Eternity: "08",
};

/** Rank badge image URL for a given rank_name (falls back to Bronze). */
export function rankIcon(rankName: string): string {
  // GrandMaster ships as a local asset; the rest come from the rivalsmeta CDN.
  if (rankName === "GrandMaster") return "/img_rank_dan_06.png";
  const dan = RANK_DAN[rankName] ?? "01";
  return `https://rivalsmeta.com/_ipx/q_70&s_150x150/images/DanIcon/img_rank_dan_${dan}.png`;
}

/** Compact count: <10K keeps one decimal (2.9K), >=10K rounds (40K). */
export function compact(n: number): string {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: Math.abs(n) >= 10_000 ? 0 : 1,
  }).format(n);
}

/** 467.7 -> "467h 42m". */
export function playtime(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${h}h ${m}m`;
}

// Last live snapshot (Discord response of 8 Dec 2026). Shown whenever the live
// fetch is unavailable — e.g. an expired DISCORD_USER_TOKEN — so the card keeps
// real numbers instead of dashes. Refresh it when you renew the token.
export const RIVALS_FALLBACK: RivalsStats = {
  username: "ARRARIAKU2",
  season: "Season 11.0",
  rank_name: "Platinum",
  highest_rank: "GrandMaster",
  featured_played_character: "Luna Snow",
  playtime_hours: 488.16,
  total_wins: 1614,
  total_games: 3072,
  total_kills: 42431,
  total_assists: 33697,
  total_deaths: 19843,
};
