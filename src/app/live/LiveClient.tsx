"use client";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/Bits";
import Map from "@/components/Map";
import type { Feed, FeedItem } from "@/lib/feed";
import { timeAgo } from "@/lib/format";
import { weatherLabel } from "@/lib/feed/weather";

const LEVEL = {
  warning: { label: "Warning", cls: "bg-red-500/25 text-red-200 ring-red-400/60", pin: "#ef4444" },
  watch: { label: "Watch", cls: "bg-amber-500/20 text-amber-200 ring-amber-400/40", pin: "#fbbf24" },
  info: { label: "Info", cls: "bg-slate-600/40 text-slate-200 ring-slate-500/50", pin: "#94a3b8" },
} as const;
const ICON: Record<FeedItem["kind"], string> = { cyclone: "🌀", earthquake: "📳", flood: "🌊", fire: "🔥", drought: "🏜️", rain: "🌧️", wind: "💨", heat: "🌡️", other: "⚠️" };

export default function LiveClient() {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState<"all" | "warning" | "earthquake" | "weather">("all");

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/feed", { cache: "no-store" })
        .then((r) => r.json())
        .then((d: Feed) => { if (alive) { setFeed(d); setErr(""); } })
        .catch(() => alive && setErr("Could not load the live feed. Showing the last data if any."));
    load();
    const t = setInterval(load, 5 * 60_000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  const items = useMemo(() => {
    const all = feed?.items ?? [];
    return all.filter((i) => filter === "all" || (filter === "warning" && i.level === "warning") || (filter === "earthquake" && i.kind === "earthquake") || (filter === "weather" && i.source === "weather"));
  }, [feed, filter]);

  if (!feed) return <p className="mt-6 text-muted" role="status">{err || "Loading live data…"}</p>;
  const failed = feed.sources.filter((s) => !s.ok);
  const pins = items.filter((i) => i.lat !== undefined && i.lng !== undefined).slice(0, 80).map((i) => ({ id: i.id, lat: i.lat!, lng: i.lng!, label: i.title, color: LEVEL[i.level].pin, radius: i.level === "warning" ? 11 : 8 }));

  return (
    <div className="mt-6 space-y-8">
      {failed.length > 0 && (
        <p role="status" className="rounded-lg bg-amber-500/15 px-3 py-2 text-sm text-amber-100 ring-1 ring-amber-400/40">
          Some sources are unavailable right now: {failed.map((f) => f.name).join(", ")}. The rest is shown. {err}
        </p>
      )}

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">Alerts and events</h2>
          <div className="flex gap-1 text-xs" role="group" aria-label="Filter">
            {([["all", "All"], ["warning", "Warnings"], ["earthquake", "Earthquakes"], ["weather", "Weather"]] as const).map(([v, l]) => (
              <button key={v} onClick={() => setFilter(v)} aria-pressed={filter === v} className={`rounded-full px-3 py-1 ring-1 ring-line ${filter === v ? "bg-teal font-semibold text-ink" : "bg-white/5 hover:bg-white/10"}`}>{l}</button>
            ))}
          </div>
        </div>
        <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
          <ul className="max-h-[32rem] space-y-2 overflow-y-auto pr-1">
            {items.length === 0 && <li><Card><p className="text-sm text-muted">Nothing to report for this filter. That is good news.</p></Card></li>}
            {items.map((i) => (
              <li key={i.id}>
                <Card className="!p-4">
                  <div className="flex items-start gap-3">
                    <span aria-hidden className="text-2xl">{ICON[i.kind]}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${LEVEL[i.level].cls}`}>{LEVEL[i.level].label}</span>
                        <span className="text-xs text-muted">{timeAgo(i.time)} · {i.source === "gdacs" ? "GDACS" : i.source === "usgs" ? "USGS" : "forecast"}</span>
                      </div>
                      <p className="mt-1 font-medium">{i.title}</p>
                      <p className="mt-0.5 text-sm text-slate-300">{i.detail}</p>
                      {i.url && <a className="mt-1 inline-block text-xs text-teal underline" href={i.url} target="_blank" rel="noreferrer">Source</a>}
                    </div>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
          <Card className="self-start overflow-hidden !p-0"><Map height={420} pins={pins} /></Card>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Weather in major cities</h2>
        {feed.weather.length === 0 ? <p className="text-sm text-muted">Weather data is not available right now.</p> : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {feed.weather.map((w) => (
              <Card key={w.city} className="!p-4">
                <p className="text-sm font-semibold">{w.city}</p>
                <p className="mt-1 text-3xl font-bold">{w.temp_c !== null ? `${Math.round(w.temp_c)}°` : "–"}</p>
                <p className="text-xs text-muted">{weatherLabel(w.code)}</p>
                <dl className="mt-2 grid grid-cols-2 gap-x-2 text-xs text-slate-300">
                  <dt className="text-muted">Wind</dt><dd>{w.wind_kmh !== null ? `${Math.round(w.wind_kmh)} km/h` : "–"}</dd>
                  <dt className="text-muted">Humidity</dt><dd>{w.humidity !== null ? `${Math.round(w.humidity)}%` : "–"}</dd>
                  <dt className="text-muted">Rain today</dt><dd>{w.rain_today_mm !== null ? `${w.rain_today_mm.toFixed(0)} mm` : "–"}</dd>
                </dl>
              </Card>
            ))}
          </div>
        )}
      </section>

      <p className="text-xs text-muted">
        Updated {timeAgo(feed.generated_at)}. Sources: weather by <a className="underline" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a> (CC BY 4.0), earthquakes from USGS, disaster alerts from GDACS (UN/EU). Earthquakes cover India and nearby areas, so some are in neighbouring countries.
      </p>
    </div>
  );
}
