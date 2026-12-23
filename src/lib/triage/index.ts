import { triageByGemini } from "./gemini";
import { triageByOllama } from "./ollama";
import { triageByRules } from "./rules";
import type { TriageResult } from "./schema";

export type { TriageResult } from "./schema";
export { triageByRules } from "./rules";

/**
 * Triage a citizen message. Order: Gemini if GEMINI_API_KEY is set, else a local Ollama model if
 * OLLAMA_MODEL is set (free, no key). On any
 * error (no key, network, bad JSON, timeout) it falls back to the offline
 * rules, so a help request is never blocked by the AI step.
 */
export async function triage(text: string, env: NodeJS.ProcessEnv = process.env): Promise<TriageResult> {
  if (!env.GEMINI_API_KEY && env.OLLAMA_MODEL) {
    try {
      return await triageByOllama(text, { model: env.OLLAMA_MODEL, baseUrl: env.OLLAMA_URL });
    } catch (err) {
      console.warn("Local AI triage failed, using offline rules:", err instanceof Error ? err.message : err);
    }
  }
  const apiKey = env.GEMINI_API_KEY;
  if (apiKey) {
    try {
      return await triageByGemini(text, { apiKey, model: env.GEMINI_MODEL });
    } catch (err) {
      console.warn("AI triage failed, using offline rules:", err instanceof Error ? err.message : err);
    }
  }
  return triageByRules(text);
}
