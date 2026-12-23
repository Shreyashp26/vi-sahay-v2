"use client";
import { useState } from "react";
import { Card } from "./Bits";

type Resp = { mode: string; search?: string; answer: string | null; sources: Array<{ id: string; title: string; text: string }>; notice: string };

export default function Assistant({ type }: { type?: string }) {
  const [q, setQ] = useState("");
  const [r, setR] = useState<Resp | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      const res = await fetch("/api/assistant", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: q, type }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not answer");
      setR(data);
    } catch (e2) { setErr(e2 instanceof Error ? e2.message : "Could not answer"); }
    setBusy(false);
  }

  return (
    <Card className="space-y-3">
      <h2 className="font-semibold text-teal">Safety questions</h2>
      <form onSubmit={ask} className="flex gap-2">
        <label className="sr-only" htmlFor="ask">Ask a safety question</label>
        <input suppressHydrationWarning id="ask" value={q} onChange={(e) => setQ(e.target.value)} minLength={3} maxLength={500} required placeholder="e.g. Can I drink the tap water?" className="flex-1 rounded-lg bg-ink/70 px-3 py-2 text-sm outline-none ring-1 ring-line focus:ring-teal" />
        <button disabled={busy} className="rounded-lg bg-teal px-4 text-sm font-semibold text-ink hover:brightness-110 disabled:opacity-60">{busy ? "…" : "Ask"}</button>
      </form>
      {err && <p role="alert" className="text-xs text-red-300">{err}</p>}
      {r && (
        <div className="space-y-2 text-sm" aria-live="polite">
          {r.answer && <p className="rounded-lg bg-ink/60 p-3 ring-1 ring-line">{r.answer}</p>}
          {r.sources.map((s) => (
            <details key={s.id} className="rounded-lg bg-ink/40 p-3 ring-1 ring-line" open={!r.answer}>
              <summary className="cursor-pointer font-medium">{s.title}</summary>
              <p className="mt-1 text-slate-200">{s.text}</p>
            </details>
          ))}
          <p className="text-xs text-muted">{r.notice}{r.mode === "gemini" ? " Answer written by AI from the notes shown." : " Showing the matching notes."}{r.search === "hybrid" ? " Found by keyword and meaning search." : ""}</p>
        </div>
      )}
    </Card>
  );
}
