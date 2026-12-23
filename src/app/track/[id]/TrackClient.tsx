"use client";
import { useCallback, useEffect, useState } from "react";
import { Card, NeedChips, StatusSteps, TypeChip, UrgencyBadge } from "@/components/Bits";
import Chat from "@/components/Chat";
import Assistant from "@/components/Assistant";
import Map from "@/components/Map";
import { useLive } from "@/components/useLive";
import type { HelpRequest, Unit } from "@/lib/service";

export default function TrackClient({ id }: { id: string }) {
  const [req, setReq] = useState<HelpRequest | null>(null);
  const [unit, setUnit] = useState<Unit | null>(null);
  const [missing, setMissing] = useState(false);
  const [tick, setTick] = useState(0);

  const load = useCallback(() => {
    fetch(`/api/requests/${id}`, { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 404) return setMissing(true);
        if (!res.ok) return;
        setReq(((await res.json()) as { request: HelpRequest }).request);
      })
      .catch(() => {});
  }, [id]);

  useEffect(load, [load]);
  useEffect(() => {
    if (!req) return;
    fetch(`/api/units`).then((r) => r.json()).then((d: { units: Unit[] }) => setUnit(d.units.find((u) => u.id === req.unit_id) ?? null)).catch(() => {});
  }, [req?.unit_id]); // eslint-disable-line react-hooks/exhaustive-deps
  useLive(`request=${id}`, (e) => { setTick((t) => t + 1); if (e.type === "request.updated") load(); });

  if (missing) return <Card><h1 className="text-xl font-bold">Request not found</h1><p className="mt-1 text-sm text-muted">Check the link. Keep it private: anyone with the link can see this request.</p></Card>;
  if (!req) return <p className="text-muted">Loading…</p>;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="space-y-5">
        <div>
          <h1 className="text-3xl font-bold">Your request has been sent</h1>
          <p className="mt-1 text-sm text-muted">Keep this page open. Save the link: it is your private tracking link. If life is in danger, call <a className="font-bold text-white underline" href="tel:112">112</a>.</p>
        </div>
        <Card><StatusSteps status={req.status} /></Card>
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <UrgencyBadge level={req.urgency} /> <TypeChip type={req.disaster_type} />
            {req.people_affected && <span className="rounded-md bg-white/5 px-2 py-0.5 text-xs ring-1 ring-line">{req.people_affected} people</span>}
            <NeedChips needs={req.needs} />
          </div>
          <p className="text-sm text-slate-200">{req.summary}</p>
          <p className="text-xs text-muted">Read by {req.triage_source === "gemini" ? "AI (Gemini)" : "offline rule-based triage"}. Volunteers always see your full message.</p>
        </Card>
        <Card>
          <h2 className="mb-2 font-semibold text-teal">While you wait</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-200">{req.safety_tips.map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="mt-2 text-xs text-muted">General reminders only. Follow instructions from local authorities.</p>
        </Card>
        <Assistant type={req.disaster_type} />
        {unit && (
          <Card className="space-y-2">
            <h2 className="font-semibold">Alerted unit</h2>
            <p className="text-sm">{unit.name} · {req.distance_km} km away · {unit.volunteers} volunteers</p>
            <div className="overflow-hidden rounded-xl"><Map height={220} pins={[{ id: "me", lat: req.lat, lng: req.lng, label: "You", color: "#ff5a36" }, { id: "u", lat: unit.lat, lng: unit.lng, label: unit.name, color: "#2dd4bf" }]} line={[[req.lat, req.lng], [unit.lat, unit.lng]]} /></div>
          </Card>
        )}
      </div>
      <div className="flex min-h-[28rem] flex-col">
        <h2 className="mb-2 font-semibold">Chat with the volunteers</h2>
        <div className="flex-1"><Chat requestId={id} me="citizen" refreshKey={tick} /></div>
      </div>
    </div>
  );
}
