import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { GUIDANCE, type Guidance } from "./guidance";

/**
 * The notes the assistant may answer from: the built-in notes plus, optionally, your own text files.
 * Put .md or .txt files in the folder named by KNOWLEDGE_DIR (for example text you copied from an official
 * NDMA or Red Cross page that you are allowed to reuse). Each file is cut into passages of about 600 characters.
 */
export function chunk(text: string, max = 600): string[] {
  const out: string[] = [];
  let cur = "";
  for (const para of text.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean)) {
    if (cur && cur.length + para.length + 1 > max) { out.push(cur); cur = ""; }
    if (para.length > max) {
      for (const sent of para.split(/(?<=[.!?])\s+/)) {
        if (cur && cur.length + sent.length + 1 > max) { out.push(cur); cur = ""; }
        cur = cur ? `${cur} ${sent}` : sent;
      }
    } else cur = cur ? `${cur} ${para}` : para;
  }
  if (cur) out.push(cur);
  return out;
}

let cache: { dir: string; docs: Guidance[] } | null = null;

export function corpus(env: NodeJS.ProcessEnv = process.env): Guidance[] {
  const dir = env.KNOWLEDGE_DIR;
  if (!dir) return GUIDANCE;
  if (cache?.dir === dir) return cache.docs;
  const extra: Guidance[] = [];
  try {
    for (const f of readdirSync(dir).filter((n) => /\.(md|txt)$/i.test(n)).sort()) {
      const base = f.replace(/\.(md|txt)$/i, "");
      chunk(readFileSync(join(dir, f), "utf8")).forEach((text, i) =>
        extra.push({ id: `${base}#${i + 1}`, title: base.replace(/[-_]+/g, " "), types: ["other"], text }),
      );
    }
  } catch (err) {
    console.warn("KNOWLEDGE_DIR could not be read, using built-in notes only:", err instanceof Error ? err.message : err);
  }
  cache = { dir, docs: [...GUIDANCE, ...extra] };
  return cache.docs;
}
