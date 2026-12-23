import { z } from "zod";
import { ask } from "@/lib/assistant";
import { clientKey, fail, json, rateLimited, requireJson } from "@/lib/http";
import { DISASTER_TYPES } from "@/lib/triage/schema";

export async function POST(req: Request) {
  try {
    requireJson(req);
    if (rateLimited(`ask:${clientKey(req)}`, 12)) return json({ error: "Please wait a minute before asking again." }, 429);
    const body = z.object({ question: z.string().trim().min(3).max(500), type: z.enum(DISASTER_TYPES).optional() }).parse(await req.json());
    return json(await ask(body.question, { type: body.type }));
  } catch (e) {
    return fail(e);
  }
}
