export type FeedLevel = "info" | "watch" | "warning";

export type FeedItem = {
  id: string;
  source: "gdacs" | "usgs" | "weather";
  kind: "cyclone" | "earthquake" | "flood" | "fire" | "drought" | "rain" | "wind" | "heat" | "other";
  level: FeedLevel;
  title: string;
  detail: string;
  time: string; // ISO
  url?: string;
  lat?: number;
  lng?: number;
};

export type CityWeather = {
  city: string;
  lat: number;
  lng: number;
  temp_c: number | null;
  humidity: number | null;
  wind_kmh: number | null;
  rain_today_mm: number | null;
  rain_next_days_mm: number[];
  gust_max_kmh: number | null;
  temp_max_c: number | null;
  code: number | null;
};

export type SourceStatus = { name: string; ok: boolean; error?: string };

export type Feed = {
  generated_at: string;
  items: FeedItem[];
  weather: CityWeather[];
  sources: SourceStatus[];
};

/** Rough box around India and the seas next to it, so Bay of Bengal and Arabian Sea cyclones are included. */
export const INDIA_BOX = { minLat: 5, maxLat: 38, minLng: 66, maxLng: 100 };

export const inIndiaBox = (lat: number, lng: number) =>
  lat >= INDIA_BOX.minLat && lat <= INDIA_BOX.maxLat && lng >= INDIA_BOX.minLng && lng <= INDIA_BOX.maxLng;

export const UA = "Vi-Sahay-demo (open source disaster-help demo)";
