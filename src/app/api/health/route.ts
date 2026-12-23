import { getDb } from "@/lib/db";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Liveness and database check for the host's health probe. */
export async function GET() {
  try {
    getDb().prepare("SELECT 1").get();
    return json({ ok: true });
  } catch {
    return json({ ok: false }, 503);
  }
}
