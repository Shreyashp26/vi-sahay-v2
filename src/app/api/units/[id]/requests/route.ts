import { getDb } from "@/lib/db";
import { fail, json } from "@/lib/http";
import { getUnit, listRequestsForUnit, NotFoundError } from "@/lib/service";

export async function GET(_req: Request, ctx: RouteContext<"/api/units/[id]/requests">) {
  try {
    const { id } = await ctx.params;
    const db = getDb();
    const unit = getUnit(db, id);
    if (!unit) throw new NotFoundError("Unit not found");
    return json({ unit, requests: listRequestsForUnit(db, id) });
  } catch (e) {
    return fail(e);
  }
}
