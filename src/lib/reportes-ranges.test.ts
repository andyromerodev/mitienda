import assert from "node:assert/strict";
import { test } from "node:test";
import { PERIODOS } from "./report-periods";

test("each report range carries the article that agrees with its noun", () => {
  assert.deepEqual(
    Object.values(PERIODOS).map((periodo) => periodo.rango),
    ["los últimos 14 días", "las últimas 12 semanas", "los últimos 12 meses"],
  );
});
