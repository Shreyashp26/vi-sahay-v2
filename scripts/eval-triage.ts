import { readFileSync } from "node:fs";
import { evaluate } from "../src/lib/triage/evaluate";
import { triageByRules } from "../src/lib/triage/rules";

for (const name of ["dev", "holdout"]) {
  let cases;
  try {
    cases = JSON.parse(readFileSync(`eval/${name}.json`, "utf8"));
  } catch {
    continue;
  }
  const r = evaluate(cases, (t) => triageByRules(t));
  console.log(`\n== ${name} (${r.total} messages) ==`);
  console.log(`disaster type correct : ${(r.typeAcc * 100).toFixed(1)}%`);
  console.log(`urgency exact         : ${(r.urgencyExact * 100).toFixed(1)}%`);
  console.log(`urgency within 1      : ${(r.urgencyWithin1 * 100).toFixed(1)}%`);
  console.log(`critical recall       : ${(r.criticalRecall * 100).toFixed(1)}%  (critical cases flagged high or critical)`);
  console.log(`language correct      : ${(r.langAcc * 100).toFixed(1)}%`);
  for (const f of r.failures) console.log("  x", JSON.stringify(f));
}
