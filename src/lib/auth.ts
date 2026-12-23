import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { promisify } from "node:util";
import { ForbiddenError, UnauthorizedError } from "./errors";

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number, opts: { N: number; r: number; p: number }) => Promise<Buffer>;

export const COOKIE = "vs_session";
export const SESSION_HOURS = 12;
const PARAMS = { N: 16384, r: 8, p: 1 };

export type SessionUser = { id: number; username: string; unit_id: string };

/** Password hash string: scrypt$N$salt$hash (base64). Passwords are never stored or logged. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 32, PARAMS);
  return `scrypt$${PARAMS.N}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, n, salt, hash] = stored.split("$");
  if (alg !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const actual = await scryptAsync(password, Buffer.from(salt, "base64"), expected.length, { ...PARAMS, N: Number(n) || PARAMS.N });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

let dummy: Promise<string> | null = null;

export async function createUser(db: DatabaseSync, input: { username: string; password: string; unit_id: string }): Promise<SessionUser> {
  const username = input.username.trim();
  if (!/^[a-zA-Z0-9._-]{3,40}$/.test(username)) throw new Error("Username must be 3 to 40 letters, digits, dot, dash or underscore");
  if (input.password.length < 10) throw new Error("Password must be at least 10 characters");
  const unit = db.prepare("SELECT id FROM units WHERE id = ?").get(input.unit_id);
  if (!unit) throw new Error(`Unknown unit: ${input.unit_id}`);
  const hash = await hashPassword(input.password);
  const info = db.prepare("INSERT INTO users (username,password_hash,unit_id,created_at) VALUES (?,?,?,?)").run(username, hash, input.unit_id, new Date().toISOString());
  return { id: Number(info.lastInsertRowid), username, unit_id: input.unit_id };
}

const sha = (t: string) => createHash("sha256").update(t).digest("hex");

/** Returns a new session token, or null for a wrong username or password. Same work either way, to hide which one was wrong. */
export async function login(db: DatabaseSync, username: string, password: string): Promise<{ token: string; user: SessionUser } | null> {
  const row = db.prepare("SELECT id, username, unit_id, password_hash FROM users WHERE username = ?").get(username.trim()) as { id: number; username: string; unit_id: string; password_hash: string } | undefined;
  dummy ??= hashPassword("not-a-real-password");
  const ok = await verifyPassword(password, row?.password_hash ?? (await dummy));
  if (!row || !ok) return null;
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(new Date(now).toISOString());
  db.prepare("INSERT INTO sessions (token_hash,user_id,created_at,expires_at) VALUES (?,?,?,?)").run(sha(token), row.id, new Date(now).toISOString(), new Date(now + SESSION_HOURS * 3_600_000).toISOString());
  return { token, user: { id: row.id, username: row.username, unit_id: row.unit_id } };
}

export function sessionUser(db: DatabaseSync, token: string | null | undefined): SessionUser | null {
  if (!token) return null;
  const r = db
    .prepare("SELECT u.id, u.username, u.unit_id FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?")
    .get(sha(token), new Date().toISOString()) as SessionUser | undefined;
  return r ? { ...r } : null;
}

export function logout(db: DatabaseSync, token: string | null | undefined) {
  if (token) db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha(token));
}

export function tokenFromRequest(req: Request): string | null {
  const m = (req.headers.get("cookie") ?? "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

export function requireUser(db: DatabaseSync, req: Request): SessionUser {
  const u = sessionUser(db, tokenFromRequest(req));
  if (!u) throw new UnauthorizedError("Please sign in");
  return u;
}

/** The signed-in volunteer must belong to this unit. */
export function requireUnit(db: DatabaseSync, req: Request, unitId: string): SessionUser {
  const u = requireUser(db, req);
  if (u.unit_id !== unitId) throw new ForbiddenError("This request belongs to another unit");
  return u;
}

export function cookieHeader(token: string, secure: boolean, clear = false): string {
  const parts = [`${COOKIE}=${clear ? "" : encodeURIComponent(token)}`, "Path=/", "HttpOnly", "SameSite=Lax", clear ? "Max-Age=0" : `Max-Age=${SESSION_HOURS * 3600}`];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}
