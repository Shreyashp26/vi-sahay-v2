import type { TriageCore } from "./schema";

export type EvalCase = { text: string; type: string; urgency: number; language: string };

export async function evaluate(cases: EvalCase[], run: (text: string) => TriageCore | Promise<TriageCore>) {
  let type = 0, ue = 0, u1 = 0, lang = 0, crit = 0, critHit = 0;
  const failures: Array<{ text: string; want: string; got: string }> = [];
  for (const c of cases) {
    const g = await run(c.text);
    if (g.disaster_type === c.type) type++;
    if (g.urgency === c.urgency) ue++;
    if (Math.abs(g.urgency - c.urgency) <= 1) u1++;
    if (g.language === c.language) lang++;
    if (c.urgency === 4) {
      crit++;
      if (g.urgency >= 3) critHit++;
    }
    if (g.disaster_type !== c.type || g.urgency !== c.urgency || g.language !== c.language) {
      failures.push({
        text: c.text.slice(0, 70),
        want: `${c.type}/${c.urgency}/${c.language}`,
        got: `${g.disaster_type}/${g.urgency}/${g.language}`,
      });
    }
  }
  const n = cases.length;
  return {
    total: n,
    typeAcc: type / n,
    urgencyExact: ue / n,
    urgencyWithin1: u1 / n,
    langAcc: lang / n,
    criticalRecall: crit ? critHit / crit : 1,
    failures,
  };
}
