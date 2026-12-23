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
