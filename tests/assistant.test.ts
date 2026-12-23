import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { ask } from "@/lib/assistant";
import { GUIDANCE } from "@/lib/assistant/guidance";
import { retrieve } from "@/lib/assistant/retrieve";

const cases: Array<{ q: string; expect: string[] }> = JSON.parse(readFileSync("eval/assistant.json", "utf8"));

describe("retrieval", () => {
  it("finds the right note in the top 3 for every labelled question, and top 1 for most", () => {
    let t1 = 0;
    for (const c of cases) {
      const ids = retrieve(c.q).map((h) => h.guidance.id);
      expect(ids.some((i) => c.expect.includes(i)), c.q).toBe(true);
      if (c.expect.includes(ids[0])) t1++;
    }
    expect(t1 / cases.length).toBeGreaterThanOrEqual(0.7);
  });
  it("returns nothing for gibberish and has unique note ids", () => {
    expect(retrieve("zzzz qqqq")).toEqual([]);
    expect(new Set(GUIDANCE.map((g) => g.id)).size).toBe(GUIDANCE.length);
  });
});

const env = { GEMINI_API_KEY: "k" } as unknown as NodeJS.ProcessEnv;
const reply = (obj: unknown) => vi.fn(async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] }), { status: 200 })) as unknown as typeof fetch;

describe("assistant answers", () => {
  it("returns the notes when there is no key", async () => {
    const a = await ask("Can I drink the tap water after the flood?", { env: {} as NodeJS.ProcessEnv });
    expect(a.mode).toBe("retrieval");
    expect(a.sources[0].id).toBe("flood-water");
  });
  it("tells the person to call 112 when nothing matches", async () => {
    const a = await ask("zzzz qqqq", { env: {} as NodeJS.ProcessEnv });
    expect(a.sources).toEqual([]);
    expect(a.answer).toMatch(/112/);
  });
  it("adds a 112 line to emergency wording", async () => {
    const a = await ask("he is not breathing", { env, fetchImpl: reply({ answer: "Start compressions.", used: ["medical-unconscious"] }) });
    expect(a.answer?.startsWith("Call 112 now.")).toBe(true);
  });
  it("accepts an AI answer that cites provided notes", async () => {
    const a = await ask("Can I drink the tap water after the flood?", { env, fetchImpl: reply({ answer: "Boil it first.", used: ["flood-water"] }) });
    expect(a.mode).toBe("gemini");
    expect(a.sources.map((s) => s.id)).toEqual(["flood-water"]);
  });
  it("rejects an AI answer that cites a note it was not given", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const a = await ask("Can I drink the tap water after the flood?", { env, fetchImpl: reply({ answer: "Anything goes.", used: ["made-up"] }) });
    expect(a.mode).toBe("retrieval");
    warn.mockRestore();
  });
});

describe("hybrid search", () => {
  // A toy embedder: one dimension per concept, so "basement filling up" is close to flood notes without sharing words.
  const concepts = [/flood|basement|filling|water/i, /quake|shak|tremor/i, /fire|smoke|burn/i, /bleed|blood|wound/i];
  const embedder = { name: "toy", embed: async (t: string[]) => t.map((x) => [...concepts.map((c) => (c.test(x) ? 1 : 0)), 0.01]) };

  it("finds a note by meaning when no words match", async () => {
    const { search } = await import("@/lib/assistant/hybrid");
    const kw = await search("my basement is filling up", { embedder: null, env: {} as NodeJS.ProcessEnv });
    expect(kw.mode).toBe("keyword");
    const h = await search("my basement is filling up", { embedder, env: {} as NodeJS.ProcessEnv });
    expect(h.mode).toBe("hybrid");
    expect(h.hits[0].guidance.id).toMatch(/^flood/);
  });
  it("falls back to keyword search when the embedding service fails", async () => {
    const { search } = await import("@/lib/assistant/hybrid");
    const broken = { name: "broken", embed: async () => { throw new Error("down"); } };
    const r = await search("Can I drink the tap water after the flood?", { embedder: broken, env: {} as NodeJS.ProcessEnv });
    expect(r.mode).toBe("keyword");
    expect(r.hits[0].guidance.id).toBe("flood-water");
  });
  it("does not return weak embedding-only matches", async () => {
    const { search } = await import("@/lib/assistant/hybrid");
    const far = { name: "far", embed: async (t: string[]) => t.map(() => (t.length === 1 ? [1, 0] : [0, 1])) };
    const r = await search("zzzz qqqq", { embedder: far, env: {} as NodeJS.ProcessEnv });
    expect(r.hits).toEqual([]);
  });
});

describe("knowledge folder", () => {
  it("cuts text into passages and adds them to the notes", async () => {
    const { chunk, corpus } = await import("@/lib/assistant/knowledge");
    const long = Array.from({ length: 30 }, (_, i) => `Sentence number ${i} about lightning safety.`).join(" ");
    const parts = chunk(long);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.every((p) => p.length <= 700)).toBe(true);
    const { mkdtempSync, writeFileSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const dir = mkdtempSync(`${tmpdir()}/kn-`);
    writeFileSync(`${dir}/lightning.md`, "Stay indoors during thunder.\n\nAvoid tall trees.");
    const docs = corpus({ KNOWLEDGE_DIR: dir } as unknown as NodeJS.ProcessEnv);
    expect(docs.some((d) => d.id === "lightning#1")).toBe(true);
    expect(docs.length).toBe(GUIDANCE.length + 1);
  });
});
