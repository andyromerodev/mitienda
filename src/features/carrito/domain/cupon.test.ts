import assert from "node:assert/strict";
import { test } from "node:test";
import { calcularDescuento, estadoCupon, normalizarCodigo } from "./cupon";

const AHORA = new Date("2026-06-01T00:00:00Z");
const ANTES = new Date("2026-05-01T00:00:00Z");
const DESPUES = new Date("2026-07-01T00:00:00Z");
const base = { activo: true, desde: null, hasta: null, maxUsos: null };

test("normalizarCodigo strips accents, spaces and symbols", () => {
  assert.equal(normalizarCodigo("verano 10"), "VERANO10");
  assert.equal(normalizarCodigo("Niño-5%"), "NINO-5");
});

test("calcularDescuento rounds to cents and never exceeds the subtotal", () => {
  assert.equal(calcularDescuento({ tipo: "porcentaje", valor: "10" }, 33.35), 3.34);
  assert.equal(calcularDescuento({ tipo: "porcentaje", valor: "150" }, 40), 40);
  assert.equal(calcularDescuento({ tipo: "monto", valor: "5.00" }, 20), 5);
  assert.equal(calcularDescuento({ tipo: "monto", valor: "50.00" }, 20), 20);
  assert.equal(calcularDescuento({ tipo: "monto", valor: "-5" }, 20), 0);
});

test("estadoCupon reports the first blocking state", () => {
  assert.equal(estadoCupon(base, 0, AHORA), "activo");
  assert.equal(estadoCupon({ ...base, activo: false, hasta: ANTES }, 0, AHORA), "pausado");
  assert.equal(estadoCupon({ ...base, hasta: AHORA, maxUsos: 1 }, 1, AHORA), "vencido");
  assert.equal(estadoCupon({ ...base, maxUsos: 2, desde: DESPUES }, 2, AHORA), "agotado");
  assert.equal(estadoCupon({ ...base, desde: DESPUES }, 0, AHORA), "programado");
});
