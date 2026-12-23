import { getDb } from "@/lib/db";
import { json } from "@/lib/http";
import { listUnits } from "@/lib/service";

export async function GET() {
  return json({ units: listUnits(getDb()) });
}
