import { getFeed } from "@/lib/feed";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  return json(await getFeed());
}
