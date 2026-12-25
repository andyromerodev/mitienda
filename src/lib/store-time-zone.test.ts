import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { PgDialect } from "drizzle-orm/pg-core";
import { endOfDayInTimeZone, startOfDayInTimeZone, todayInTimeZone } from "./fechas";
import { storeTimeZoneSql } from "./store-time-zone";
import { formatoFecha } from "./utils";

test("Havana and Lima differ while Cuba is on daylight saving time", () => {
  const lateNightInLima = new Date("2026-07-15T04:30:00Z");

  assert.equal(todayInTimeZone("America/Lima", lateNightInLima), "2026-07-14");
  assert.equal(todayInTimeZone("America/Havana", lateNightInLima), "2026-07-15");
  assert.equal(startOfDayInTimeZone("2026-07-15", "America/Havana").toISOString(), "2026-07-15T04:00:00.000Z");
});

test("an end date lasts until the last second of the store's day", () => {
  assert.equal(endOfDayInTimeZone("2026-07-15", "America/Lima").toISOString(), "2026-07-16T04:59:59.000Z");
  assert.equal(endOfDayInTimeZone("2026-07-15", "America/Havana").toISOString(), "2026-07-16T03:59:59.000Z");
  assert.equal(formatoFecha(endOfDayInTimeZone("2026-07-15", "America/Havana"), "America/Havana"), "15 jul. 2026");
});

test("an impossible date stays invalid so the form rejects it", () => {
  assert.ok(Number.isNaN(endOfDayInTimeZone("2026-13-45", "America/Havana").getTime()));
});

test("the query resolves the time zone from the store's country", () => {
  const { sql, params } = new PgDialect().sqlToQuery(storeTimeZoneSql("store-1"));

  assert.match(sql, /select case pais when .* else .* end from tiendas where id = /);
  assert.deepEqual(params, ["PE", "America/Lima", "CU", "America/Havana", "America/Lima", "store-1"]);
});

test("store screens do not hardcode the Lima time zone", () => {
  const screens = [
    "app/panel/[slug]/inventario/page.tsx",
    "app/panel/[slug]/pedidos/page.tsx",
    "app/panel/[slug]/caja/ventas/page.tsx",
    "app/panel/[slug]/caja/acciones.ts",
    "app/panel/[slug]/reportes/visitas/page.tsx",
    "components/caja/fila-venta.tsx",
    "components/analitica-vitrina.tsx",
    "lib/analitica.ts",
    "app/panel/[slug]/cupones/acciones.ts",
    "app/panel/[slug]/productos/acciones.ts",
    "components/campos-producto.tsx",
    "lib/utils.ts",
  ];
  for (const file of screens) {
    const source = readFileSync(join(import.meta.dirname, "..", file), "utf8");
    assert.doesNotMatch(source, /America\/Lima|-05:00|hoyLima|inicioDelDiaLima/, file);
  }
});
