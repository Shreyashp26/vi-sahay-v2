import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { evaluate, type EvalCase } from "@/lib/triage/evaluate";
import { triageByOllama } from "@/lib/triage/ollama";
import { triageByGemini } from "@/lib/triage/gemini";
import { triage } from "@/lib/triage";
import { detectLanguage, extractPeople, triageByRules } from "@/lib/triage/rules";

const load = (n: string): EvalCase[] => JSON.parse(readFileSync(`eval/${n}.json`, "utf8"));

describe("rules triage", () => {
  it("flags a roof rescue as a critical flood", () => {
    const r = triageByRules("Flood water entered our house, 5 people are on the roof, send a boat");
    expect(r.disaster_type).toBe("flood");
    expect(r.urgency).toBe(4);
    expect(r.people_affected).toBe(5);
    expect(r.needs).toContain("rescue");
    expect(r.safety_tips.length).toBeGreaterThan(0);
  });
  it("reads Hindi, Marathi and romanised text", () => {
    expect(triageByRules("भूकंप के बाद इमारत गिर गई, मलबे के नीचे बच्चे दबे हैं").disaster_type).toBe("earthquake");
    expect(triageByRules("आमच्या घरात पाणी शिरले आहे, मदत करा").language).toBe("mr");
    expect(triageByRules("Humare ghar mein baadh ka paani ghus gaya hai").disaster_type).toBe("flood");
  });
  it("does not call a calm report critical", () => {
    expect(triageByRules("Heavy rain, road blocked, nobody is hurt").urgency).toBeLessThanOrEqual(2);
  });
  it("falls back to 'other' with a usable result for unclear text", () => {
    const r = triageByRules("something happened near the bridge");
    expect(r.disaster_type).toBe("other");
    expect(r.summary.length).toBeGreaterThan(0);
  });
  it("extracts head-counts including Devanagari digits", () => {
    expect(extractPeople("६ लोग फंसे हैं")).toBe(6);
    expect(extractPeople("three children are trapped")).toBe(3);
    expect(extractPeople("please help")).toBeNull();
  });
  it("detects language", () => {
    expect(detectLanguage("please help us")).toBe("en");
    expect(detectLanguage("मेरे पिताजी बेहोश हो गए हैं")).toBe("hi");
  });
  it("has not regressed on the labelled sets (floors, see README for actual numbers)", async () => {
    const dev = await evaluate(load("dev"), triageByRules);
    const hold = await evaluate(load("holdout"), triageByRules);
    expect(dev.typeAcc).toBeGreaterThanOrEqual(0.9);
    expect(hold.typeAcc).toBeGreaterThanOrEqual(0.85);
    expect(hold.urgencyWithin1).toBeGreaterThanOrEqual(0.85);
    expect(hold.langAcc).toBeGreaterThanOrEqual(0.9);
  });
});

const okBody = {
  candidates: [{ content: { parts: [{ text: JSON.stringify({ disaster_type: "fire", urgency: 4, people_affected: 3, needs: ["rescue"], language: "en", summary: "Fire, three trapped" }) }] } }],
};

describe("gemini triage (mocked network)", () => {
  it("parses a valid structured answer", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify(okBody), { status: 200 }));
    const r = await triageByGemini("fire, 3 trapped", { apiKey: "k", fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r.source).toBe("gemini");
    expect(r.urgency).toBe(4);
    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("k");
  });
  it("rejects answers that break the schema", async () => {
    const bad = { candidates: [{ content: { parts: [{ text: JSON.stringify({ disaster_type: "zombies", urgency: 9 }) }] } }] };
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify(bad), { status: 200 }));
    await expect(triageByGemini("x", { apiKey: "k", fetchImpl: fetchImpl as unknown as typeof fetch })).rejects.toThrow();
  });
  it("triage() uses offline rules when there is no key", async () => {
    expect((await triage("flood, 5 people on roof", {} as NodeJS.ProcessEnv)).source).toBe("rules");
  });
  it("triage() falls back to rules when the AI call fails", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const r = await triage("fire in the building", { GEMINI_API_KEY: "k" } as unknown as NodeJS.ProcessEnv);
    expect(r.source).toBe("rules");
    spy.mockRestore();
    warn.mockRestore();
  });
});

describe("local Ollama triage (mocked network)", () => {
  const body = { message: { content: JSON.stringify({ disaster_type: "flood", urgency: 4, people_affected: 5, needs: ["rescue"], language: "en", summary: "Flood, five on a roof" }) } };
  it("parses a valid answer and sends a schema to a local server", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }));
    const r = await triageByOllama("flood", { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r.source).toBe("ollama");
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:11434/api/chat");
    expect(JSON.parse(init.body as string).format.required).toContain("urgency");
  });
  it("rejects bad JSON from a small model", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ message: { content: "sure! here you go" } }), { status: 200 }));
    await expect(triageByOllama("x", { fetchImpl: fetchImpl as unknown as typeof fetch })).rejects.toThrow();
  });
  it("triage() uses Ollama when OLLAMA_MODEL is set, and falls back to rules if it is not running", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("ECONNREFUSED"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const r = await triage("fire in the building", { OLLAMA_MODEL: "qwen2.5:3b" } as unknown as NodeJS.ProcessEnv);
    expect(r.source).toBe("rules");
    spy.mockRestore();
    warn.mockRestore();
  });
});
