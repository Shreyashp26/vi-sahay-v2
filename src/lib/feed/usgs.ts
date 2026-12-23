import { type FeedItem, type FeedLevel, INDIA_BOX, UA } from "./types";

type Feature = { id: string; properties: { mag: number | null; place: string | null; time: number; url: string }; geometry: { coordinates: [number, number, number] } };

/** USGS names the nearest place. Keep India and its close neighbours, drop far-away places that fall inside the search box. */
const NEAR_INDIA = /\b(India|Andaman|Nicobar|Bay of Bengal|Arabian Sea|Laccadive|Lakshadweep|Nepal|Bhutan|Bangladesh|Sri Lanka|Maldives|Kashmir)\b/i;

export function parseUsgs(json: { features?: Feature[] }): FeedItem[] {
  return (json.features ?? [])
    .filter((f) => typeof f.properties.mag === "number" && f.properties.mag >= 3 && NEAR_INDIA.test(f.properties.place ?? ""))
    .map((f) => {
      const mag = f.properties.mag as number;
      const [lng, lat, depth] = f.geometry.coordinates;
      const level: FeedLevel = mag >= 5.5 ? "warning" : mag >= 4.5 ? "watch" : "info";
      return {
        id: `usgs:${f.id}`,
        source: "usgs" as const,
        kind: "earthquake" as const,
        level,
        title: `M${mag.toFixed(1)} earthquake, ${f.properties.place ?? "unknown place"}`,
        detail: `Depth about ${Math.round(depth)} km. Magnitudes can be revised in the first hours.`,
        time: new Date(f.properties.time).toISOString(),
        url: f.properties.url,
        lat,
        lng,
      };
    });
}

/** Earthquakes of magnitude 3 or more in the last 7 days inside the India box. */
export async function fetchUsgs(fetchImpl: typeof fetch = fetch, now = Date.now()): Promise<FeedItem[]> {
  const start = new Date(now - 7 * 86_400_000).toISOString().slice(0, 10);
  const q = new URLSearchParams({
    format: "geojson", orderby: "time", limit: "60", minmagnitude: "3", starttime: start,
    minlatitude: String(INDIA_BOX.minLat), maxlatitude: String(INDIA_BOX.maxLat), minlongitude: String(INDIA_BOX.minLng), maxlongitude: String(INDIA_BOX.maxLng),
  });
  const res = await fetchImpl(`https://earthquake.usgs.gov/fdsnws/event/1/query?${q}`, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`USGS HTTP ${res.status}`);
  return parseUsgs((await res.json()) as { features?: Feature[] });
}
