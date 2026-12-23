import { readFileSync } from "node:fs";
import { search } from "../src/lib/assistant/hybrid";
import { pickEmbedder } from "../src/lib/assistant/embed";

// npm run eval:assistant            keyword search only (offline)
// npm run eval:assistant -- --embed also runs hybrid search with OLLAMA_EMBED_MODEL or GEMINI_API_KEY
const cases: Array<{ q: string; expect: string[] }> = JSON.parse(readFileSync("eval/assistant.json", "utf8"));

async function run(label: string, embedder: ReturnType<typeof pickEmbedder>) {
  let top1 = 0, top3 = 0;
  for (const c of cases) {
    const { hits } = await search(c.q, { k: 3, embedder });
    const ids = hits.map((h) => h.guidance.id);
    if (c.expect.includes(ids[0])) top1++;
    if (ids.some((i) => c.expect.includes(i))) top3++;
    else console.log("  x", c.q, "->", ids.join(","));
  }
  const pct = (n: number) => `${((n / cases.length) * 100).toFixed(0)}%`;
  console.log(`${label}: top-1 ${pct(top1)}  top-3 ${pct(top3)}  (${cases.length} questions)`);
}

(async () => {
  await run("keyword", null);
  if (process.argv.includes("--embed")) {
    const e = pickEmbedder();
    if (!e) console.log("No embedder: set OLLAMA_EMBED_MODEL (e.g. nomic-embed-text) or GEMINI_API_KEY.");
    else await run(`hybrid (${e.name})`, e);
  }
})();
