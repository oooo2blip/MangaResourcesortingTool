import { describe, it, expect } from "vitest";
import { diffObjects, type SnapshotParams } from "@/lib/history/snapshot";

describe("diffObjects", () => {
  it("detects changed fields", () => {
    const old = { title: "Old Title", status: "ONGOING", pageCount: 10 };
    const newObj = { title: "New Title", status: "ONGOING", pageCount: 15 };

    const changes = diffObjects(old, newObj);

    expect(changes.title).toEqual({ old: "Old Title", new: "New Title" });
    expect(changes.pageCount).toEqual({ old: 10, new: 15 });
    expect(changes.status).toBeUndefined();
  });

  it("returns empty object when no changes", () => {
    const obj = { a: 1, b: "hello", c: [1, 2, 3] };
    const changes = diffObjects(obj, { ...obj });
    expect(Object.keys(changes)).toHaveLength(0);
  });

  it("detects array changes", () => {
    const old = { tags: ["a", "b"] };
    const newObj = { tags: ["a", "b", "c"] };

    const changes = diffObjects(old, newObj);
    expect(changes.tags).toEqual({ old: ["a", "b"], new: ["a", "b", "c"] });
  });

  it("detects null to value changes", () => {
    const old = { description: null };
    const newObj = { description: "hello" };

    const changes = diffObjects(old, newObj);
    expect(changes.description).toEqual({ old: null, new: "hello" });
  });

  it("detects value to null changes", () => {
    const old = { description: "hello" };
    const newObj = { description: null };

    const changes = diffObjects(old, newObj);
    expect(changes.description).toEqual({ old: "hello", new: null });
  });

  it("respects fields parameter", () => {
    const old = { a: 1, b: 2, c: 3 };
    const newObj = { a: 10, b: 20, c: 30 };

    const changes = diffObjects(old, newObj, ["a", "c"]);
    expect(Object.keys(changes)).toHaveLength(2);
    expect(changes.a).toEqual({ old: 1, new: 10 });
    expect(changes.c).toEqual({ old: 3, new: 30 });
    expect(changes.b).toBeUndefined();
  });

  it("handles nested objects", () => {
    const old = { meta: { x: 1, y: 2 } };
    const newObj = { meta: { x: 1, y: 3 } };

    const changes = diffObjects(old, newObj);
    expect(changes.meta).toEqual({
      old: { x: 1, y: 2 },
      new: { x: 1, y: 3 },
    });
  });

  it("handles undefined fields in new object", () => {
    const old = { a: 1, b: 2 };
    const newObj = { a: 1 };

    const changes = diffObjects(old, newObj as Record<string, unknown>);
    // Only keys from newObj are compared
    expect(changes.a).toBeUndefined();
  });
});
