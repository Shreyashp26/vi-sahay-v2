"use client";
import { useEffect, useState } from "react";
import { Card } from "@/components/Bits";

const CAUSES = [["relief_kits", "Relief kits (food, water, blankets)"], ["medical_aid", "Medical aid"], ["volunteer_training", "Volunteer training"]] as const;
const AMOUNTS = [100, 250, 500, 1000];
type Totals = { count: number; total: number };

export default function DonateForm() {
  const [donor, setDonor] = useState("");
  const [amount, setAmount] = useState(250);
  const [cause, setCause] = useState<(typeof CAUSES)[number][0]>("relief_kits");
  const [totals, setTotals] = useState<Totals | null>(null);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => { fetch("/api/donations").then((r) => r.json()).then(setTotals).catch(() => {}); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const res = await fetch("/api/donations", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ donor, amount_inr: amount, cause }) });
    const data = await res.json();
    if (!res.ok) { setErr(data.error ?? "Could not record"); return; }
    setTotals(data);
    setDone(true);
  }

  if (done) return <Card className="mt-6 text-center"><p className="text-4xl">🙏</p><h2 className="mt-2 text-xl font-bold">Thank you, {donor}</h2><p className="mt-1 text-sm text-muted">Demo pledge of ₹{amount} recorded. In total {totals?.count} demo pledges worth ₹{totals?.total}. No payment was made.</p></Card>;

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <Card className="space-y-4">
        <div><label htmlFor="d" className="mb-1 block text-sm font-medium">Your name</label><input suppressHydrationWarning id="d" required maxLength={80} value={donor} onChange={(e) => setDonor(e.target.value)} className="w-full rounded-lg bg-ink/70 px-3 py-2.5 text-sm outline-none ring-1 ring-line focus:ring-teal" /></div>
        <fieldset><legend className="mb-1 text-sm font-medium">Amount (₹)</legend><div className="flex flex-wrap gap-2">{AMOUNTS.map((a) => <button type="button" key={a} onClick={() => setAmount(a)} aria-pressed={amount === a} className={`rounded-lg px-4 py-2 text-sm ring-1 ring-line ${amount === a ? "bg-teal font-semibold text-ink" : "bg-white/5 hover:bg-white/10"}`}>₹{a}</button>)}</div></fieldset>
        <div><label htmlFor="c" className="mb-1 block text-sm font-medium">Where should it go?</label><select suppressHydrationWarning id="c" value={cause} onChange={(e) => setCause(e.target.value as typeof cause)} className="w-full rounded-lg bg-ink/70 px-3 py-2.5 text-sm ring-1 ring-line">{CAUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      </Card>
      {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
      <button className="w-full rounded-xl bg-flame px-6 py-3 font-semibold text-white hover:brightness-110">Record demo pledge</button>
      {totals && <p className="text-center text-xs text-muted">{totals.count} demo pledges so far, ₹{totals.total} in total (not real money)</p>}
    </form>
  );
}
