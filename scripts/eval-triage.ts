import { readFileSync } from "node:fs";
import { evaluate } from "../src/lib/triage/evaluate";
import { triage, triageByRules } from "../src/lib/triage";

// npm run eval            -> offline rules
// npm run eval -- --ai    -> whatever triage() uses: Gemini (GEMINI_API_KEY) or a local Ollama model (OLLAMA_MODEL)
const useAi = process.argv.includes("--ai");
const run = useAi ? (t: string) => triage(t) : (t: string) => triageByRules(t);
if (useAi && !process.env.GEMINI_API_KEY && !process.env.OLLAMA_MODEL) {
  console.error("Set GEMINI_API_KEY or OLLAMA_MODEL (for example qwen2.5:3b) to evaluate an AI model.");
  process.exit(1);
}

(async () => {
  for (const name of ["dev", "holdout"]) {
    let cases;
    try {
      cases = JSON.parse(readFileSync(`eval/${name}.json`, "utf8"));
    } catch {
      continue;
    }
    const sources = new Set<string>();
    const r = await evaluate(cases, async (t) => {
      const x = await run(t);
      sources.add(x.source);
      return x;
    });
    console.log(`\n== ${name} (${r.total} messages, engine: ${[...sources].join("+")}) ==`);
    console.log(`disaster type correct : ${(r.typeAcc * 100).toFixed(1)}%`);
    console.log(`urgency exact         : ${(r.urgencyExact * 100).toFixed(1)}%`);
    console.log(`urgency within 1      : ${(r.urgencyWithin1 * 100).toFixed(1)}%`);
    console.log(`critical recall       : ${(r.criticalRecall * 100).toFixed(1)}%  (critical cases flagged high or critical)`);
    console.log(`language correct      : ${(r.langAcc * 100).toFixed(1)}%`);
    for (const f of r.failures) console.log("  x", JSON.stringify(f));
  }
})();
