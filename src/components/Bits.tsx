import { NEED_LABEL, STATUS_LABEL, TYPE_LABEL, URGENCY } from "@/lib/format";

export function UrgencyBadge({ level }: { level: number }) {
  const u = URGENCY[level] ?? URGENCY[1];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${u.cls}`}>{u.label}</span>;
}

export function Chip({ children }: { children: React.ReactNode }) {
  return <span className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-slate-200 ring-1 ring-line">{children}</span>;
}

export function TypeChip({ type }: { type: string }) {
  return <Chip>{TYPE_LABEL[type] ?? type}</Chip>;
}
export function NeedChips({ needs }: { needs: string[] }) {
  return <>{needs.map((n) => <Chip key={n}>{NEED_LABEL[n] ?? n}</Chip>)}</>;
}

const STEPS = ["new", "accepted", "en_route", "resolved"] as const;
export function StatusSteps({ status }: { status: string }) {
  const idx = STEPS.indexOf(status as (typeof STEPS)[number]);
  return (
    <ol className="flex items-center gap-2" aria-label="Request status">
      {STEPS.map((s, i) => (
        <li key={s} className="flex flex-1 items-center gap-2">
          <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${i <= idx ? "bg-teal text-ink" : "bg-line text-muted"}`}>{i < idx ? "✓" : i + 1}</span>
          <span className={`text-xs ${i === idx ? "font-semibold text-white" : "text-muted"}`}>{STATUS_LABEL[s]}</span>
          {i < STEPS.length - 1 && <span className={`h-px flex-1 ${i < idx ? "bg-teal" : "bg-line"}`} />}
        </li>
      ))}
    </ol>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-line bg-panel/80 p-5 ${className}`}>{children}</section>;
}
