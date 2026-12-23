import { GUIDANCE, type Guidance } from "./guidance";

const STOP = new Set(["the", "a", "an", "is", "are", "to", "of", "in", "on", "and", "or", "i", "my", "we", "our", "do", "does", "what", "how", "should", "can", "if", "it", "for", "with", "me", "us", "at", "be", "was", "were", "when", "after", "before", "during"]);

function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, "") : w));
}

/** Words people use that the notes phrase differently. */
const ALIAS: Record<string, string[]> = {
  drowning: ["flood", "water"],
  water: ["flood", "drink"],
  drink: ["boil", "water"],
  boil: ["water"],
  shake: ["earthquake", "shaking"],
  tremor: ["earthquake"],
  rubble: ["debris", "trapped"],
  burn: ["fire", "burns"],
  smoke: ["fire", "smoke"],
  blood: ["bleeding"],
  bleed: ["bleeding"],
  faint: ["unconscious"],
  breath: ["breathing"],
  storm: ["cyclone"],
  wire: ["electric", "wires"],
  current: ["electric"],
  mud: ["landslide"],
  slope: ["landslide"],
  bone: ["fracture", "broken"],
  fracture: ["broken", "bones"],
};

export type Hit = { guidance: Guidance; score: number };

/** BM25 over the curated notes. Small corpus, no external service. */
export function retrieve(question: string, opts: { type?: string; k?: number; docs?: Guidance[] } = {}): Hit[] {
  const corpus = opts.docs ?? GUIDANCE;
  const k = opts.k ?? 3;
  const q = tokens(question).flatMap((t) => [t, ...(ALIAS[t] ?? [])]);
  if (q.length === 0) return [];
  const docs = corpus.map((g) => tokens(`${g.title} ${g.title} ${g.text}`));
  const avg = docs.reduce((n, d) => n + d.length, 0) / docs.length;
  const df = new Map<string, number>();
  for (const d of docs) for (const t of new Set(d)) df.set(t, (df.get(t) ?? 0) + 1);
  const N = docs.length;
  const k1 = 1.4, b = 0.75;

  const scored = corpus.map((g, i) => {
    const d = docs[i];
    const tf = new Map<string, number>();
    for (const t of d) tf.set(t, (tf.get(t) ?? 0) + 1);
    let score = 0;
    for (const t of new Set(q)) {
      const f = tf.get(t) ?? 0;
      if (!f) continue;
      const idf = Math.log(1 + (N - (df.get(t) ?? 0) + 0.5) / ((df.get(t) ?? 0) + 0.5));
      score += (idf * (f * (k1 + 1))) / (f + k1 * (1 - b + (b * d.length) / avg));
    }
    if (opts.type && g.types.includes(opts.type as never)) score *= 1.25;
    return { guidance: g, score };
  });
  return scored.filter((s) => s.score > 0).sort((a, b2) => b2.score - a.score).slice(0, k);
}
