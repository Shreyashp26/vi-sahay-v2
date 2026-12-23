import { z } from "zod";
import { requireUnit } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { clientKey, fail, json, rateLimited, requireJson } from "@/lib/http";
import { addMessage, getRequest, listMessages, NotFoundError } from "@/lib/service";

export async function GET(req: Request, ctx: RouteContext<"/api/requests/[id]/messages">) {
  try {
    const { id } = await ctx.params;
    const after = Number(new URL(req.url).searchParams.get("after") ?? 0) || 0;
    return json({ messages: listMessages(getDb(), id, after) });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request, ctx: RouteContext<"/api/requests/[id]/messages">) {
  try {
    requireJson(req);
    const { id } = await ctx.params;
    if (rateLimited(`msg:${clientKey(req)}`, 30)) return json({ error: "Slow down a little" }, 429);
    const body = z
      .object({ sender: z.enum(["citizen", "volunteer"]), body: z.string().trim().min(1).max(1000) })
      .parse(await req.json());
    const db = getDb();
    if (body.sender === "volunteer") {
      const existing = getRequest(db, id);
      if (!existing) throw new NotFoundError("Request not found");
      requireUnit(db, req, existing.unit_id);
    }
    return json(addMessage(db, id, body.sender, body.body), 201);
  } catch (e) {
    return fail(e);
  }
}
