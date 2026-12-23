import { z } from "zod";
import { getDb } from "@/lib/db";
import { clientKey, fail, json, rateLimited } from "@/lib/http";
import { addMessage, listMessages } from "@/lib/service";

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
    const { id } = await ctx.params;
    if (rateLimited(`msg:${clientKey(req)}`, 30)) return json({ error: "Slow down a little" }, 429);
    const body = z
      .object({ sender: z.enum(["citizen", "volunteer"]), body: z.string().trim().min(1).max(1000) })
      .parse(await req.json());
    return json(addMessage(getDb(), id, body.sender, body.body), 201);
  } catch (e) {
    return fail(e);
  }
}
