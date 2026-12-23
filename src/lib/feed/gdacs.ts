import { type FeedItem, type FeedLevel, inIndiaBox, UA } from "./types";

const KIND: Record<string, FeedItem["kind"]> = { TC: "cyclone", EQ: "earthquake", FL: "flood", WF: "fire", DR: "drought" };

const decode = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

function tag(block: string, name: string): string | null {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1].trim()) : null;
}

/** Parses the GDACS RSS feed and keeps events that touch India or the seas around it. */
export function parseGdacs(xml: string): FeedItem[] {
  const out: FeedItem[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const b = m[1];
    const title = tag(b, "title");
    const desc = tag(b, "description") ?? "";
    const type = tag(b, "gdacs:eventtype") ?? "";
    const alert = (tag(b, "gdacs:alertlevel") ?? "Green").toLowerCase();
    const current = tag(b, "gdacs:iscurrent");
    const lat = Number(tag(b, "geo:lat"));
    const lng = Number(tag(b, "geo:long"));
    if (!title || current === "false") continue;
    const hasPoint = Number.isFinite(lat) && Number.isFinite(lng) && tag(b, "geo:lat") !== null;
    const mentionsIndia = /\bIndia\b/.test(title) || /\bIndia\b/.test(desc);
    if (!mentionsIndia && !(hasPoint && inIndiaBox(lat, lng))) continue;
    const level: FeedLevel = alert === "red" || alert === "orange" ? "warning" : "watch";
    const date = new Date(tag(b, "pubDate") ?? Date.now());
    out.push({
      id: `gdacs:${tag(b, "guid") ?? title}`,
      source: "gdacs",
      kind: KIND[type] ?? "other",
      level,
      title,
      detail: desc.slice(0, 280),
      time: Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString(),
      url: (tag(b, "link") ?? "").replace(/^http:/, "https:") || undefined,
      lat: hasPoint ? lat : undefined,
      lng: hasPoint ? lng : undefined,
    });
  }
  return out;
}

export async function fetchGdacs(fetchImpl: typeof fetch = fetch): Promise<FeedItem[]> {
  const res = await fetchImpl("https://www.gdacs.org/xml/rss.xml", { headers: { "user-agent": UA }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`GDACS HTTP ${res.status}`);
  return parseGdacs(await res.text());
}
