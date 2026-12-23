/**
 * Optional text embeddings for semantic search. Two free-to-try sources:
 *  - local Ollama (OLLAMA_EMBED_MODEL, e.g. nomic-embed-text): no key, nothing leaves the machine
 *  - Gemini (GEMINI_API_KEY, model gemini-embedding-001)
 * Without either, the assistant uses keyword search only.
 */
export type Embedder = { name: string; embed(texts: string[], kind: "doc" | "query"): Promise<number[][]> };

export function pickEmbedder(env: NodeJS.ProcessEnv = process.env, fetchImpl: typeof fetch = fetch): Embedder | null {
  if (env.OLLAMA_EMBED_MODEL) {
    const base = (env.OLLAMA_URL ?? "http://127.0.0.1:11434").replace(/\/$/, "");
    const model = env.OLLAMA_EMBED_MODEL;
    return {
      name: `ollama:${model}`,
      async embed(texts) {
        const res = await fetchImpl(`${base}/api/embed`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ model, input: texts }), signal: AbortSignal.timeout(30000) });
        if (!res.ok) throw new Error(`Ollama embed HTTP ${res.status}`);
        return check(((await res.json()) as { embeddings?: number[][] }).embeddings, texts.length);
      },
    };
  }
  const key = env.GEMINI_API_KEY;
  if (key) {
    const model = env.GEMINI_EMBED_MODEL ?? "gemini-embedding-001";
    return {
      name: `gemini:${model}`,
      async embed(texts, kind) {
        const res = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${model}:batchEmbedContents`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({ requests: texts.map((t) => ({ model: `models/${model}`, content: { parts: [{ text: t }] }, taskType: kind === "doc" ? "RETRIEVAL_DOCUMENT" : "RETRIEVAL_QUERY" })) }),
          signal: AbortSignal.timeout(15000),
        });
        if (!res.ok) throw new Error(`Gemini embed HTTP ${res.status}`);
        const data = (await res.json()) as { embeddings?: Array<{ values?: number[] }> };
        return check(data.embeddings?.map((e) => e.values ?? []), texts.length);
      },
    };
  }
  return null;
}

function check(v: number[][] | undefined, n: number): number[][] {
  if (!v || v.length !== n || v.some((x) => !Array.isArray(x) || x.length === 0)) throw new Error("embedding response had the wrong shape");
  return v;
}

export function cosine(a: number[], b: number[]): number {
  let d = 0, x = 0, y = 0;
  for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; }
  return x && y ? d / Math.sqrt(x * y) : 0;
}
