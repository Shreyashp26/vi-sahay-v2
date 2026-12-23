import { describe, expect, it } from "vitest";
import { haversineKm, nearest } from "@/lib/geo";

describe("geo", () => {
  it("measures Mumbai to Pune at roughly 120 km", () => {
    const km = haversineKm({ lat: 19.076, lng: 72.8777 }, { lat: 18.5204, lng: 73.8567 });
    expect(km).toBeGreaterThan(110);
    expect(km).toBeLessThan(125);
  });
  it("is zero for the same point", () => {
    expect(haversineKm({ lat: 1, lng: 2 }, { lat: 1, lng: 2 })).toBeCloseTo(0, 5);
  });
  it("picks the nearest item and returns null for an empty list", () => {
    const items = [{ lat: 10, lng: 10, id: "far" }, { lat: 1, lng: 1, id: "near" }];
    expect(nearest({ lat: 0, lng: 0 }, items)?.item.id).toBe("near");
    expect(nearest({ lat: 0, lng: 0 }, [])).toBeNull();
  });
});
