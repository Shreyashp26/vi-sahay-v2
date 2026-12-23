import Link from "next/link";
import { Card } from "@/components/Bits";
import { Page } from "@/components/Shell";
import { getDb } from "@/lib/db";
import { listUnits } from "@/lib/service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Volunteers · Vi-Sahay 2.0" };

export default function VolunteerHome() {
  const units = listUnits(getDb());
  return (
    <Page>
      <h1 className="text-3xl font-bold">Volunteer dashboard</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">Pick a unit to see the help requests routed to it. Demo mode: there is no login yet and the units are fictional. A real deployment would put each unit behind its own sign-in.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {units.map((u) => (
          <Link key={u.id} href={`/volunteer/${u.id}`}>
            <Card className="h-full transition hover:border-teal">
              <div className="flex items-center justify-between"><span className={`rounded px-2 py-0.5 text-xs font-bold ${u.kind === "NSS" ? "bg-teal/20 text-teal" : "bg-flame/20 text-flame"}`}>{u.kind}</span><span className="text-xs text-muted">{u.volunteers} volunteers</span></div>
              <h2 className="mt-2 font-semibold">{u.name}</h2>
              <p className="text-sm text-muted">{u.city}</p>
            </Card>
          </Link>
        ))}
      </div>
    </Page>
  );
}
