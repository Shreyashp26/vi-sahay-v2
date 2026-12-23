import { type CityWeather, type FeedItem, UA } from "./types";

/** Cities the weather panel covers (the demo units' cities plus the big metros). */
export const CITIES: Array<{ city: string; lat: number; lng: number }> = [
  { city: "Mumbai", lat: 19.076, lng: 72.8777 },
  { city: "Delhi", lat: 28.6139, lng: 77.209 },
  { city: "Kolkata", lat: 22.5726, lng: 88.3639 },
  { city: "Chennai", lat: 13.0827, lng: 80.2707 },
  { city: "Bengaluru", lat: 12.9716, lng: 77.5946 },
  { city: "Hyderabad", lat: 17.385, lng: 78.4867 },
  { city: "Pune", lat: 18.5204, lng: 73.8567 },
  { city: "Guwahati", lat: 26.1445, lng: 91.7362 },
  { city: "Kolhapur", lat: 16.705, lng: 74.2433 },
  { city: "Nashik", lat: 19.9975, lng: 73.7898 },
];

type Om = {
  current?: { temperature_2m?: number; relative_humidity_2m?: number; wind_speed_10m?: number; weather_code?: number };
  daily?: { precipitation_sum?: Array<number | null>; wind_gusts_10m_max?: Array<number | null>; temperature_2m_max?: Array<number | null> };
};

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

export function parseWeather(json: Om | Om[]): CityWeather[] {
  const arr = Array.isArray(json) ? json : [json];
  return arr.map((o, i) => {
    const rain = (o.daily?.precipitation_sum ?? []).map((x) => num(x) ?? 0);
    const gust = (o.daily?.wind_gusts_10m_max ?? []).map((x) => num(x) ?? 0);
    const tmax = (o.daily?.temperature_2m_max ?? []).map((x) => num(x) ?? -99);
    return {
      ...CITIES[i],
      temp_c: num(o.current?.temperature_2m),
      humidity: num(o.current?.relative_humidity_2m),
      wind_kmh: num(o.current?.wind_speed_10m),
      rain_today_mm: rain.length ? rain[0] : null,
      rain_next_days_mm: rain.slice(0, 3),
      gust_max_kmh: gust.length ? Math.max(...gust.slice(0, 3)) : null,
      temp_max_c: tmax.length ? Math.max(...tmax.slice(0, 3)) : null,
      code: num(o.current?.weather_code),
    };
  });
}

/**
 * Turns forecasts into alerts. Rain bands follow the IMD 24-hour categories
 * (heavy from 64.5 mm, very heavy from 115.6 mm, extremely heavy from 204.5 mm).
 * These are MODEL forecasts for a point, not official IMD warnings.
 */
export function weatherAlerts(w: CityWeather[], now = new Date()): FeedItem[] {
  const out: FeedItem[] = [];
  for (const c of w) {
    const heaviest = Math.max(0, ...c.rain_next_days_mm);
    if (heaviest >= 64.5) {
      const band = heaviest >= 204.5 ? "extremely heavy" : heaviest >= 115.6 ? "very heavy" : "heavy";
      out.push({ id: `wx:rain:${c.city}`, source: "weather", kind: "rain", level: heaviest >= 115.6 ? "warning" : "watch", title: `${c.city}: ${band} rain forecast`, detail: `Up to ${Math.round(heaviest)} mm in one day in the next 3 days (forecast model). Low-lying areas may flood. Check IMD for the official warning.`, time: now.toISOString(), lat: c.lat, lng: c.lng, url: "https://mausam.imd.gov.in/" });
    }
    if ((c.gust_max_kmh ?? 0) >= 60) {
      out.push({ id: `wx:wind:${c.city}`, source: "weather", kind: "wind", level: (c.gust_max_kmh ?? 0) >= 90 ? "warning" : "watch", title: `${c.city}: strong wind gusts`, detail: `Gusts up to ${Math.round(c.gust_max_kmh ?? 0)} km/h forecast in the next 3 days.`, time: now.toISOString(), lat: c.lat, lng: c.lng });
    }
    if ((c.temp_max_c ?? 0) >= 42) {
      out.push({ id: `wx:heat:${c.city}`, source: "weather", kind: "heat", level: (c.temp_max_c ?? 0) >= 45 ? "warning" : "watch", title: `${c.city}: very hot weather`, detail: `Up to ${Math.round(c.temp_max_c ?? 0)} °C forecast. Drink water, avoid midday sun.`, time: now.toISOString(), lat: c.lat, lng: c.lng });
    }
  }
  return out;
}

export async function fetchWeather(fetchImpl: typeof fetch = fetch): Promise<CityWeather[]> {
  const q = new URLSearchParams({
    latitude: CITIES.map((c) => c.lat).join(","),
    longitude: CITIES.map((c) => c.lng).join(","),
    current: "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code",
    daily: "precipitation_sum,wind_gusts_10m_max,temperature_2m_max",
    timezone: "Asia/Kolkata",
    forecast_days: "3",
  });
  const res = await fetchImpl(`https://api.open-meteo.com/v1/forecast?${q}`, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
  const json = (await res.json()) as Om | Om[] | { error?: boolean; reason?: string };
  if (!Array.isArray(json) && (json as { error?: boolean }).error) throw new Error((json as { reason?: string }).reason ?? "Open-Meteo error");
  return parseWeather(json as Om | Om[]);
}

/** WMO weather code to a short label. */
export function weatherLabel(code: number | null): string {
  if (code === null) return "No data";
  if (code === 0) return "Clear";
  if (code <= 3) return "Partly cloudy";
  if (code <= 48) return "Fog or haze";
  if (code <= 57) return "Drizzle";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Rain showers";
  if (code <= 86) return "Snow showers";
  if (code <= 99) return "Thunderstorm";
  return "Unknown";
}
