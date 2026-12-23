import { z } from "zod";
import { requireUnit } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { fail, json, requireJson } from "@/lib/http";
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
    requireJson(req);
    const { id } = await ctx.params;
    const db = getDb();
    const existing = getRequest(db, id);
    if (!existing) throw new NotFoundError("Request not found");
    requireUnit(db, req, existing.unit_id);
    const { status } = z.object({ status: z.enum(STATUSES) }).parse(await req.json());
    return json(updateStatus(db, id, status));
  } catch (e) {
    return fail(e);
  }
}
