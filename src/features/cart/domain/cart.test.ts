import assert from "node:assert/strict";
import { test } from "node:test";
import { addLine, changeQuantity, lineCap, removeLine } from "./cart";
import { MAX_LINE_QUANTITY, MAX_ORDER_LINES, type CartLine } from "./order";

const line = (variantId: string, quantity = 1, extra: Partial<CartLine> = {}): CartLine => ({
  variantId,
  productId: "p",
  product: "Polo",
  variant: null,
  price: "10.00",
  compareAtPrice: null,
  photo: null,
  quantity,
  stock: null,
  ...extra,
});

test("lineCap uses the known stock up to the line maximum", () => {
  assert.equal(lineCap({ stock: null }), MAX_LINE_QUANTITY);
  assert.equal(lineCap({ stock: 3 }), 3);
  assert.equal(lineCap({ stock: 5000 }), MAX_LINE_QUANTITY);
});

test("addLine appends a new line capped by stock", () => {
  assert.deepEqual(addLine([], line("a", 5, { stock: 2 })), [line("a", 2, { stock: 2 })]);
});

test("addLine merges the same variant with the newest data", () => {
  const result = addLine([line("a", 2), line("b")], line("a", 3, { price: "8.00", stock: 4 }));
  assert.deepEqual(result, [line("a", 4, { price: "8.00", stock: 4 }), line("b")]);
});

test("addLine ignores new lines once the cart is full", () => {
  const full = Array.from({ length: MAX_ORDER_LINES }, (_, i) => line(String(i)));
  assert.equal(addLine(full, line("extra")), full);
  assert.equal(addLine(full, line("0"))[0].quantity, 2);
});

test("changeQuantity keeps the quantity between 1 and the cap", () => {
  const lines = [line("a", 2, { stock: 3 }), line("b")];
  assert.equal(changeQuantity(lines, "a", 0)[0].quantity, 1);
  assert.equal(changeQuantity(lines, "a", 9)[0].quantity, 3);
  assert.equal(changeQuantity(lines, "a", 2)[1], lines[1]);
});

test("removeLine removes only that variant", () => {
  assert.deepEqual(removeLine([line("a"), line("b")], "a"), [line("b")]);
});
