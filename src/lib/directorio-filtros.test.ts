import assert from "node:assert/strict";
import test from "node:test";
import { leerFiltros } from "./directorio-filtros";

test("leerFiltros parses Cuba country, province, and municipality while ignoring 6-digit districts", () => {
  const f = leerFiltros({ pais: "CU", dep: "03", prov: "0313", dist: "031301", q: "arroz" });
  assert.deepEqual(f, {
    pais: "CU",
    rubro: undefined,
    dep: "03",
    prov: "0313",
    dist: undefined,
    q: "arroz",
    lat: undefined,
    lng: undefined,
    km: undefined,
    stock: undefined,
    min: undefined,
    max: undefined,
    tienda: undefined,
    ids: undefined,
    pag: 1,
  });
});

test("leerFiltros preserves legacy Peru region URLs without explicit pais", () => {
  const f = leerFiltros({ dep: "15", prov: "1501", dist: "150122" });
  assert.deepEqual(f, {
    pais: undefined,
    rubro: undefined,
    dep: "15",
    prov: "1501",
    dist: "150122",
    q: undefined,
    lat: undefined,
    lng: undefined,
    km: undefined,
    stock: undefined,
    min: undefined,
    max: undefined,
    tienda: undefined,
    ids: undefined,
    pag: 1,
  });
});

test("leerFiltros keeps a nearby search and the in-stock flag, and drops a lone latitude", () => {
  const cerca = leerFiltros({ lat: "-12.05", lng: "-77.04", km: "5", stock: "1" });
  assert.equal(cerca.lat, -12.05);
  assert.equal(cerca.lng, -77.04);
  assert.equal(cerca.km, 5);
  assert.equal(cerca.stock, true);

  const roto = leerFiltros({ lat: "-12.05", km: "5", stock: "si" });
  assert.equal(roto.lat, undefined);
  assert.equal(roto.km, undefined);
  assert.equal(roto.stock, undefined);
});

test("leerFiltros drops invalid country and mismatched hierarchy codes", () => {
  const f = leerFiltros({ pais: "XX", dep: "03", prov: "1501" });
  assert.equal(f.pais, undefined);
  assert.equal(f.dep, "03");
  assert.equal(f.prov, undefined);
});

test("leerFiltros parses price min/max and drops invalid or inverted bounds", () => {
  const valid = leerFiltros({ pais: "CU", min: "100", max: "500.5" });
  assert.equal(valid.min, 100);
  assert.equal(valid.max, 500.5);

  const swapped = leerFiltros({ min: "500", max: "100" });
  assert.equal(swapped.min, 100);
  assert.equal(swapped.max, 500);

  const invalid = leerFiltros({ min: "-5", max: "abc" });
  assert.equal(invalid.min, undefined);
  assert.equal(invalid.max, undefined);
});

test("leerFiltros parses valid store slug and drops invalid ones", () => {
  assert.equal(leerFiltros({ tienda: "cafe-habana" }).tienda, "cafe-habana");
  assert.equal(leerFiltros({ tienda: "Cafe Habana!" }).tienda, undefined);
});

test("leerFiltros parses valid comma-separated UUID ids, deduplicates, and drops invalid ids", () => {
  const id1 = "11111111-1111-4111-8111-111111111111";
  const id2 = "22222222-2222-4222-8222-222222222222";
  const parsed = leerFiltros({ ids: ` ${id1} , invalid-id , ${id2} , ${id1} ` });
  assert.deepEqual(parsed.ids, [id1, id2]);
  assert.equal(leerFiltros({ ids: "not-a-uuid" }).ids, undefined);
});
