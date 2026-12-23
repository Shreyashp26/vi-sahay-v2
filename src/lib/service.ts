import { randomBytes } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import { haversineKm, nearest } from "./geo";
import { ConflictError, NotFoundError } from "./errors";
import { publish } from "./events";
import { triage as defaultTriage, type TriageResult } from "./triage";

export const STATUSES = ["new", "accepted", "en_route", "resolved"] as const;
export type Status = (typeof STATUSES)[number];

export const createRequestSchema = z.object({
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(20).regex(/^[0-9+\-\s()]*$/, "Phone may contain digits, +, - and spaces only").optional().or(z.literal("")),
  message: z.string().trim().min(5, "Please describe what is happening").max(1000),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type CreateRequestInput = z.infer<typeof createRequestSchema>;

export type Unit = { id: string; name: string; kind: string; city: string; lat: number; lng: number; volunteers: number };

export type HelpRequest = {
  id: string; created_at: string; updated_at: string; name: string; phone: string | null; message: string;
  lat: number; lng: number; disaster_type: string; urgency: number; people_affected: number | null;
  needs: string[]; language: string; summary: string; safety_tips: string[]; triage_source: string;
  unit_id: string; distance_km: number; status: Status;
  /** Other open reports nearby of the same type (filled in by listRequestsForUnit). */
  similar_ids?: string[];
};

type Row = Omit<HelpRequest, "needs" | "safety_tips"> & { needs: string; safety_tips: string };

function toRequest(r: Row): HelpRequest {
  return { ...r, needs: JSON.parse(r.needs), safety_tips: JSON.parse(r.safety_tips) };
}

/** node:sqlite returns null-prototype rows, which React Server Components refuse to pass to client components. */
const plain = <T extends object>(row: T): T => ({ ...row });

const now = () => new Date().toISOString();
/** Random, unguessable id. It is also the citizen's private tracking link. */
const newId = () => randomBytes(9).toString("base64url");

export function listUnits(db: DatabaseSync): Unit[] {
  return (db.prepare("SELECT * FROM units ORDER BY city, name").all() as Unit[]).map(plain);
}

export function getUnit(db: DatabaseSync, id: string): Unit | null {
  const u = db.prepare("SELECT * FROM units WHERE id = ?").get(id) as Unit | undefined;
  return u ? plain(u) : null;
}

export async function createRequest(
  db: DatabaseSync,
  input: CreateRequestInput,
  triage: (text: string) => Promise<TriageResult> = defaultTriage,
): Promise<HelpRequest> {
  const units = listUnits(db);
  const near = nearest({ lat: input.lat, lng: input.lng }, units);
  if (!near) throw new Error("No volunteer units are configured");
  const t = await triage(input.message);
  const id = newId();
  const ts = now();
  db.prepare(
    `INSERT INTO requests (id,created_at,updated_at,name,phone,message,lat,lng,disaster_type,urgency,people_affected,needs,language,summary,safety_tips,triage_source,unit_id,distance_km,status)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'new')`,
  ).run(
    id, ts, ts, input.name, input.phone || null, input.message, input.lat, input.lng,
    t.disaster_type, t.urgency, t.people_affected, JSON.stringify(t.needs), t.language, t.summary,
    JSON.stringify(t.safety_tips), t.source, near.item.id, Math.round(near.km * 10) / 10,
  );
  addMessage(db, id, "system", `Your request was sent to ${near.item.name} (${Math.round(near.km * 10) / 10} km away). A volunteer will reply here.`, false);
  const req = getRequest(db, id)!;
  publish({ type: "request.created", unitId: req.unit_id, requestId: id, urgency: req.urgency, summary: req.summary });
  return req;
}

export function getRequest(db: DatabaseSync, id: string): HelpRequest | null {
  const r = db.prepare("SELECT * FROM requests WHERE id = ?").get(id) as Row | undefined;
  return r ? toRequest(r) : null;
}

export const SIMILAR_KM = 1;
export const SIMILAR_HOURS = 6;

/** Ids of other open requests of the same type, within 1 km and 6 hours. Only flagged, never hidden or merged. */
export function similarIds(target: HelpRequest, all: HelpRequest[]): string[] {
  return all
    .filter(
      (o) =>
        o.id !== target.id &&
        o.status !== "resolved" &&
        o.disaster_type === target.disaster_type &&
        o.disaster_type !== "other" &&
        haversineKm(o, target) <= SIMILAR_KM &&
        Math.abs(new Date(o.created_at).getTime() - new Date(target.created_at).getTime()) <= SIMILAR_HOURS * 3_600_000,
    )
    .map((o) => o.id);
}

/** Open requests first, most urgent first, then oldest first. */
export function listRequestsForUnit(db: DatabaseSync, unitId: string): HelpRequest[] {
  const rows = db
    .prepare(
      `SELECT * FROM requests WHERE unit_id = ?
       ORDER BY (status = 'resolved') ASC, urgency DESC, created_at ASC`,
    )
    .all(unitId) as unknown as Row[];
  const list = rows.map(toRequest);
  return list.map((r) => ({ ...r, similar_ids: r.status === "resolved" ? [] : similarIds(r, list) }));
}

const TRANSITIONS: Record<Status, Status[]> = {
  new: ["accepted", "resolved"],
  accepted: ["en_route", "resolved"],
  en_route: ["resolved"],
  resolved: [],
};

export function updateStatus(db: DatabaseSync, id: string, status: Status): HelpRequest {
  const req = getRequest(db, id);
  if (!req) throw new NotFoundError("Request not found");
  if (!TRANSITIONS[req.status].includes(status)) {
    throw new ConflictError(`Cannot move a request from ${req.status} to ${status}`);
  }
  db.prepare("UPDATE requests SET status = ?, updated_at = ? WHERE id = ?").run(status, now(), id);
  const labels: Record<Status, string> = {
    new: "", accepted: "A volunteer accepted your request.", en_route: "Volunteers are on the way to your location.", resolved: "This request was marked as resolved.",
  };
  addMessage(db, id, "system", labels[status], false);
  publish({ type: "request.updated", unitId: req.unit_id, requestId: id, status });
  return getRequest(db, id)!;
}

export type Message = { id: number; request_id: string; created_at: string; sender: "citizen" | "volunteer" | "system"; body: string };

export function addMessage(db: DatabaseSync, requestId: string, sender: Message["sender"], body: string, notify = true): Message {
  const req = getRequest(db, requestId);
  if (!req) throw new NotFoundError("Request not found");
  const text = body.trim().slice(0, 1000);
  if (!text) throw new Error("Empty message");
  const info = db.prepare("INSERT INTO messages (request_id,created_at,sender,body) VALUES (?,?,?,?)").run(requestId, now(), sender, text);
  const msg = plain(db.prepare("SELECT * FROM messages WHERE id = ?").get(Number(info.lastInsertRowid)) as Message);
  if (notify) publish({ type: "message.created", unitId: req.unit_id, requestId, sender });
  return msg;
}

export function listMessages(db: DatabaseSync, requestId: string, afterId = 0): Message[] {
  return (db.prepare("SELECT * FROM messages WHERE request_id = ? AND id > ? ORDER BY id").all(requestId, afterId) as Message[]).map(plain);
}

export const donationSchema = z.object({
  donor: z.string().trim().min(1).max(80),
  amount_inr: z.number().int().min(10).max(100000),
  cause: z.enum(["relief_kits", "medical_aid", "volunteer_training"]),
  note: z.string().trim().max(200).optional(),
});

/** DEMO ONLY: records a pledge. No payment is processed and no card data is collected. */
export function addDonation(db: DatabaseSync, input: z.infer<typeof donationSchema>) {
  db.prepare("INSERT INTO donations (created_at,donor,amount_inr,cause,note) VALUES (?,?,?,?,?)").run(now(), input.donor, input.amount_inr, input.cause, input.note ?? null);
  return donationTotals(db);
}

export function donationTotals(db: DatabaseSync) {
  const t = db.prepare("SELECT COUNT(*) AS count, COALESCE(SUM(amount_inr),0) AS total FROM donations").get() as { count: number; total: number };
  const byCause = db.prepare("SELECT cause, SUM(amount_inr) AS total FROM donations GROUP BY cause").all() as Array<{ cause: string; total: number }>;
  return { ...t, byCause };
}

export { ConflictError, NotFoundError } from "./errors";
