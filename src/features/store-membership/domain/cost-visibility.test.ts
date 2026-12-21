import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { projectVariantMovements, redactVariantCost, variantValuesForUpdate, type VariantMovement, type VariantStock } from "./cost-visibility";

const variante: VariantStock = {
  varianteId: "variante-1",
  variante: "Rojo",
  sku: "SKU-1",
  productoId: "producto-1",
  producto: "Polo",
  stock: 7,
  stockMinimo: 2,
  costo: "12.50",
};

const movimientos: VariantMovement[] = [
  {
    id: "mov-1",
    tipo: "entrada",
    cantidad: 10,
    costoUnitario: "12.50",
    nota: "Compra",
    fecha: new Date("2026-12-20T10:00:00Z"),
    usuario: "Ana",
  },
  {
    id: "mov-2",
    tipo: "salida",
    cantidad: -1,
    costoUnitario: null,
    nota: null,
    fecha: new Date("2026-12-20T11:00:00Z"),
    usuario: null,
  },
];

describe("store-membership domain: cost visibility", () => {
  describe("projectVariantMovements", () => {
    it("keeps variante.costo and costoUnitario for dueno", () => {
      const payload = projectVariantMovements("dueno", variante, movimientos);
      assert.equal(payload.variante.costo, "12.50");
      assert.equal(payload.movimientos[0].costoUnitario, "12.50");
      assert.equal(payload.movimientos[1].costoUnitario, null);
    });

    for (const role of ["empleado", "cajero", "almacen"] as const) {
      it(`omits cost fields for ${role} without dropping other fields`, () => {
        const payload = projectVariantMovements(role, variante, movimientos);
        assert.equal("costo" in payload.variante, false);
        for (const movimiento of payload.movimientos) {
          assert.equal("costoUnitario" in movimiento, false);
        }
        assert.deepEqual(payload.variante, {
          varianteId: "variante-1",
          variante: "Rojo",
          sku: "SKU-1",
          productoId: "producto-1",
          producto: "Polo",
          stock: 7,
          stockMinimo: 2,
        });
        assert.deepEqual(payload.movimientos, [
          {
            id: "mov-1",
            tipo: "entrada",
            cantidad: 10,
            nota: "Compra",
            fecha: new Date("2026-12-20T10:00:00Z"),
            usuario: "Ana",
          },
          {
            id: "mov-2",
            tipo: "salida",
            cantidad: -1,
            nota: null,
            fecha: new Date("2026-12-20T11:00:00Z"),
            usuario: null,
          },
        ]);
      });
    }
  });

  describe("variantValuesForUpdate", () => {
    const values = {
      nombre: "Rojo",
      precio: "29.90",
      costo: "12.50",
      stockMinimo: 2,
    };

    it("keeps costo for dueno", () => {
      assert.deepEqual(variantValuesForUpdate("dueno", values), values);
    });

    for (const role of ["empleado", "cajero", "almacen"] as const) {
      it(`omits costo for ${role} so updates preserve the stored value`, () => {
        const result = variantValuesForUpdate(role, { ...values, costo: "99.00" });
        assert.equal("costo" in result, false);
        assert.deepEqual(result, {
          nombre: "Rojo",
          precio: "29.90",
          stockMinimo: 2,
        });
      });
    }
  });

  describe("redactVariantCost", () => {
    const productVariant = {
      id: "variante-1",
      nombre: "Rojo",
      precio: "29.90",
      costo: "12.50",
      stock: 7,
    };

    it("keeps costo for dueno", () => {
      const result = redactVariantCost("dueno", productVariant);
      assert.deepEqual(result, productVariant);
    });

    for (const role of ["empleado", "cajero", "almacen"] as const) {
      it(`omits costo for ${role} without dropping other fields`, () => {
        const result = redactVariantCost(role, productVariant);
        assert.equal("costo" in result, false);
        assert.deepEqual(result, {
          id: "variante-1",
          nombre: "Rojo",
          precio: "29.90",
          stock: 7,
        });
      });
    }
  });
});
