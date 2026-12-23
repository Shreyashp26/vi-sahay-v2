"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card, NeedChips, StatusSteps, TypeChip, UrgencyBadge } from "@/components/Bits";
import Chat from "@/components/Chat";
import Map from "@/components/Map";
import { useLive } from "@/components/useLive";
import { timeAgo, triageLabel, URGENCY } from "@/lib/format";
import type { HelpRequest, Status, Unit } from "@/lib/service";

const NEXT: Record<Status, Array<[Status, string]>> = {
  new: [["accepted", "Accept"]],
  accepted: [["en_route", "We are on the way"]],
  en_route: [["resolved", "Mark resolved"]],
  resolved: [],
};
const PIN_COLOR: Record<number, string> = { 1: "#94a3b8", 2: "#fbbf24", 3: "#fb923c", 4: "#ef4444" };

export default function Dashboard({ unit, username }: { unit: Unit; username: string }) {
  const [reqs, setReqs] = useState<HelpRequest[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [toast, setToast] = useState("");
  const [err, setErr] = useState("");
  const [showResolved, setShowResolved] = useState(false);
  const first = useRef(true);
  const router = useRouter();
  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/volunteer/login");
    router.refresh();
  }

  const load = useCallback(() => {
    fetch(`/api/units/${unit.id}/requests`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return;
        const { requests } = (await res.json()) as { requests: HelpRequest[] };
        setReqs(requests);
        if (first.current) {
          first.current = false;
          const open = requests.find((r) => r.status !== "resolved");
          if (open) setSel(open.id);
        }
      })
      .catch(() => {});
  }, [unit.id]);

  useEffect(load, [load]);
  useEffect(() => { const t = setInterval(load, 20000); return () => clearInterval(t); }, [load]);
  useLive(`unit=${unit.id}`, (e) => {
    setTick((t) => t + 1);
    load();
    if (e.type === "request.created") {
      const msg = `New ${URGENCY[e.urgency ?? 1]?.label.toLowerCase()} request: ${e.summary ?? ""}`;
      setToast(msg.slice(0, 160));
      document.title = "(!) New request · Vi-Sahay";
      setTimeout(() => setToast(""), 8000);
      if (typeof Notification !== "undefined" && Notification.permission === "granted") new Notification("Vi-Sahay: new help request", { body: msg.slice(0, 120) });
    }
  });

  const open = useMemo(() => reqs.filter((r) => r.status !== "resolved"), [reqs]);
  const shown = showResolved ? reqs : open;
  const current = reqs.find((r) => r.id === sel) ?? null;

  async function move(id: string, status: Status) {
    setErr("");
    const res = await fetch(`/api/requests/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status }) });
    if (!res.ok) setErr(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Could not update");
    load();
  }

  const pins = [
    { id: "unit", lat: unit.lat, lng: unit.lng, label: unit.name, color: "#2dd4bf", radius: 11 },
    ...open.map((r) => ({ id: r.id, lat: r.lat, lng: r.lng, label: `${URGENCY[r.urgency].label}: ${r.summary.slice(0, 60)}`, color: PIN_COLOR[r.urgency], radius: r.id === sel ? 13 : 8, onClick: () => setSel(r.id) })),
  ];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs text-muted">{unit.kind} unit · {unit.city} · {unit.volunteers} volunteers</p><h1 className="text-2xl font-bold">{unit.name}</h1></div>
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-full bg-teal/15 px-3 py-1 text-teal">● Live</span>
          <span className="text-muted">{username}</span>
          <button onClick={signOut} className="rounded-md bg-white/5 px-3 py-1 ring-1 ring-line hover:bg-white/10">Sign out</button>
          <button onClick={() => typeof Notification !== "undefined" && Notification.requestPermission()} className="rounded-md bg-white/5 px-3 py-1 ring-1 ring-line hover:bg-white/10">Enable browser alerts</button>
        </div>
      </div>
      {toast && <div role="status" className="mb-4 rounded-xl bg-flame/20 px-4 py-3 text-sm ring-1 ring-flame/50">🔔 {toast}</div>}
      {err && <div role="alert" className="mb-4 rounded-xl bg-red-500/15 px-4 py-2 text-sm text-red-200">{err}</div>}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <aside className="min-w-0 space-y-3">
          <div className="flex items-center justify-between text-sm"><span className="font-semibold">{open.length} open</span><label className="flex items-center gap-2 text-xs text-muted"><input suppressHydrationWarning type="checkbox" checked={showResolved} onChange={(e) => setShowResolved(e.target.checked)} /> show resolved</label></div>
          {shown.length === 0 && <Card><p className="text-sm text-muted">No requests yet. Open <a className="text-teal underline" href="/help" target="_blank">the citizen form</a> in another tab and send one near {unit.city}.</p></Card>}
          <ul className="space-y-2">
            {shown.map((r) => (
              <li key={r.id}>
                <button onClick={() => setSel(r.id)} className={`w-full rounded-xl border p-3 text-left transition ${r.id === sel ? "border-teal bg-teal/10" : "border-line bg-panel/80 hover:border-slate-500"} ${r.status === "resolved" ? "opacity-60" : ""}`}>
                  <div className="flex items-center justify-between gap-2"><UrgencyBadge level={r.urgency} /><span className="text-xs text-muted">{timeAgo(r.created_at)}</span></div>
                  <p className="mt-2 line-clamp-2 text-sm">{r.message}</p>
                  <p className="mt-1 text-xs text-muted">{r.name} · {r.distance_km} km · {r.status.replace("_", " ")}</p>
                  {(r.similar_ids?.length ?? 0) > 0 && <p className="mt-1 text-xs font-medium text-amber-300">⚠ {r.similar_ids!.length} similar report{r.similar_ids!.length > 1 ? "s" : ""} nearby</p>}
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <div className="min-w-0 space-y-5">
          <Card className="overflow-hidden !p-0"><Map height={300} pins={pins} /></Card>
          {current ? (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <Card className="space-y-3">
                <StatusSteps status={current.status} />
                <div className="flex flex-wrap items-center gap-2"><UrgencyBadge level={current.urgency} /><TypeChip type={current.disaster_type} />{current.people_affected && <span className="rounded-md bg-white/5 px-2 py-0.5 text-xs ring-1 ring-line">{current.people_affected} people</span>}<NeedChips needs={current.needs} /></div>
                <blockquote className="rounded-lg bg-ink/60 p-3 text-sm ring-1 ring-line">{current.message}</blockquote>
                <p className="text-xs text-muted">AI summary ({triageLabel(current.triage_source)}): {current.summary}</p>
                <p className="text-sm"><b>{current.name}</b>{current.phone && <> · <a className="text-teal underline" href={`tel:${current.phone}`}>{current.phone}</a></>} · {current.distance_km} km from your unit · language: {current.language}</p>
                {(current.similar_ids?.length ?? 0) > 0 && (
                  <p className="rounded-lg bg-amber-500/15 px-3 py-2 text-xs text-amber-100 ring-1 ring-amber-400/40">
                    {current.similar_ids!.length} other open report{current.similar_ids!.length > 1 ? "s" : ""} of the same type within 1 km in the last 6 hours. It may be the same incident:{" "}
                    {current.similar_ids!.map((id, i) => <button key={id} onClick={() => setSel(id)} className="mr-2 underline">#{i + 1}</button>)}
                  </p>
                )}
                <p className="text-xs text-muted">Triage can be wrong. Use your judgement and always read the original message.</p>
                <div className="flex flex-wrap gap-2">
                  {NEXT[current.status].map(([s, label]) => <button key={s} onClick={() => move(current.id, s)} className="rounded-lg bg-flame px-4 py-2 text-sm font-semibold text-white hover:brightness-110">{label}</button>)}
                  {current.status === "new" && <button onClick={() => move(current.id, "resolved")} className="rounded-lg bg-white/5 px-4 py-2 text-sm ring-1 ring-line hover:bg-white/10">Close without action</button>}
                </div>
              </Card>
              <div className="min-h-80"><Chat key={current.id} requestId={current.id} me="volunteer" refreshKey={tick} /></div>
            </div>
          ) : (
            <Card><p className="text-sm text-muted">Select a request to see details and chat.</p></Card>
          )}
        </div>
      </div>
    </div>
  );
}
