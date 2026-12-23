import { fetchGdacs } from "./gdacs";
import { fetchUsgs } from "./usgs";
import { fetchWeather, weatherAlerts } from "./weather";
import type { CityWeather, Feed, FeedItem, SourceStatus } from "./types";

export type { Feed, FeedItem, CityWeather } from "./types";

const TTL_MS = 10 * 60_000;
const LEVEL_RANK = { warning: 0, watch: 1, info: 2 } as const;

type Cache = { at: number; feed: Feed };
const g = globalThis as unknown as { __visahayFeed?: Cache; __visahayFeedPending?: Promise<Feed> };

export type Fetchers = { gdacs: () => Promise<FeedItem[]>; usgs: () => Promise<FeedItem[]>; weather: () => Promise<CityWeather[]> };
const live: Fetchers = { gdacs: () => fetchGdacs(), usgs: () => fetchUsgs(), weather: () => fetchWeather() };

/** Builds the feed. Each source can fail alone: the others still show, and the failure is reported. */
export async function buildFeed(f: Fetchers = live, now = new Date()): Promise<Feed> {
  const sources: SourceStatus[] = [];
  const run = async <T>(name: string, fn: () => Promise<T>, empty: T): Promise<T> => {
    try {
      const r = await fn();
      sources.push({ name, ok: true });
      return r;
    } catch (e) {
      sources.push({ name, ok: false, error: e instanceof Error ? e.message : "failed" });
      return empty;
    }
  };
  const [gd, us, wx] = await Promise.all([run("GDACS disaster alerts", f.gdacs, [] as FeedItem[]), run("USGS earthquakes", f.usgs, [] as FeedItem[]), run("Open-Meteo weather", f.weather, [] as CityWeather[])]);
  const items = [...gd, ...us, ...weatherAlerts(wx, now)].sort((a, b) => LEVEL_RANK[a.level] - LEVEL_RANK[b.level] || b.time.localeCompare(a.time));
  return { generated_at: now.toISOString(), items, weather: wx, sources };
}

/**
 * Cached for 10 minutes so the free services are not hammered. If a refresh fails completely,
 * the last good feed is served and the failures are still listed in `sources`.
 */
export async function getFeed(f: Fetchers = live): Promise<Feed> {
  const c = g.__visahayFeed;
  if (c && Date.now() - c.at < TTL_MS) return c.feed;
  g.__visahayFeedPending ??= buildFeed(f)
    .then((feed) => {
      const allFailed = feed.sources.every((s) => !s.ok);
      if (allFailed && c) return { ...c.feed, sources: feed.sources };
      g.__visahayFeed = { at: Date.now(), feed };
      return feed;
    })
    .finally(() => { g.__visahayFeedPending = undefined; });
  return g.__visahayFeedPending;
}
