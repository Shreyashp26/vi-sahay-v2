"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Card } from "@/components/Bits";
import Map from "@/components/Map";

type SR = { lang: string; interimResults: boolean; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: () => void; start: () => void; stop: () => void };
type SRCtor = new () => SR;

const LANGS = [["en-IN", "English"], ["hi-IN", "हिन्दी"], ["mr-IN", "मराठी"]] as const;
const EXAMPLES = [
  "Flood water entered our house, 5 people are on the roof, please send a boat",
  "भूकंप के बाद इमारत गिर गई, मलबे के नीचे बच्चे दबे हैं, जल्दी मदद भेजो",
  "आमच्या घरात पाणी शिरले आहे, ५ जण छतावर अडकले आहेत, मदत करा",
];

export default function HelpForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [loc, setLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [locNote, setLocNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [lang, setLang] = useState<(typeof LANGS)[number][0]>("en-IN");
  const [listening, setListening] = useState(false);
  const rec = useRef<SR | null>(null);

  function locate() {
    setLocNote("Finding you…");
    if (!navigator.geolocation) { setLocNote("This browser cannot share location. Tap the map instead."); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => { setLoc({ lat: p.coords.latitude, lng: p.coords.longitude }); setLocNote(`Location found (accuracy about ${Math.round(p.coords.accuracy)} m). You can tap the map to correct it.`); },
      () => setLocNote("Could not get your location. Tap your spot on the map instead."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function dictate() {
    const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) { setErr("Voice input is not supported in this browser. Please type."); return; }
    if (listening) { rec.current?.stop(); return; }
    const r = new Ctor();
    r.lang = lang;
    r.interimResults = false;
    r.onresult = (e) => setMessage((m) => `${m} ${Array.from(e.results).map((x) => x[0].transcript).join(" ")}`.trim());
    r.onend = () => setListening(false);
    r.onerror = () => { setListening(false); setErr("Voice input failed. Please type instead."); };
    rec.current = r;
    setErr("");
    setListening(true);
    r.start();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!loc) { setErr("Please share your location or tap it on the map."); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/requests", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, phone, message, lat: loc.lat, lng: loc.lng }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      router.push(`/track/${data.id}`);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Something went wrong");
      setBusy(false);
    }
  }

  const input = "w-full rounded-lg bg-ink/70 px-3 py-2.5 text-sm outline-none ring-1 ring-line focus:ring-teal";
  return (
    <form onSubmit={submit} className="mt-6 space-y-5">
      <Card className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="name" className="mb-1 block text-sm font-medium">Your name</label><input suppressHydrationWarning id="name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={input} autoComplete="name" /></div>
          <div><label htmlFor="phone" className="mb-1 block text-sm font-medium">Phone (optional)</label><input suppressHydrationWarning id="phone" inputMode="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} className={input} autoComplete="tel" /></div>
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label htmlFor="msg" className="text-sm font-medium">What is happening?</label>
            <div className="flex items-center gap-2">
              <select suppressHydrationWarning aria-label="Voice language" value={lang} onChange={(e) => setLang(e.target.value as typeof lang)} className="rounded-md bg-ink/70 px-2 py-1 text-xs ring-1 ring-line">{LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              <button type="button" onClick={dictate} className={`rounded-md px-3 py-1 text-xs font-medium ring-1 ring-line ${listening ? "bg-flame text-white" : "bg-white/5 hover:bg-white/10"}`}>{listening ? "● Listening… tap to stop" : "🎤 Speak"}</button>
            </div>
          </div>
          <textarea suppressHydrationWarning id="msg" required minLength={5} maxLength={1000} rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Where are you, how many people, what do you need?" className={input} />
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="text-xs text-muted">Try an example:</span>
            {EXAMPLES.map((x, i) => <button type="button" key={i} onClick={() => setMessage(x)} className="rounded-full bg-white/5 px-2.5 py-0.5 text-xs ring-1 ring-line hover:bg-white/10">{["English", "हिन्दी", "मराठी"][i]}</button>)}
          </div>
        </div>
      </Card>

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Your location</h2>
          <button type="button" onClick={locate} className="rounded-md bg-teal px-3 py-1.5 text-xs font-semibold text-ink hover:brightness-110">📍 Use my location</button>
        </div>
        {locNote && <p className="text-xs text-muted" role="status">{locNote}</p>}
        <div className="overflow-hidden rounded-xl"><Map height={260} pins={loc ? [{ id: "me", lat: loc.lat, lng: loc.lng, label: "You are here", color: "#ff5a36" }] : []} onPick={(lat, lng) => { setLoc({ lat, lng }); setLocNote("Location set from the map."); }} center={loc ? [loc.lat, loc.lng] : undefined} /></div>
        <p className="text-xs text-muted">Your exact location is sent only to the nearest volunteer unit.</p>
      </Card>

      {err && <p role="alert" className="rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-200 ring-1 ring-red-500/40">{err}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-flame px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-flame/20 hover:brightness-110 disabled:opacity-60">{busy ? "Sending…" : "Send request to nearby volunteers"}</button>
    </form>
  );
}
