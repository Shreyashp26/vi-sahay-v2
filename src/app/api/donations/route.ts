import { getDb } from "@/lib/db";
import { clientKey, fail, json, rateLimited, requireJson } from "@/lib/http";
import { addDonation, donationSchema, donationTotals } from "@/lib/service";

export async function GET() {
  return json(donationTotals(getDb()));
}

/** DEMO: records a pledge only. No money moves and no card details are accepted. */
export async function POST(req: Request) {
  try {
    requireJson(req);
    if (rateLimited(`don:${clientKey(req)}`, 10)) return json({ error: "Too many requests" }, 429);
    const input = donationSchema.parse(await req.json());
    return json({ demo: true, ...addDonation(getDb(), input) }, 201);
  } catch (e) {
    return fail(e);
  }
}
