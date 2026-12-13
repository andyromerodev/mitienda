import assert from "node:assert/strict";
import { test } from "node:test";
import type { CartLine } from "./order";
import { quickAddState } from "./quick-add";

const single = { productId: "p", stock: 3, variantId: "a" };
const line = (variantId: string, quantity: number, productId = "p") => ({ variantId, quantity, productId }) as CartLine;

test("offers to add a single-variant product that is not in the cart", () => {
  assert.deepEqual(quickAddState(single, [line("z", 1, "other")]), { kind: "add" });
});

test("shows the quantity in the cart and whether it can grow", () => {
  assert.deepEqual(quickAddState(single, [line("a", 2)]), { kind: "added", quantity: 2, canIncrease: true });
  assert.deepEqual(quickAddState(single, [line("a", 3)]), { kind: "added", quantity: 3, canIncrease: false });
});

test("sends products with several variants to their page, counting all of them", () => {
  const many = { productId: "p", stock: 9, variantId: null };
  assert.deepEqual(quickAddState(many, []), { kind: "choose", quantity: 0 });
  assert.deepEqual(quickAddState(many, [line("a", 2), line("b", 1)]), { kind: "choose", quantity: 3 });
});

test("reports sold out products that are not in the cart", () => {
  assert.deepEqual(quickAddState({ ...single, stock: 0 }, []), { kind: "soldOut" });
});

test("keeps a sold out product removable when it is already in the cart", () => {
  assert.deepEqual(quickAddState({ ...single, stock: 0 }, [line("a", 1)]), { kind: "added", quantity: 1, canIncrease: false });
});
