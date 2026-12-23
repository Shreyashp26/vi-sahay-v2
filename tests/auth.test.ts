import { beforeAll, describe, expect, it } from "vitest";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { GET as me } from "@/app/api/auth/me/route";
import { GET as unitRequests } from "@/app/api/units/[id]/requests/route";
import { PATCH as patchRequest } from "@/app/api/requests/[id]/route";
import { GET as getMessages, POST as postMessage } from "@/app/api/requests/[id]/messages/route";
import { GET as events } from "@/app/api/events/route";
import { POST as createReq } from "@/app/api/requests/route";
import { createUser, hashPassword, login as doLogin, sessionUser, verifyPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";

const PW = "correct horse battery";
const J = { "content-type": "application/json" };
const post = (url: string, body: unknown, headers: Record<string, string> = {}) => new Request(`http://t${url}`, { method: "POST", headers: { ...J, ...headers }, body: JSON.stringify(body) });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) }) as never;
const cookieOf = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

let andheri = "";
let pune = "";
let reqId = "";

beforeAll(async () => {
  const db = getDb();
  await createUser(db, { username: "asha", password: PW, unit_id: "u-mum-andheri" });
  await createUser(db, { username: "ravi", password: PW, unit_id: "u-pune" });
  andheri = cookieOf(await login(post("/api/auth/login", { username: "asha", password: PW })));
  pune = cookieOf(await login(post("/api/auth/login", { username: "RAVI", password: PW })));
  const created = await createReq(post("/api/requests", { name: "Citizen", message: "Flood water in our house, 4 people on the roof", lat: 19.12, lng: 72.87 }, { "x-forwarded-for": "9.9.9.9" }));
  reqId = ((await created.json()) as { id: string }).id;
});

describe("passwords and sessions", () => {
  it("hashes with a random salt and verifies", async () => {
    const a = await hashPassword(PW), b = await hashPassword(PW);
    expect(a).not.toBe(b);
    expect(a).not.toContain(PW);
    expect(await verifyPassword(PW, a)).toBe(true);
    expect(await verifyPassword("wrong", a)).toBe(false);
  });
  it("rejects weak passwords, bad usernames and unknown units", async () => {
    const db = getDb();
    await expect(createUser(db, { username: "x1", password: PW, unit_id: "u-pune" })).rejects.toThrow(/Username/);
    await expect(createUser(db, { username: "okname", password: "short", unit_id: "u-pune" })).rejects.toThrow(/Password/);
    await expect(createUser(db, { username: "okname", password: PW, unit_id: "nope" })).rejects.toThrow(/unit/);
  });
  it("stores only a hash of the session token", async () => {
    const r = await doLogin(getDb(), "asha", PW);
    const rows = getDb().prepare("SELECT token_hash FROM sessions").all() as Array<{ token_hash: string }>;
    expect(rows.some((x) => x.token_hash === r!.token)).toBe(false);
    expect(sessionUser(getDb(), r!.token)?.username).toBe("asha");
  });
  it("expires old sessions", async () => {
    const r = await doLogin(getDb(), "asha", PW);
    getDb().prepare("UPDATE sessions SET expires_at = ? WHERE rowid = (SELECT MAX(rowid) FROM sessions)").run(new Date(Date.now() - 1000).toISOString());
    expect(sessionUser(getDb(), r!.token)).toBeNull();
  });
});

describe("login route", () => {
  it("sets an HttpOnly SameSite cookie on success", async () => {
    const res = await login(post("/api/auth/login", { username: "asha", password: PW }));
    expect(res.status).toBe(200);
    const c = res.headers.get("set-cookie")!;
    expect(c).toMatch(/HttpOnly/);
    expect(c).toMatch(/SameSite=Lax/);
    expect(c).not.toMatch(/Secure/);
    const https = await login(post("/api/auth/login", { username: "asha", password: PW }, { "x-forwarded-proto": "https" }));
    expect(https.headers.get("set-cookie")).toMatch(/Secure/);
  });
  it("gives the same answer for a wrong password and an unknown user", async () => {
    const a = await login(post("/api/auth/login", { username: "asha", password: "nope nope nope" }, { "x-forwarded-for": "1.1.1.1" }));
    const b = await login(post("/api/auth/login", { username: "ghost", password: "nope nope nope" }, { "x-forwarded-for": "1.1.1.2" }));
    expect(a.status).toBe(401);
    expect(await a.json()).toEqual(await b.json());
  });
  it("refuses non-JSON bodies and rate-limits repeated attempts", async () => {
    const bad = await login(new Request("http://t/api/auth/login", { method: "POST", headers: { "content-type": "text/plain" }, body: "x" }));
    expect(bad.status).toBe(400);
    let last = 0;
    for (let i = 0; i < 12; i++) last = (await login(post("/api/auth/login", { username: "asha", password: "bad bad bad" }, { "x-forwarded-for": "7.7.7.7" }))).status;
    expect(last).toBe(429);
  });
  it("me and logout work with the cookie", async () => {
    expect((await me(new Request("http://t/api/auth/me", { headers: { cookie: andheri } }))).status).toBe(200);
    expect((await me(new Request("http://t/api/auth/me"))).status).toBe(401);
    const c = cookieOf(await login(post("/api/auth/login", { username: "asha", password: PW })));
    const out = await logout(new Request("http://t/api/auth/logout", { method: "POST", headers: { cookie: c } }));
    expect(out.headers.get("set-cookie")).toMatch(/Max-Age=0/);
    expect((await me(new Request("http://t/api/auth/me", { headers: { cookie: c } }))).status).toBe(401);
  });
});

describe("unit scoping", () => {
  const get = (url: string, cookie?: string) => new Request(`http://t${url}`, { headers: cookie ? { cookie } : {} });

  it("hides a unit's requests from anonymous users and other units", async () => {
    const url = "/api/units/u-mum-andheri/requests";
    expect((await unitRequests(get(url), ctx("u-mum-andheri"))).status).toBe(401);
    expect((await unitRequests(get(url, pune), ctx("u-mum-andheri"))).status).toBe(403);
    const ok = await unitRequests(get(url, andheri), ctx("u-mum-andheri"));
    expect(ok.status).toBe(200);
    expect(((await ok.json()) as { requests: unknown[] }).requests.length).toBe(1);
  });
  it("only the owning unit can change status or reply as a volunteer", async () => {
    const patch = (cookie?: string) => patchRequest(new Request("http://t/x", { method: "PATCH", headers: { ...J, ...(cookie ? { cookie } : {}) }, body: JSON.stringify({ status: "accepted" }) }), ctx(reqId));
    expect((await patch()).status).toBe(401);
    expect((await patch(pune)).status).toBe(403);
    const msg = (cookie?: string) => postMessage(post("/x", { sender: "volunteer", body: "coming" }, cookie ? { cookie } : {}), ctx(reqId));
    expect((await msg()).status).toBe(401);
    expect((await msg(pune)).status).toBe(403);
    expect((await patch(andheri)).status).toBe(200);
    expect((await msg(andheri)).status).toBe(201);
  });
  it("citizens can still read and write their own chat without signing in", async () => {
    const res = await postMessage(post("/x", { sender: "citizen", body: "thank you" }, { "x-forwarded-for": "3.3.3.3" }), ctx(reqId));
    expect(res.status).toBe(201);
    expect((await getMessages(get("/x"), ctx(reqId))).status).toBe(200);
  });
  it("the unit live stream needs the right sign-in", async () => {
    expect((await events(get("/api/events?unit=u-mum-andheri"))).status).toBe(401);
    expect((await events(get("/api/events?unit=u-mum-andheri", pune))).status).toBe(403);
  });
});
