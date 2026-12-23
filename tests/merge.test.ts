import { describe, expect, it } from "vitest";
import { mergeById } from "@/lib/merge";

describe("mergeById", () => {
  it("adds new items and ignores ones it already has", () => {
    const a = [{ id: 1 }, { id: 2 }];
    expect(mergeById(a, [{ id: 2 }, { id: 3 }]).map((x) => x.id)).toEqual([1, 2, 3]);
  });
  it("returns the same array when nothing is new, so React does not re-render", () => {
    const a = [{ id: 1 }];
    expect(mergeById(a, [{ id: 1 }])).toBe(a);
  });
  it("handles two overlapping fetches of the same first message", () => {
    let list: Array<{ id: number }> = [];
    list = mergeById(list, [{ id: 1 }]);
    list = mergeById(list, [{ id: 1 }, { id: 2 }]);
    expect(list.map((x) => x.id)).toEqual([1, 2]);
  });
});
