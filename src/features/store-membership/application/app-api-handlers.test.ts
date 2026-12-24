import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createProductoGet,
  createResumenGet,
  createTiendasGet,
  createVariantMovementsGet,
  type MemberStoreRow,
  type ResumenData,
  type VariantMovementsData,
} from "./app-api-handlers";
import type { StoreRole } from "@/lib/rbac";

const SLUG = "bodega-sol";
const TIENDA_ID = "tienda-1";
const PRODUCTO_ID = "11111111-1111-1111-1111-111111111111";
const VARIANTE_ID = "22222222-2222-2222-2222-222222222222";

const expectedPermissions: Record<StoreRole, Record<string, boolean>> = {
  dueno: { caja: true, pedidos: true, catalogo: true, inventario: true, finanzas: true },
  empleado: { caja: true, pedidos: true, catalogo: true, inventario: true, finanzas: false },
  cajero: { caja: true, pedidos: true, catalogo: false, inventario: false, finanzas: false },
  almacen: { caja: false, pedidos: false, catalogo: true, inventario: true, finanzas: false },
};

const roles: StoreRole[] = ["dueno", "empleado", "cajero", "almacen"];

function storeRow(rol: StoreRole): MemberStoreRow {
  return {
    tienda: {
      id: TIENDA_ID,
      slug: SLUG,
      nombre: "Bodega Sol",
      rubro: "bodega",
      estado: "activa",
      planVenceEn: new Date("2027-01-01T00:00:00Z"),
      moneda: "PEN",
    },
    rol,
  };
}

function memberContext(rol: StoreRole) {
  return {
    tienda: { id: TIENDA_ID, moneda: "PEN" },
    rol,
  };
}

describe("store-membership application: app API GET handlers", () => {
  describe("tiendas GET", () => {
    it("maps permissions for every role and keeps existing store fields", async () => {
      const handler = createTiendasGet({
        usuarioApi: async () => ({ id: "user-1" }),
        misTiendas: async (usuarioId) => {
          assert.equal(usuarioId, "user-1");
          return roles.map(storeRow);
        },
      });

      const response = await handler(new Request("https://example.test/api/app/tiendas"), undefined);
      const body = await response.json();

      assert.equal(response.status, 200);
      assert.equal(body.tiendas.length, 4);
      for (const [index, rol] of roles.entries()) {
        assert.equal(body.tiendas[index].rol, rol);
        assert.deepEqual(body.tiendas[index].permisos, expectedPermissions[rol]);
        assert.equal(body.tiendas[index].slug, SLUG);
        assert.equal(body.tiendas[index].estado, "activa");
        assert.equal(body.tiendas[index].moneda, "PEN");
        assert.equal(body.tiendas[index].planVenceEn, "2027-01-01T00:00:00.000Z");
      }
    });
  });

  describe("productos/[id] GET", () => {
    const product = {
      id: PRODUCTO_ID,
      nombre: "Polo",
      variantes: [
        { id: VARIANTE_ID, nombre: "Rojo", precio: "29.90", costo: "12.50", stock: 7 },
      ],
      imagenes: [],
    };

    for (const rol of roles) {
      it(`redacts variant costo for ${rol === "dueno" ? "dueno" : rol} according to permissions`, async () => {
        const handler = createProductoGet({
          miembroApi: async (req, slug) => {
            assert.equal(slug, SLUG);
            return memberContext(rol);
          },
          obtenerProducto: async (tiendaId, id) => {
            assert.equal(tiendaId, TIENDA_ID);
            assert.equal(id, PRODUCTO_ID);
            return product;
          },
        });

        const response = await handler(
          new Request(`https://example.test/api/app/tiendas/${SLUG}/productos/${PRODUCTO_ID}`),
          { params: Promise.resolve({ slug: SLUG, id: PRODUCTO_ID }) },
        );
        const body = await response.json();
        const variante = body.producto.variantes[0];

        assert.equal(response.status, 200);
        assert.equal(body.producto.nombre, "Polo");
        assert.equal(variante.nombre, "Rojo");
        assert.equal(variante.precio, "29.90");
        assert.equal(variante.stock, 7);
        if (rol === "dueno") {
          assert.equal(variante.costo, "12.50");
        } else {
          assert.equal("costo" in variante, false);
        }
      });
    }

    it("returns 404 for an invalid or missing product", async () => {
      const handler = createProductoGet({
        miembroApi: async () => memberContext("dueno"),
        obtenerProducto: async () => null,
      });

      const invalid = await handler(new Request("https://example.test/api/app/productos/x"), {
        params: Promise.resolve({ slug: SLUG, id: "not-a-uuid" }),
      });
      assert.equal(invalid.status, 404);

      const missing = await handler(new Request(`https://example.test/api/app/productos/${PRODUCTO_ID}`), {
        params: Promise.resolve({ slug: SLUG, id: PRODUCTO_ID }),
      });
      assert.equal(missing.status, 404);
      assert.deepEqual(await missing.json(), { error: "Producto no encontrado." });
    });
  });

  describe("variantes/[id]/movimientos GET", () => {
    const data: VariantMovementsData = {
      variante: {
        varianteId: VARIANTE_ID,
        variante: "Rojo",
        sku: "SKU-1",
        productoId: PRODUCTO_ID,
        producto: "Polo",
        stock: 7,
        stockMinimo: 2,
        costo: "12.50",
      },
      movimientos: [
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
      ],
    };

    for (const rol of roles) {
      it(`projects cost fields for ${rol} according to permissions`, async () => {
        const handler = createVariantMovementsGet({
          miembroApi: async (req, slug) => {
            assert.equal(slug, SLUG);
            return memberContext(rol);
          },
          cargarMovimientos: async (tiendaId, varianteId) => {
            assert.equal(tiendaId, TIENDA_ID);
            assert.equal(varianteId, VARIANTE_ID);
            return data;
          },
        });

        const response = await handler(
          new Request(`https://example.test/api/app/tiendas/${SLUG}/variantes/${VARIANTE_ID}/movimientos`),
          { params: Promise.resolve({ slug: SLUG, id: VARIANTE_ID }) },
        );
        const body = await response.json();

        assert.equal(response.status, 200);
        assert.equal(body.variante.variante, "Rojo");
        assert.equal(body.variante.stock, 7);
        assert.equal(body.movimientos[0].usuario, "Ana");
        assert.equal(body.movimientos[1].usuario, null);
        if (rol === "dueno") {
          assert.equal(body.variante.costo, "12.50");
          assert.equal(body.movimientos[0].costoUnitario, "12.50");
          assert.equal(body.movimientos[1].costoUnitario, null);
        } else {
          assert.equal("costo" in body.variante, false);
          for (const movimiento of body.movimientos) {
            assert.equal("costoUnitario" in movimiento, false);
          }
        }
      });
    }

    it("returns 404 when the variant does not exist", async () => {
      const handler = createVariantMovementsGet({
        miembroApi: async () => memberContext("dueno"),
        cargarMovimientos: async () => null,
      });

      const response = await handler(new Request("https://example.test/api/app/variantes"), {
        params: Promise.resolve({ slug: SLUG, id: VARIANTE_ID }),
      });
      assert.equal(response.status, 404);
      assert.deepEqual(await response.json(), { error: "Variante no encontrada." });
    });
  });

  describe("resumen GET", () => {
    const data: ResumenData = {
      productos: 12,
      stockBajo: 3,
      movimientosHoy: 5,
      ventasSemana: 1234.5,
      bajos: [
        { productoId: PRODUCTO_ID, varianteId: VARIANTE_ID, producto: "Polo", variante: "Rojo", stock: 1, minimo: 2 },
      ],
    };

    for (const [pais, timeZone] of [["PE", "America/Lima"], ["CU", "America/Havana"]]) {
      it(`loads the summary in the store's time zone (${pais})`, async () => {
        let received: string | undefined;
        const handler = createResumenGet({
          miembroApi: async () => ({ ...memberContext("dueno"), tienda: { id: TIENDA_ID, moneda: "USD", pais } }),
          cargarResumen: async (_tiendaId, zone) => {
            received = zone;
            return data;
          },
        });

        await handler(new Request(`https://example.test/api/app/tiendas/${SLUG}/resumen`), {
          params: Promise.resolve({ slug: SLUG }),
        });

        assert.equal(received, timeZone);
      });
    }

    for (const rol of roles) {
      it(`includes ventasSemana only for roles with financial access (${rol})`, async () => {
        const handler = createResumenGet({
          miembroApi: async (req, slug) => {
            assert.equal(slug, SLUG);
            return { ...memberContext(rol), tienda: { id: TIENDA_ID, moneda: "USD", pais: "PE" } };
          },
          cargarResumen: async (tiendaId) => {
            assert.equal(tiendaId, TIENDA_ID);
            return data;
          },
        });

        const response = await handler(
          new Request(`https://example.test/api/app/tiendas/${SLUG}/resumen`),
          { params: Promise.resolve({ slug: SLUG }) },
        );
        const body = await response.json();

        assert.equal(response.status, 200);
        assert.equal(body.productos, 12);
        assert.equal(body.stockBajo, 3);
        assert.equal(body.movimientosHoy, 5);
        assert.deepEqual(body.bajos, data.bajos);
        assert.equal(body.moneda, "USD");
        if (rol === "dueno") {
          assert.equal(body.ventasSemana, 1234.5);
        } else {
          assert.equal("ventasSemana" in body, false);
        }
      });
    }
  });
});
