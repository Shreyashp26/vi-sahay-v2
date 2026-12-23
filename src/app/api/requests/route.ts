import { getDb } from "@/lib/db";
import { clientKey, fail, json, rateLimited, requireJson } from "@/lib/http";
import { createRequest, createRequestSchema } from "@/lib/service";

export async function POST(req: Request) {
  try {
    requireJson(req);
    if (rateLimited(`req:${clientKey(req)}`)) return json({ error: "Too many requests. Please wait a minute, and call 112 if life is in danger." }, 429);
    const input = createRequestSchema.parse(await req.json());
    const created = await createRequest(getDb(), input);
    return json(created, 201);
  } catch (e) {
    return fail(e);
  }
}
