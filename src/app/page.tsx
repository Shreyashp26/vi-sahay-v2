import Link from "next/link";
import { Page } from "@/components/Shell";
import { Card } from "@/components/Bits";
import LiveStrip from "@/components/LiveStrip";

const STEPS = [
  { n: "1", t: "Ask for help", d: "Type or speak in English, Hindi or Marathi and share your location. No account needed." },
  { n: "2", t: "AI reads it in seconds", d: "It works out the disaster type, how urgent it is, how many people and what they need, and gives safety tips." },
  { n: "3", t: "Nearest unit is alerted", d: "The request goes to the closest NSS/NCC unit, most urgent first, with your spot on a live map." },
  { n: "4", t: "Volunteers reply and come", d: "They accept, chat with you and mark progress. You see every step on your tracking page." },
];

const AI = [
  ["Structured triage", "Free Gemini model returns validated JSON (type, urgency 1 to 4, people, needs, language). Output that breaks the schema is rejected."],
  ["Never blocks help", "If the AI is down, offline or has no key, rule-based triage takes over. Help always gets routed. Urgency only changes the order."],
  ["Multilingual", "English, Hindi and Marathi, in Devanagari or Roman letters."],
  ["Measured, not claimed", "40 dev and 30 held-out messages score the triage. The numbers and the weak spots are in the README."],
];

export default function Home() {
  return (
    <Page>
      <section className="grid items-center gap-10 py-8 md:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-xs text-teal ring-1 ring-line">
            <span className="pulse-dot h-2 w-2 rounded-full bg-flame" /> Vi-Sahay 2.0 · live demo
          </p>
          <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            Disaster help, <span className="text-flame">routed to the volunteers nearest to you.</span>
          </h1>
          <p className="mt-4 max-w-xl text-lg text-slate-300">
            Ask for help in your own language. AI triage sends it to the closest NSS/NCC unit in seconds, and volunteers answer on a live map and chat.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/help" className="rounded-xl bg-flame px-6 py-3 font-semibold text-white shadow-lg shadow-flame/20 hover:brightness-110">Ask for help</Link>
            <Link href="/volunteer" className="rounded-xl bg-white/5 px-6 py-3 font-semibold ring-1 ring-line hover:bg-white/10">I am a volunteer</Link>
          </div>
          <p className="mt-4 text-xs text-muted">Demo project with fictional units. In a real emergency call 112.</p>
        </div>
        <Card className="space-y-3">
          <p className="text-sm font-semibold text-muted">Example message → what the volunteer sees</p>
          <p className="rounded-xl bg-ink/70 p-3 text-sm ring-1 ring-line">“आमच्या घरात पाणी शिरले आहे, ५ जण छतावर अडकले आहेत, मदत करा”</p>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-red-500/25 px-2.5 py-0.5 font-semibold text-red-200 ring-1 ring-red-400/60">Critical</span>
            <span className="rounded-md bg-white/5 px-2 py-0.5 ring-1 ring-line">Flood</span>
            <span className="rounded-md bg-white/5 px-2 py-0.5 ring-1 ring-line">5 people</span>
            <span className="rounded-md bg-white/5 px-2 py-0.5 ring-1 ring-line">Rescue</span>
            <span className="rounded-md bg-white/5 px-2 py-0.5 ring-1 ring-line">Marathi</span>
          </div>
          <p className="text-xs text-muted">Routed to the nearest unit, 2.1 km away</p>
        </Card>
      </section>

      <LiveStrip />

      <section className="mt-12">
        <h2 className="mb-5 text-2xl font-bold">How it works</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <Card key={s.n}>
              <div className="mb-3 grid h-9 w-9 place-items-center rounded-full bg-teal font-bold text-ink">{s.n}</div>
              <h3 className="font-semibold">{s.t}</h3>
              <p className="mt-1 text-sm text-slate-300">{s.d}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="mb-1 text-2xl font-bold">The AI part</h2>
        <p className="mb-5 text-sm text-muted">Built so it helps volunteers decide faster and never gets in the way of help.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {AI.map(([t, d]) => (
            <Card key={t}>
              <h3 className="font-semibold text-teal">{t}</h3>
              <p className="mt-1 text-sm text-slate-300">{d}</p>
            </Card>
          ))}
        </div>
      </section>
    </Page>
  );
}
