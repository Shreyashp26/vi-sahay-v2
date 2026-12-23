import { describe, expect, it } from "vitest";
import { buildFeed } from "@/lib/feed";
import { parseGdacs } from "@/lib/feed/gdacs";
import { parseUsgs } from "@/lib/feed/usgs";
import { CITIES, parseWeather, weatherAlerts, weatherLabel } from "@/lib/feed/weather";

const item = (o: { title: string; desc?: string; type: string; alert: string; lat: number; lng: number; current?: boolean }) => `
<item><title>${o.title}</title><description>${o.desc ?? ""}</description>
<link>http://www.gdacs.org/report.aspx?eventtype=${o.type}&amp;eventid=1</link><pubDate>Tue, 22 Dec 2026 08:20:34 GMT</pubDate>
<gdacs:iscurrent>${o.current ?? true}</gdacs:iscurrent><guid isPermaLink="false">${o.type}${o.title.length}</guid>
<geo:Point><geo:lat>${o.lat}</geo:lat><geo:long>${o.lng}</geo:long></geo:Point>
<gdacs:eventtype>${o.type}</gdacs:eventtype><gdacs:alertlevel>${o.alert}</gdacs:alertlevel></item>`;

const RSS = `<?xml version="1.0"?><rss><channel>${[
  item({ title: "Orange alert for tropical cyclone ARAN-26 &amp; more", desc: "Affects India &amp; Bangladesh", type: "TC", alert: "Orange", lat: 15, lng: 88 }),
  item({ title: "Green notification for tropical cyclone ZITA-26", type: "TC", alert: "Green", lat: -12.5, lng: -148.6 }),
  item({ title: "Green flood alert in India", type: "FL", alert: "Green", lat: 26, lng: 91, current: false }),
  item({ title: "Drought in India", type: "DR", alert: "Green", lat: 0, lng: 0 }),
].join("")}</channel></rss>`;

describe("GDACS parsing", () => {
  const got = parseGdacs(RSS);
  it("keeps current events in or near India and drops the rest", () => {
    expect(got.map((g) => g.kind)).toEqual(["cyclone", "drought"]);
  });
  it("decodes text, maps alert levels and upgrades links to https", () => {
    expect(got[0].title).toBe("Orange alert for tropical cyclone ARAN-26 & more");
    expect(got[0].level).toBe("warning");
    expect(got[0].url).toMatch(/^https:/);
    expect(got[0].lat).toBe(15);
  });
});

describe("USGS parsing", () => {
  const f = (mag: number | null, id = "a") => ({ id, properties: { mag, place: "10 km N of Somewhere, India", time: 1797898396262, url: "https://example.org" }, geometry: { coordinates: [77.1, 28.6, 10] as [number, number, number] } });
  it("drops places far from India that fall inside the search box", () => {
    const far = { ...f(5, "z"), properties: { ...f(5).properties, place: "178 km NE of Nagqu, China" } };
    expect(parseUsgs({ features: [far, f(5, "y")] }).map((x) => x.id)).toEqual(["usgs:y"]);
  });
  it("sets levels by magnitude and skips small or unknown ones", () => {
    const r = parseUsgs({ features: [f(6.1, "a"), f(4.6, "b"), f(3.2, "c"), f(2.9, "d"), f(null, "e")] });
    expect(r.map((x) => x.level)).toEqual(["warning", "watch", "info"]);
    expect(r[0].lat).toBe(28.6);
    expect(r[0].title).toContain("M6.1");
  });
});

const om = (rain: number[], gust = 20, tmax = 30) => ({
  current: { temperature_2m: 28.3, relative_humidity_2m: 80, wind_speed_10m: 12, weather_code: 61 },
  daily: { precipitation_sum: rain, wind_gusts_10m_max: [gust, 10, 10], temperature_2m_max: [tmax, 30, 30] },
});

describe("weather", () => {
  const cities = (n: number) => ({ w: Array.from({ length: n }, () => om([2, 0, 0])) });
  it("parses an array or a single object", () => {
    expect(parseWeather(cities(CITIES.length).w)).toHaveLength(CITIES.length);
    expect(parseWeather(om([1, 2, 3]))).toHaveLength(1);
    expect(parseWeather(om([1, 2, 3]))[0].rain_next_days_mm).toEqual([1, 2, 3]);
  });
  it("raises alerts using the IMD rain bands, plus wind and heat", () => {
    const w = parseWeather([om([70, 0, 0]), om([130, 0, 0]), om([5, 0, 0], 95, 46), om([5, 0, 0])]);
    const a = weatherAlerts(w);
    expect(a.find((x) => x.id === "wx:rain:Mumbai")).toMatchObject({ level: "watch" });
    expect(a.find((x) => x.id === "wx:rain:Delhi")).toMatchObject({ level: "warning" });
    expect(a.find((x) => x.id === "wx:wind:Kolkata")).toMatchObject({ level: "warning" });
    expect(a.find((x) => x.id === "wx:heat:Kolkata")).toMatchObject({ level: "warning" });
    expect(a.some((x) => x.id.endsWith("Chennai"))).toBe(false);
  });
  it("labels weather codes", () => {
    expect(weatherLabel(0)).toBe("Clear");
    expect(weatherLabel(95)).toBe("Thunderstorm");
    expect(weatherLabel(null)).toBe("No data");
  });
});

describe("buildFeed", () => {
  const ok = { gdacs: async () => parseGdacs(RSS), usgs: async () => [], weather: async () => parseWeather(om([130, 0, 0])) };
  it("combines sources and puts warnings first", async () => {
    const f = await buildFeed(ok);
    expect(f.sources.every((s) => s.ok)).toBe(true);
    expect(f.items[0].level).toBe("warning");
    expect(f.weather).toHaveLength(1);
  });
  it("keeps working when one source fails and says which", async () => {
    const f = await buildFeed({ ...ok, weather: async () => { throw new Error("Open-Meteo HTTP 429"); } });
    expect(f.items.length).toBeGreaterThan(0);
    expect(f.weather).toEqual([]);
    expect(f.sources.find((s) => s.name.includes("Open-Meteo"))).toMatchObject({ ok: false, error: "Open-Meteo HTTP 429" });
  });
});
