"use client";
import { useEffect, useRef } from "react";

export type LiveEvent = { type: string; unitId: string; requestId: string; urgency?: number; status?: string; summary?: string; sender?: string };

/** Subscribes to the server's event stream; the browser reconnects by itself if it drops. */
export function useLive(query: string | null, onEvent: (e: LiveEvent) => void) {
  const cb = useRef(onEvent);
  useEffect(() => { cb.current = onEvent; });
  useEffect(() => {
    if (!query) return;
    const es = new EventSource(`/api/events?${query}`);
    es.onmessage = (m) => {
      try { cb.current(JSON.parse(m.data) as LiveEvent); } catch {}
    };
    return () => es.close();
  }, [query]);
}
