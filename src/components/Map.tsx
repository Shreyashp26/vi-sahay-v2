"use client";
import dynamic from "next/dynamic";

/** Leaflet touches `window`, so it is loaded in the browser only. */
const Map = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => <div className="grid h-full min-h-48 place-items-center rounded-xl bg-slate-900 text-sm text-muted">Loading map…</div>,
});
export default Map;
