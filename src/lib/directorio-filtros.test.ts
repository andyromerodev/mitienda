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
    pag: 1,
  });
});

test("leerFiltros drops invalid country and mismatched hierarchy codes", () => {
  const f = leerFiltros({ pais: "XX", dep: "03", prov: "1501" });
  assert.equal(f.pais, undefined);
  assert.equal(f.dep, "03");
  assert.equal(f.prov, undefined);
});
