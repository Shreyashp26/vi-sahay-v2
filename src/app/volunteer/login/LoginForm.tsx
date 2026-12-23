"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginForm() {
  const router = useRouter();
  const [username, setU] = useState("");
  const [password, setP] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const res = await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, password }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setErr(data.error ?? "Could not sign in"); setBusy(false); return; }
    router.push(`/volunteer/${data.user.unit_id}`);
    router.refresh();
  }
  const input = "w-full rounded-lg bg-ink/70 px-3 py-2.5 text-sm outline-none ring-1 ring-line focus:ring-teal";
  return (
    <form onSubmit={submit} className="space-y-4">
      <div><label htmlFor="u" className="mb-1 block text-sm font-medium">Username</label><input suppressHydrationWarning id="u" value={username} onChange={(e) => setU(e.target.value)} required autoComplete="username" className={input} /></div>
      <div><label htmlFor="p" className="mb-1 block text-sm font-medium">Password</label><input suppressHydrationWarning id="p" type="password" value={password} onChange={(e) => setP(e.target.value)} required autoComplete="current-password" className={input} /></div>
      {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-flame px-6 py-3 font-semibold text-white hover:brightness-110 disabled:opacity-60">{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
