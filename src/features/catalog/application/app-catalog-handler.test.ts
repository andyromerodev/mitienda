import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { paymentMethodsForCountry } from "@/lib/metodos-pago";
import type { StoreRole } from "@/lib/rbac";
import {
  createCatalogoGet,
  type CatalogData,
  type CatalogProductRow,
} from "./app-catalog-handler";

const SLUG = "bodega-sol";
const TIENDA_ID = "tienda-1";
const NOW = new Date("2026-12-21T12:00:00.000Z");

function variantRow(overrides: Partial<CatalogProductRow> = {}): CatalogProductRow {
  return {
    varianteId: "var-1",
    productoId: "prod-1",
    producto: "Polo",
    marca: "Marca",
    variante: "Rojo",
    sku: "SKU-1",
    codigoBarras: "123456",
    precio: "29.90",
    precioVenta: "25.50",
    activa: true,
    publicado: true,
    stock: 7,
    imagen: "https://example.test/polo.jpg",
    updatedAt: new Date("2026-12-20T10:00:00.000Z"),
    ...overrides,
  };
}

function catalogData(overrides: Partial<CatalogData> = {}): CatalogData {
  return {
    productos: [variantRow()],
    varianteIds: ["var-1", "var-2"],
    listasPrecios: [
      {
        id: "lista-1",
        nombre: "Mayorista",
        tipo: "mayorista",
        descuentoPorcentaje: "10.00",
        cantidadMinima: 3,
        activa: true,
      },
      {
        id: "lista-2",
        nombre: "Sin descuento",
        tipo: "minorista",
        descuentoPorcentaje: null,
        cantidadMinima: 1,
        activa: true,
      },
    ],
    preciosVariante: [
      { listaPrecioId: "lista-1", varianteId: "var-1", precio: "25.00", cantidadMinima: null },
    ],
    ...overrides,
  };
}

type MemberContext = {
  tienda: { id: string; slug: string; nombre: string; pais: string; moneda: string };
  rol: StoreRole;
};

function setup(options: {
  data?: CatalogData;
  rol?: StoreRole;
  pais?: string;
  moneda?: string;
} = {}) {
  const calls: Array<{
    tiendaId: string;
    query: { updatedAfter: Date | null; desde: number; limite: number };
  }> = [];
  const data = options.data ?? catalogData();
  const context: MemberContext = {
    tienda: {
      id: TIENDA_ID,
      slug: SLUG,
      nombre: "Bodega Sol",
      pais: options.pais ?? "PE",
      moneda: options.moneda ?? "PEN",
    },
    rol: options.rol ?? "dueno",
  };

  const handler = createCatalogoGet({
    miembroApi: async (req, slug) => {
      assert.equal(slug, SLUG);
      return context;
    },
    cargarCatalogo: async (tiendaId, query) => {
      calls.push({ tiendaId, query });
      return data;
    },
    now: () => NOW,
  });

  const request = (query = "") =>
    handler(new Request(`https://example.test/api/app/tiendas/${SLUG}/catalogo${query}`), {
      params: Promise.resolve({ slug: SLUG }),
    });

  return { handler, request, calls };
}

describe("catalog application: GET /api/app/tiendas/[slug]/catalogo", () => {
  it("keeps every existing field name and adds completo, varianteIds and mapped values", async () => {
    const { request, calls } = setup();
    const response = await request();
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.serverTime, NOW.toISOString());
    assert.equal(body.delta, false);
    assert.equal(body.completo, true);
    assert.equal("siguiente" in body, false);
    assert.deepEqual(body.tienda, {
      id: TIENDA_ID,
      slug: SLUG,
      nombre: "Bodega Sol",
      pais: "PE",
      moneda: "PEN",
      locale: "es-PE",
      timeZone: "America/Lima",
      rol: "dueno",
    });
    assert.deepEqual(body.metodosPago, paymentMethodsForCountry("PE"));
    assert.deepEqual(body.productos, [
      {
        ...variantRow(),
        precio: 29.9,
        precioVenta: 25.5,
        updatedAt: "2026-12-20T10:00:00.000Z",
      },
    ]);
    assert.deepEqual(body.listasPrecios, [
      {
        id: "lista-1",
        nombre: "Mayorista",
        tipo: "mayorista",
        descuentoPorcentaje: 10,
        cantidadMinima: 3,
        activa: true,
      },
      {
        id: "lista-2",
        nombre: "Sin descuento",
        tipo: "minorista",
        descuentoPorcentaje: null,
        cantidadMinima: 1,
        activa: true,
      },
    ]);
    assert.deepEqual(body.preciosVariante, [
      { listaPrecioId: "lista-1", varianteId: "var-1", precio: 25, cantidadMinima: null },
    ]);
    assert.deepEqual(body.varianteIds, ["var-1", "var-2"]);
    assert.deepEqual(calls, [{ tiendaId: TIENDA_ID, query: { updatedAfter: null, desde: 0, limite: 3001 } }]);
  });

  it("returns inactive variants with activa false so the app can hide them", async () => {
    const { request } = setup({
      data: catalogData({ productos: [variantRow({ varianteId: "var-inactive", activa: false })] }),
    });
    const response = await request();
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.productos.length, 1);
    assert.equal(body.productos[0].varianteId, "var-inactive");
    assert.equal(body.productos[0].activa, false);
  });

  it("sends updatedAfter, desde and the page limit to the loader for a delta request", async () => {
    const { request, calls } = setup();
    const response = await request("?updatedAfter=2026-12-20T00:00:00.000Z&desde=0");
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.delta, true);
    assert.equal(body.completo, true);
    assert.equal(calls[0].query.updatedAfter?.toISOString(), "2026-12-20T00:00:00.000Z");
    assert.equal(calls[0].query.desde, 0);
    assert.equal(calls[0].query.limite, 3001);
  });

  it("pages with completo false and siguiente, keeping varianteIds on every page", async () => {
    const rows = Array.from({ length: 3001 }, (_, index) =>
      variantRow({ varianteId: `var-${index}` }),
    );
    const first = setup({ data: catalogData({ productos: rows }) });

    const firstResponse = await first.request();
    const firstBody = await firstResponse.json();
    assert.equal(firstResponse.status, 200);
    assert.equal(firstBody.productos.length, 3000);
    assert.equal(firstBody.completo, false);
    assert.equal(firstBody.siguiente, 3000);
    assert.deepEqual(firstBody.varianteIds, ["var-1", "var-2"]);
    assert.equal(first.calls[0].query.desde, 0);

    const second = setup({ data: catalogData({ productos: [variantRow({ varianteId: "var-3000" })] }) });
    const secondResponse = await second.request("?updatedAfter=2026-12-20T00:00:00.000Z&desde=3000");
    const secondBody = await secondResponse.json();
    assert.equal(secondResponse.status, 200);
    assert.equal(secondBody.delta, true);
    assert.equal(secondBody.productos.length, 1);
    assert.equal(secondBody.completo, true);
    assert.equal("siguiente" in secondBody, false);
    assert.deepEqual(secondBody.varianteIds, ["var-1", "var-2"]);
    assert.equal(second.calls[0].query.desde, 3000);
    assert.equal(second.calls[0].query.updatedAfter?.toISOString(), "2026-12-20T00:00:00.000Z");
  });

  it("returns 400 for an invalid updatedAfter or desde without querying the catalog", async () => {
    const badAfter = setup();
    const afterResponse = await badAfter.request("?updatedAfter=not-a-date");
    assert.equal(afterResponse.status, 400);
    assert.deepEqual(await afterResponse.json(), { error: "Parámetro updatedAfter inválido." });
    assert.equal(badAfter.calls.length, 0);

    for (const raw of ["-1", "1.5", "abc", ""]) {
      const badDesde = setup();
      const response = await badDesde.request(`?desde=${encodeURIComponent(raw)}`);
      assert.equal(response.status, 400, `desde=${raw}`);
      assert.deepEqual(await response.json(), { error: "Parámetro desde inválido." });
      assert.equal(badDesde.calls.length, 0);
    }
  });

  it("maps country config and payment methods for the store country", async () => {
    const { request } = setup({ pais: "CU", moneda: "CUP" });
    const response = await request();
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.tienda.pais, "CU");
    assert.equal(body.tienda.moneda, "CUP");
    assert.equal(body.tienda.locale, "es-CU");
    assert.equal(body.tienda.timeZone, "America/Havana");
    assert.deepEqual(body.metodosPago, paymentMethodsForCountry("CU"));
  });
});
