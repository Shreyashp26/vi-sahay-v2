"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Feed } from "@/lib/feed";
import { timeAgo } from "@/lib/format";

/** Small "what is happening" teaser for the home page. Renders nothing until data arrives. */
export default function LiveStrip() {
  const [feed, setFeed] = useState<Feed | null>(null);
  useEffect(() => {
    fetch("/api/feed").then((r) => r.json()).then(setFeed).catch(() => {});
  }, []);
  if (!feed) return null;
  const top = feed.items.slice(0, 3);
  return (
    <section className="mt-10 rounded-2xl border border-line bg-panel/80 p-5" aria-label="Live conditions">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">Happening now in India</h2>
        <Link href="/live" className="text-sm text-teal underline">See everything</Link>
      </div>
      {top.length === 0 ? (
        <p className="text-sm text-muted">No active alerts from our sources right now.</p>
      ) : (
        <ul className="space-y-2 text-sm">
          {top.map((i) => (
            <li key={i.id} className="flex items-start gap-2">
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${i.level === "warning" ? "bg-red-400" : i.level === "watch" ? "bg-amber-300" : "bg-slate-400"}`} aria-hidden />
              <span>{i.title} <span className="text-xs text-muted">· {timeAgo(i.time)}</span></span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
