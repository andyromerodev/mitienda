import assert from "node:assert/strict";
import test from "node:test";
import { resolveEffectivePrice, type PriceListRule } from "./price-list";

const stateList: PriceListRule = {
  id: "list-state",
  nombre: "Estatal",
  tipo: "estatal",
  descuentoPorcentaje: 15,
  cantidadMinima: 5,
  activa: true,
};

test("falls back to base or active sale price when no price list is selected", () => {
  assert.deepEqual(resolveEffectivePrice({ basePrice: 100, salePrice: 85, quantity: 1 }), {
    unitPrice: 85,
    appliedListId: null,
    reason: "base",
  });
  assert.deepEqual(resolveEffectivePrice({ basePrice: 100, quantity: 1 }), {
    unitPrice: 100,
    appliedListId: null,
    reason: "base",
  });
});

test("enforces minimum quantity before applying state or wholesale discount", () => {
  const belowMin = resolveEffectivePrice({ basePrice: 100, quantity: 4, priceList: stateList });
  assert.deepEqual(belowMin, { unitPrice: 100, appliedListId: null, reason: "min_qty_not_met" });

  const atMin = resolveEffectivePrice({ basePrice: 100, quantity: 5, priceList: stateList });
  assert.deepEqual(atMin, { unitPrice: 85, appliedListId: "list-state", reason: "discount" });
});

test("prefers explicit variant override over percentage discount and respects override min quantity", () => {
  const override = { listaPrecioId: "list-state", varianteId: "v1", precio: 78.5, cantidadMinima: 10 };

  const belowOverrideMin = resolveEffectivePrice({
    basePrice: 100,
    quantity: 5,
    priceList: stateList,
    override,
  });
  assert.equal(belowOverrideMin.reason, "min_qty_not_met");
  assert.equal(belowOverrideMin.unitPrice, 100);

  const atOverrideMin = resolveEffectivePrice({
    basePrice: 100,
    quantity: 10,
    priceList: stateList,
    override,
  });
  assert.deepEqual(atOverrideMin, { unitPrice: 78.5, appliedListId: "list-state", reason: "override" });
});

test("ignores inactive price lists", () => {
  const inactive: PriceListRule = { ...stateList, activa: false };
  const res = resolveEffectivePrice({ basePrice: 100, quantity: 10, priceList: inactive });
  assert.deepEqual(res, { unitPrice: 100, appliedListId: null, reason: "base" });
});
