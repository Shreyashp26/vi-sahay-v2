import { beforeEach, describe, expect, it } from "vitest";
import { openDb } from "@/lib/db";
import { bus } from "@/lib/events";
import { triageByRules } from "@/lib/triage";
import {
  addDonation, addMessage, ConflictError, createRequest, createRequestSchema, donationSchema, donationTotals,
  getRequest, getUnit, listMessages, listUnits, listRequestsForUnit, NotFoundError, updateStatus,
} from "@/lib/service";

let db: ReturnType<typeof openDb>;
const fakeTriage = async (t: string) => triageByRules(t);
const input = (over = {}) => ({ name: "Asha", message: "Flood water in our house, 4 people on the roof", lat: 19.12, lng: 72.87, ...over });

beforeEach(() => { db = openDb(":memory:"); });

describe("requests", () => {
  it("routes a request in Andheri to the Andheri unit", async () => {
    const r = await createRequest(db, input(), fakeTriage);
    expect(r.unit_id).toBe("u-mum-andheri");
    expect(r.distance_km).toBeLessThan(3);
    expect(r.urgency).toBe(4);
    expect(r.status).toBe("new");
    expect(listMessages(db, r.id)[0].sender).toBe("system");
  });
  it("routes a request in Pune to Pune", async () => {
    const r = await createRequest(db, input({ lat: 18.53, lng: 73.85 }), fakeTriage);
    expect(r.unit_id).toBe("u-pune");
  });
  it("sorts open and urgent requests first", async () => {
    const low = await createRequest(db, input({ message: "Heavy rain, road blocked, nobody is hurt" }), fakeTriage);
    const high = await createRequest(db, input(), fakeTriage);
    expect(listRequestsForUnit(db, "u-mum-andheri").map((r) => r.id)).toEqual([high.id, low.id]);
    updateStatus(db, high.id, "resolved");
    expect(listRequestsForUnit(db, "u-mum-andheri").map((r) => r.id)).toEqual([low.id, high.id]);
  });
  it("stores text safely (quotes and SQL-looking text are just text)", async () => {
    const evil = "Robert'); DROP TABLE requests;-- flood help";
    const r = await createRequest(db, input({ message: evil }), fakeTriage);
    expect(getRequest(db, r.id)?.message).toBe(evil);
    expect(db.prepare("SELECT COUNT(*) AS n FROM requests").get()).toEqual({ n: 1 });
  });
  it("publishes live events to the unit", async () => {
    const seen: string[] = [];
    const h = (e: { type: string }) => seen.push(e.type);
    bus().on("event", h);
    const r = await createRequest(db, input(), fakeTriage);
    updateStatus(db, r.id, "accepted");
    addMessage(db, r.id, "volunteer", "On our way");
    bus().off("event", h);
    expect(seen).toEqual(["request.created", "request.updated", "message.created"]);
  });
});

describe("plain objects", () => {
  it("returns plain objects so Next.js can pass them to client components", async () => {
    const r = await createRequest(db, input(), fakeTriage);
    for (const o of [getUnit(db, "u-pune"), listUnits(db)[0], getRequest(db, r.id), listMessages(db, r.id)[0]]) {
      expect(Object.getPrototypeOf(o)).toBe(Object.prototype);
    }
  });
});

describe("similar reports", () => {
  it("flags nearby same-type reports and ignores far, different-type or resolved ones", async () => {
    const a = await createRequest(db, input(), fakeTriage);
    const b = await createRequest(db, input({ lat: 19.125, lng: 72.87 }), fakeTriage); // about 0.5 km away
    const far = await createRequest(db, input({ lat: 19.15, lng: 72.87 }), fakeTriage); // about 4 km away, still nearest to Andheri
    const fire = await createRequest(db, input({ message: "Fire in the building, 3 people trapped" }), fakeTriage);
    const list = listRequestsForUnit(db, "u-mum-andheri");
    const get = (id: string) => list.find((r) => r.id === id)!;
    expect(get(a.id).similar_ids).toEqual([b.id]);
    expect(get(far.id).similar_ids).toEqual([]);
    expect(get(fire.id).similar_ids).toEqual([]);
    updateStatus(db, b.id, "resolved");
    expect(listRequestsForUnit(db, "u-mum-andheri").find((r) => r.id === a.id)!.similar_ids).toEqual([]);
  });
});

describe("status flow", () => {
  it("allows new → accepted → en_route → resolved and nothing else", async () => {
    const r = await createRequest(db, input(), fakeTriage);
    expect(() => updateStatus(db, r.id, "en_route")).toThrow(ConflictError);
    updateStatus(db, r.id, "accepted");
    updateStatus(db, r.id, "en_route");
    expect(updateStatus(db, r.id, "resolved").status).toBe("resolved");
    expect(() => updateStatus(db, r.id, "accepted")).toThrow(ConflictError);
  });
  it("throws NotFound for unknown ids", () => {
    expect(() => updateStatus(db, "nope", "accepted")).toThrow(NotFoundError);
    expect(() => addMessage(db, "nope", "citizen", "hi")).toThrow(NotFoundError);
  });
});

describe("validation", () => {
  it("rejects bad input", () => {
    expect(createRequestSchema.safeParse({ ...input(), message: "hi" }).success).toBe(false);
    expect(createRequestSchema.safeParse({ ...input(), lat: 120 }).success).toBe(false);
    expect(createRequestSchema.safeParse({ ...input(), phone: "abc" }).success).toBe(false);
    expect(createRequestSchema.safeParse({ ...input(), phone: "+91 98765 43210" }).success).toBe(true);
  });
});

describe("demo donations", () => {
  it("adds up pledges and rejects tiny or huge amounts", () => {
    addDonation(db, { donor: "A", amount_inr: 100, cause: "relief_kits" });
    addDonation(db, { donor: "B", amount_inr: 250, cause: "medical_aid" });
    expect(donationTotals(db)).toMatchObject({ count: 2, total: 350 });
    expect(donationSchema.safeParse({ donor: "A", amount_inr: 1, cause: "relief_kits" }).success).toBe(false);
    expect(donationSchema.safeParse({ donor: "A", amount_inr: 10_000_000, cause: "relief_kits" }).success).toBe(false);
  });
});
