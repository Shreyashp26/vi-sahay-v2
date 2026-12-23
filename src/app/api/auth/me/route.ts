import { sessionUser, tokenFromRequest } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { json } from "@/lib/http";

export async function GET(req: Request) {
  const user = sessionUser(getDb(), tokenFromRequest(req));
  return user ? json({ user }) : json({ error: "Not signed in" }, 401);
}
