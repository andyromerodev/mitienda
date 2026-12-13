import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_ORDER_LINES } from "../domain/order";
import { parseLines, serializeLines } from "./cart-format";

const stored = {
  varianteId: "a",
  productoId: "p",
  producto: "Polo",
  variante: "M",
  precio: "10.00",
  precioAntes: "12.00",
  foto: null,
  cantidad: 2,
  stock: 5,
};

test("reads and writes the previously saved format", () => {
  const [line] = parseLines(JSON.stringify([stored]));
  assert.deepEqual(line, {
    variantId: "a",
    productId: "p",
    product: "Polo",
    variant: "M",
    price: "10.00",
    compareAtPrice: "12.00",
    photo: null,
    quantity: 2,
    stock: 5,
  });
  assert.deepEqual(JSON.parse(serializeLines([line])), [stored]);
});

test("keeps valid lines only, up to the maximum", () => {
  for (const raw of [null, "", "{", "{}"]) assert.deepEqual(parseLines(raw), []);
  const raw = JSON.stringify([stored, null, { ...stored, cantidad: 0 }, { ...stored, precio: 10 }]);
  assert.equal(parseLines(raw).length, 1);
  assert.equal(parseLines(JSON.stringify(Array.from({ length: MAX_ORDER_LINES + 1 }, () => stored))).length, MAX_ORDER_LINES);
});

test("returns a stable empty list", () => {
  // useSyncExternalStore needs the same reference between reads.
  assert.equal(parseLines(null), parseLines("{"));
});
