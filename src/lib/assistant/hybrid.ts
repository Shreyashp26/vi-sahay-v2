import { corpus } from "./knowledge";
import { cosine, pickEmbedder, type Embedder } from "./embed";
import { retrieve, type Hit } from "./retrieve";

export type HybridResult = { hits: Hit[]; mode: "hybrid" | "keyword" };

const docVectors = new Map<string, number[]>();

/** Passages that only the embedding search found must be at least this similar. Not calibrated: tune it with `npm run eval:assistant -- --embed`. */
const DEFAULT_MIN = 0.6;

/**
 * Keyword search (BM25) and meaning search (embeddings) are run separately and merged with
 * reciprocal rank fusion, so a paraphrase ("my basement is filling up") can find a note that
 * shares no words with it. Any embedding error silently falls back to keyword search.
 */
export async function search(question: string, opts: { type?: string; k?: number; env?: NodeJS.ProcessEnv; fetchImpl?: typeof fetch; embedder?: Embedder | null } = {}): Promise<HybridResult> {
  const env = opts.env ?? process.env;
  const k = opts.k ?? 3;
  const docs = corpus(env);
  const keyword = retrieve(question, { type: opts.type, k: 10, docs });
  const emb = opts.embedder === undefined ? pickEmbedder(env, opts.fetchImpl ?? fetch) : opts.embedder;
  if (!emb) return { hits: keyword.slice(0, k), mode: "keyword" };
  try {
    const missing = docs.filter((d) => !docVectors.has(`${emb.name}|${d.id}|${d.text.length}`));
    if (missing.length) {
      const vs = await emb.embed(missing.map((d) => `${d.title}. ${d.text}`), "doc");
      missing.forEach((d, i) => docVectors.set(`${emb.name}|${d.id}|${d.text.length}`, vs[i]));
    }
    const [qv] = await emb.embed([question.slice(0, 500)], "query");
    const min = Number(env.EMBED_MIN_SIMILARITY ?? DEFAULT_MIN);
    const dense = docs
      .map((g) => ({ guidance: g, score: cosine(qv, docVectors.get(`${emb.name}|${g.id}|${g.text.length}`)!) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
    const keywordIds = new Set(keyword.map((h) => h.guidance.id));
    const rrf = new Map<string, { guidance: Hit["guidance"]; score: number }>();
    const add = (list: Hit[], keep: (h: Hit) => boolean) =>
      list.filter(keep).forEach((h, rank) => {
        const cur = rrf.get(h.guidance.id) ?? { guidance: h.guidance, score: 0 };
        cur.score += 1 / (60 + rank + 1);
        rrf.set(h.guidance.id, cur);
      });
    add(keyword, () => true);
    add(dense, (h) => h.score >= min || keywordIds.has(h.guidance.id));
    const hits = [...rrf.values()].sort((a, b) => b.score - a.score).slice(0, k);
    return { hits, mode: "hybrid" };
  } catch (err) {
    console.warn("Embedding search failed, using keyword search:", err instanceof Error ? err.message : err);
    return { hits: keyword.slice(0, k), mode: "keyword" };
  }
}
