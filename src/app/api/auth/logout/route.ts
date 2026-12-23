import { cookieHeader, logout, tokenFromRequest } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { isSecure, json } from "@/lib/http";

export async function POST(req: Request) {
  logout(getDb(), tokenFromRequest(req));
  const res = json({ ok: true });
  res.headers.append("set-cookie", cookieHeader("", isSecure(req), true));
  return res;
}
