import assert from "node:assert/strict";
import { test } from "node:test";
import { currentPrice, lineDescription, linesTotal, subtractDiscount, variantName } from "./order";

const NOW = new Date("2026-06-01T00:00:00Z");

test("currentPrice applies a lower, unexpired offer", () => {
  const offered = { price: "80.00", compareAtPrice: "100.00" };
  assert.deepEqual(currentPrice("100.00", "80.00", null, NOW), offered);
  assert.deepEqual(currentPrice("100.00", "80.00", "2026-06-02T00:00:00Z", NOW), offered);
});

test("currentPrice ignores expired, empty, zero or non-lower offers", () => {
  const regular = { price: "100.00", compareAtPrice: null };
  assert.deepEqual(currentPrice("100.00", "80.00", NOW, NOW), regular);
  for (const offer of [null, undefined, "", "0", "100.00", "120.00"]) {
    assert.deepEqual(currentPrice("100.00", offer, null, NOW), regular);
  }
});

test("money math works in cents", () => {
  assert.equal(linesTotal([{ price: "0.10", quantity: 3 }, { price: "0.20", quantity: 1 }]), 0.5);
  assert.equal(linesTotal([]), 0);
  assert.equal(subtractDiscount(0.3, 0.1), 0.2);
});

test("variant names hide the default one", () => {
  assert.equal(variantName("Única"), null);
  assert.equal(variantName("  "), null);
  assert.equal(variantName("M"), "M");
  assert.equal(lineDescription("Polo", "M"), "Polo (M)");
  assert.equal(lineDescription("Polo", null), "Polo");
});
