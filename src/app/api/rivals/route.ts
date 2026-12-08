import { NextResponse } from "next/server";
import { RIVALS_FALLBACK, type RivalsStats } from "@/lib/rivals";

// Live Marvel Rivals stats from Discord's application-identities endpoint.
// The token is a personal Discord user token — it MUST stay server-side. Put it
// in .env.local (and in the Vercel project env) as DISCORD_USER_TOKEN (never
// commit it). Without a token, or on any failure, we serve the static fallback
// so the card always renders.
const DISCORD_USER_ID = "340111153210327040";
const ENDPOINT = `https://discord.com/api/v9/users/${DISCORD_USER_ID}/application-identities?with_profiles=true`;

// Run per request instead of prerendering at build time. With a route-level
// `revalidate`, whatever the build produced — including the fallback when the
// token is missing or Discord rejects the call — was cached and served for up
// to an hour. Caching is now decided per response below.
export const dynamic = "force-dynamic";

/** Live data: shared CDN cache for an hour, then served stale while refreshing. */
const CACHE_LIVE = "public, s-maxage=3600, stale-while-revalidate=86400";
/** Fallback: never cache, so the next request retries Discord. */
const CACHE_FALLBACK = "no-store";

function fallback(reason: string) {
  // `x-rivals-source` says why the card is empty, visible in the Network tab.
  // It never contains the token or the upstream response body.
  return NextResponse.json(RIVALS_FALLBACK, {
    headers: { "cache-control": CACHE_FALLBACK, "x-rivals-source": `fallback:${reason}` },
  });
}

export async function GET() {
  const token = process.env.DISCORD_USER_TOKEN;
  if (!token) return fallback("no-token");

  try {
    const res = await fetch(ENDPOINT, {
      headers: { authorization: token, accept: "*/*" },
      cache: "no-store", // the CDN caches successful responses; never persist failures
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return fallback(`discord-${res.status}`);

    const json = await res.json();
    const profile = json?.identities?.[0]?.profile;
    const p = profile?.data?.primary;
    if (!p) return fallback("no-profile");

    const stats: RivalsStats = {
      username: profile.username ?? RIVALS_FALLBACK.username,
      season: p.season,
      rank_name: p.rank_name,
      highest_rank: p.highest_rank,
      featured_played_character: p.featured_played_character,
      playtime_hours: p.playtime_hours,
      total_wins: p.total_wins,
      total_games: p.total_games,
      total_kills: p.total_kills,
      total_assists: p.total_assists,
      total_deaths: p.total_deaths,
    };
    return NextResponse.json(stats, {
      headers: { "cache-control": CACHE_LIVE, "x-rivals-source": "live" },
    });
  } catch (err) {
    const timedOut = err instanceof Error && err.name === "TimeoutError";
    return fallback(timedOut ? "timeout" : "error");
  }
}
