import { ZodError } from "zod";
import { ConflictError, NotFoundError } from "./service";

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "cache-control": "no-store" } });
}

export function fail(err: unknown) {
  if (err instanceof ZodError) {
    return json({ error: err.issues.map((i) => i.message).join("; ") }, 400);
  }
  if (err instanceof NotFoundError) return json({ error: err.message }, 404);
  if (err instanceof ConflictError) return json({ error: err.message }, 409);
  if (err instanceof SyntaxError) return json({ error: "Invalid JSON body" }, 400);
  console.error(err);
  return json({ error: "Something went wrong" }, 500);
}

const hits = new Map<string, number[]>();

/** Tiny in-memory limiter: max `limit` calls per `windowMs` per key. */
export function rateLimited(key: string, limit = 6, windowMs = 60_000): boolean {
  const t = Date.now();
  const arr = (hits.get(key) ?? []).filter((x) => t - x < windowMs);
  if (arr.length >= limit) {
    hits.set(key, arr);
    return true;
  }
  arr.push(t);
  hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
  return false;
}

export function clientKey(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}
