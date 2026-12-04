import assert from "node:assert/strict";
import { test } from "node:test";
import { descripcionLinea, nombreVariante, precioVigente, totalLineas } from "./pedido";

const AHORA = new Date("2026-06-01T00:00:00Z");

test("precioVigente applies a lower, unexpired offer", () => {
  assert.deepEqual(precioVigente("100.00", "80.00", null, AHORA), { precio: "80.00", antes: "100.00" });
  assert.deepEqual(precioVigente("100.00", "80.00", "2026-06-02T00:00:00Z", AHORA), { precio: "80.00", antes: "100.00" });
});

test("precioVigente ignores expired, empty, zero or non-lower offers", () => {
  const normal = { precio: "100.00", antes: null };
  assert.deepEqual(precioVigente("100.00", "80.00", AHORA, AHORA), normal);
  for (const oferta of [null, undefined, "", "0", "100.00", "120.00"]) {
    assert.deepEqual(precioVigente("100.00", oferta, null, AHORA), normal);
  }
});

test("totalLineas sums in cents", () => {
  assert.equal(totalLineas([{ precio: "0.10", cantidad: 3 }, { precio: "0.20", cantidad: 1 }]), 0.5);
  assert.equal(totalLineas([]), 0);
});

test("variant names hide the default one", () => {
  assert.equal(nombreVariante("Única"), null);
  assert.equal(nombreVariante("  "), null);
  assert.equal(nombreVariante("M"), "M");
  assert.equal(descripcionLinea("Polo", "M"), "Polo (M)");
  assert.equal(descripcionLinea("Polo", null), "Polo");
});
