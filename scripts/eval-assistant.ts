import { readFileSync } from "node:fs";
import { retrieve } from "../src/lib/assistant/retrieve";

const cases: Array<{ q: string; expect: string[] }> = JSON.parse(readFileSync("eval/assistant.json", "utf8"));
let top1 = 0, top3 = 0;
for (const c of cases) {
  const ids = retrieve(c.q, { k: 3 }).map((h) => h.guidance.id);
  if (c.expect.includes(ids[0])) top1++;
  if (ids.some((i) => c.expect.includes(i))) top3++;
  else console.log("  x", c.q, "->", ids.join(","));
}
console.log(`retrieval: top-1 ${((top1 / cases.length) * 100).toFixed(0)}%  top-3 ${((top3 / cases.length) * 100).toFixed(0)}%  (${cases.length} questions)`);
