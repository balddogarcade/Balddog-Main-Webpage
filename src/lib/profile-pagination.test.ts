import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { paginateItems } from "./profile-pagination.ts";

describe("paginateItems", () => {
  const list = Array.from({ length: 14 }, (_, i) => i + 1);

  it("slices 6 items per page accurately", () => {
    const p1 = paginateItems(list, 1, 6);
    assert.deepEqual(p1.items, [1, 2, 3, 4, 5, 6]);
    assert.equal(p1.page, 1);
    assert.equal(p1.totalPages, 3);
    assert.equal(p1.hasPrev, false);
    assert.equal(p1.hasNext, true);

    const p2 = paginateItems(list, 2, 6);
    assert.deepEqual(p2.items, [7, 8, 9, 10, 11, 12]);
    assert.equal(p2.hasPrev, true);
    assert.equal(p2.hasNext, true);

    const p3 = paginateItems(list, 3, 6);
    assert.deepEqual(p3.items, [13, 14]);
    assert.equal(p3.hasPrev, true);
    assert.equal(p3.hasNext, false);
  });

  it("clamps out-of-range page numbers and handles empty arrays", () => {
    assert.equal(paginateItems(list, 0, 6).page, 1);
    assert.equal(paginateItems(list, 99, 6).page, 3);

    const empty = paginateItems([], 1, 6);
    assert.deepEqual(empty.items, []);
    assert.equal(empty.totalPages, 1);
    assert.equal(empty.hasPrev, false);
    assert.equal(empty.hasNext, false);
  });
});
