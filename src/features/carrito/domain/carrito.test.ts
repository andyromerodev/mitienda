import assert from "node:assert/strict";
import { test } from "node:test";
import { agregarLinea, cambiarCantidad, parsearLineas, quitarLinea, topeLinea } from "./carrito";
import { MAX_CANTIDAD_LINEA, MAX_LINEAS_PEDIDO, type LineaCarrito } from "./pedido";

const linea = (varianteId: string, cantidad = 1, extra: Partial<LineaCarrito> = {}): LineaCarrito => ({
  varianteId,
  productoId: "p",
  producto: "Polo",
  variante: null,
  precio: "10.00",
  precioAntes: null,
  foto: null,
  cantidad,
  stock: null,
  ...extra,
});

test("topeLinea uses known stock up to the line maximum", () => {
  assert.equal(topeLinea({ stock: null }), MAX_CANTIDAD_LINEA);
  assert.equal(topeLinea({ stock: 3 }), 3);
  assert.equal(topeLinea({ stock: 5000 }), MAX_CANTIDAD_LINEA);
});

test("agregarLinea appends a new line capped by stock", () => {
  assert.deepEqual(agregarLinea([], linea("a", 5, { stock: 2 })), [linea("a", 2, { stock: 2 })]);
});

test("agregarLinea merges the same variant with the newest data", () => {
  const result = agregarLinea([linea("a", 2), linea("b")], linea("a", 3, { precio: "8.00", stock: 4 }));
  assert.deepEqual(result, [linea("a", 4, { precio: "8.00", stock: 4 }), linea("b")]);
});

test("agregarLinea ignores new lines once the cart is full", () => {
  const llenas = Array.from({ length: MAX_LINEAS_PEDIDO }, (_, i) => linea(String(i)));
  assert.equal(agregarLinea(llenas, linea("extra")), llenas);
  assert.equal(agregarLinea(llenas, linea("0"))[0].cantidad, 2);
});

test("cambiarCantidad keeps the quantity between 1 and the cap", () => {
  const lineas = [linea("a", 2, { stock: 3 }), linea("b")];
  assert.equal(cambiarCantidad(lineas, "a", 0)[0].cantidad, 1);
  assert.equal(cambiarCantidad(lineas, "a", 9)[0].cantidad, 3);
  assert.equal(cambiarCantidad(lineas, "a", 2)[1], lineas[1]);
});

test("quitarLinea removes only that variant", () => {
  assert.deepEqual(quitarLinea([linea("a"), linea("b")], "a"), [linea("b")]);
});

test("parsearLineas keeps valid lines only, up to the maximum", () => {
  for (const raw of [null, "", "{", "{}"]) assert.deepEqual(parsearLineas(raw), []);
  const raw = JSON.stringify([linea("a"), null, { ...linea("b"), cantidad: 0 }, { ...linea("c"), precio: 10 }]);
  assert.deepEqual(parsearLineas(raw), [linea("a")]);
  const muchas = JSON.stringify(Array.from({ length: MAX_LINEAS_PEDIDO + 1 }, (_, i) => linea(String(i))));
  assert.equal(parsearLineas(muchas).length, MAX_LINEAS_PEDIDO);
});

test("parsearLineas returns a stable empty list", () => {
  // useSyncExternalStore needs the same reference between reads.
  assert.equal(parsearLineas(null), parsearLineas("{"));
});
