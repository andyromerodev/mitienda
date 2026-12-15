import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeCartLines, nextQuantity } from "./client-cart";

test("nextQuantity starts at one and stops at the cap", () => {
  assert.equal(nextQuantity(0, 1), 1);
  assert.equal(nextQuantity(2, 3), 5);
  assert.equal(nextQuantity(998, 5), 999);
});

test("mergeCartLines keeps local copy when newer or equal and server copy when server is newer", () => {
  const merged = mergeCartLines(
    [
      { productId: "p1", quantity: 3, updatedAt: 2000 },
      { productId: "p2", quantity: 1, updatedAt: 1000 },
      { productId: "p3", quantity: 2, updatedAt: 1500 },
    ],
    [
      { productId: "p1", quantity: 1, updatedAt: 1000 },
      { productId: "p2", quantity: 4, updatedAt: 3000 },
      { productId: "p4", quantity: 5, updatedAt: 500 },
    ],
  );
  assert.deepEqual(merged, [
    { productId: "p2", quantity: 4, updatedAt: 3000 },
    { productId: "p1", quantity: 3, updatedAt: 2000 },
    { productId: "p3", quantity: 2, updatedAt: 1500 },
    { productId: "p4", quantity: 5, updatedAt: 500 },
  ]);
});
