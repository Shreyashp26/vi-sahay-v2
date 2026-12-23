"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { timeAgo } from "@/lib/format";
import { mergeById } from "@/lib/merge";

type Msg = { id: number; sender: "citizen" | "volunteer" | "system"; body: string; created_at: string };

export default function Chat({ requestId, me, refreshKey = 0 }: { requestId: string; me: "citizen" | "volunteer"; refreshKey?: number }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const last = useRef(0);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/requests/${requestId}/messages?after=${last.current}`, { cache: "no-store" });
    if (!res.ok) return;
    const { messages } = (await res.json()) as { messages: Msg[] };
    if (messages.length) {
      // Several loads can overlap (first load, live event, timer), so merge by id instead of appending.
      last.current = Math.max(last.current, messages[messages.length - 1].id);
      setMsgs((m) => mergeById(m, messages));
    }
  }, [requestId]);

  // The parent keys this component by request id, so state starts fresh per request.
  useEffect(() => { void load(); }, [refreshKey, load]);
  useEffect(() => {
    const t = setInterval(() => void load(), 15000); // safety net if the live stream drops
    return () => clearInterval(t);
  }, [load]);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, [msgs]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setErr("");
    const res = await fetch(`/api/requests/${requestId}/messages`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sender: me, body }) });
    if (!res.ok) { setErr(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Could not send"); return; }
    setText("");
    await load();
  }

  return (
    <div className="flex h-full min-h-72 flex-col rounded-xl border border-line bg-ink/60">
      <div ref={box} className="flex-1 space-y-2 overflow-y-auto p-3" aria-live="polite">
        {msgs.map((m) =>
          m.sender === "system" ? (
            <p key={m.id} className="text-center text-xs text-muted">{m.body}</p>
          ) : (
            <div key={m.id} className={`flex ${m.sender === me ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${m.sender === me ? "bg-teal text-ink" : "bg-line text-white"}`}>
                <div className="whitespace-pre-wrap break-words">{m.body}</div>
                <div className={`mt-0.5 text-[10px] ${m.sender === me ? "text-ink/70" : "text-muted"}`}>{m.sender === "volunteer" ? "Volunteer" : "Citizen"} · {timeAgo(m.created_at)}</div>
              </div>
            </div>
          ),
        )}
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-line p-2">
        <label className="sr-only" htmlFor="chat-input">Message</label>
        <input suppressHydrationWarning id="chat-input" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder={me === "volunteer" ? "Message the citizen…" : "Message the volunteers…"} className="flex-1 rounded-lg bg-panel px-3 py-2 text-sm outline-none ring-1 ring-line focus:ring-teal" />
        <button className="rounded-lg bg-flame px-4 text-sm font-semibold text-white hover:brightness-110">Send</button>
      </form>
      {err && <p className="px-3 pb-2 text-xs text-red-300">{err}</p>}
    </div>
  );
}
