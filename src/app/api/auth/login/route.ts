import { z } from "zod";
import { cookieHeader, login } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { clientKey, fail, isSecure, json, rateLimited, requireJson } from "@/lib/http";

export async function POST(req: Request) {
  try {
    requireJson(req);
    const body = z.object({ username: z.string().min(1).max(60), password: z.string().min(1).max(200) }).parse(await req.json());
    if (rateLimited(`login:${clientKey(req)}`, 8) || rateLimited(`login-u:${body.username.toLowerCase()}`, 8)) {
      return json({ error: "Too many sign-in attempts. Wait a minute." }, 429);
    }
    const result = await login(getDb(), body.username, body.password);
    if (!result) return json({ error: "Wrong username or password" }, 401);
    const res = json({ user: result.user });
    res.headers.append("set-cookie", cookieHeader(result.token, isSecure(req)));
    return res;
  } catch (e) {
    return fail(e);
  }
}
