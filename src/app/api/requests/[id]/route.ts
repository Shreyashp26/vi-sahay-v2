import { z } from "zod";
import { getDb } from "@/lib/db";
import { fail, json } from "@/lib/http";
import { getRequest, listMessages, NotFoundError, STATUSES, updateStatus } from "@/lib/service";

export async function GET(_req: Request, ctx: RouteContext<"/api/requests/[id]">) {
  try {
    const { id } = await ctx.params;
    const db = getDb();
    const request = getRequest(db, id);
    if (!request) throw new NotFoundError("Request not found");
    return json({ request, messages: listMessages(db, id) });
  } catch (e) {
    return fail(e);
  }
}

export async function PATCH(req: Request, ctx: RouteContext<"/api/requests/[id]">) {
  try {
    const { id } = await ctx.params;
    const { status } = z.object({ status: z.enum(STATUSES) }).parse(await req.json());
    return json(updateStatus(getDb(), id, status));
  } catch (e) {
    return fail(e);
  }
}
