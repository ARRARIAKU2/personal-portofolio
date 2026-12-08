// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "../route";
import { RIVALS_FALLBACK } from "@/lib/rivals";

const PRIMARY = {
  season: "Season 9.5",
  rank_name: "Diamond",
  highest_rank: "GrandMaster",
  featured_played_character: "Luna Snow",
  playtime_hours: 468.79,
  total_wins: 1539,
  total_games: 2940,
  total_kills: 40344,
  total_assists: 31414,
  total_deaths: 19158,
};

describe("GET /api/rivals", () => {
  const original = process.env.DISCORD_USER_TOKEN;

  beforeEach(() => {
    process.env.DISCORD_USER_TOKEN = "test-token";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    process.env.DISCORD_USER_TOKEN = original;
  });

  it("serves live stats with a shared CDN cache", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ identities: [{ profile: { username: "alana", data: { primary: PRIMARY } } }] })));
    const res = await GET();
    expect(res.headers.get("x-rivals-source")).toBe("live");
    expect(res.headers.get("cache-control")).toContain("s-maxage=3600");
    expect(await res.json()).toMatchObject({ username: "alana", rank_name: "Diamond", total_games: 2940 });
  });

  it("never caches the fallback when Discord rejects the token", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("unauthorized", { status: 401 })));
    const res = await GET();
    expect(res.headers.get("x-rivals-source")).toBe("fallback:discord-401");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual(RIVALS_FALLBACK);
  });

  it("reports a missing token without calling Discord", async () => {
    delete process.env.DISCORD_USER_TOKEN;
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const res = await GET();
    expect(res.headers.get("x-rivals-source")).toBe("fallback:no-token");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("falls back on network errors", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("boom"); }));
    const res = await GET();
    expect(res.headers.get("x-rivals-source")).toBe("fallback:error");
    expect(res.headers.get("cache-control")).toBe("no-store");
  });
});
