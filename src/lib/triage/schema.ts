import { z } from "zod";

export const DISASTER_TYPES = [
  "flood",
  "earthquake",
  "fire",
  "cyclone",
  "landslide",
  "medical",
  "other",
] as const;
export const NEEDS = ["rescue", "medical", "food_water", "shelter"] as const;
export const LANGUAGES = ["en", "hi", "mr"] as const;

export type DisasterType = (typeof DISASTER_TYPES)[number];
export type Need = (typeof NEEDS)[number];

/** 1 = low, 2 = medium, 3 = high, 4 = critical (life at immediate risk). */
export const triageSchema = z.object({
  disaster_type: z.enum(DISASTER_TYPES),
  urgency: z.number().int().min(1).max(4),
  people_affected: z.number().int().min(1).max(100000).nullable(),
  needs: z.array(z.enum(NEEDS)).max(4),
  language: z.enum(LANGUAGES),
  summary: z.string().min(1).max(280),
});

export type TriageCore = z.infer<typeof triageSchema>;

export type TriageResult = TriageCore & {
  safety_tips: string[];
  /** Which engine produced the result. */
  source: "rules" | "gemini" | "ollama";
};

export const URGENCY_LABEL: Record<number, string> = {
  1: "Low",
  2: "Medium",
  3: "High",
  4: "Critical",
};
