import assert from "node:assert/strict";
import test from "node:test";
import { ErrorApi } from "@/lib/api-app-response";
import type { SalesReport } from "../domain/sales-report";
import { createReportGet, type ReportGetDeps } from "./report-get-handler";

const report: SalesReport = {
  serie: [{ inicio: "2026-12-24", ventas: 10, ganancia: 4, pedidos: 1 }],
  totales: { ventas: 10, ganancia: 4, gastos: 1, gananciaNeta: 3, pedidos: 1 },
  masVendidos: [{ productoId: "p1", producto: "Polo", unidades: 2, ventas: 10 }],
  unidadesSinCosto: 0,
};

async function get(query: string, overrides: Partial<ReportGetDeps> = {}, pais = "PE") {
  const calls: unknown[][] = [];
  const handler = createReportGet({
    miembroApi: async (_req, slug, roles) => {
      calls.push(["member", slug, roles]);
      return { tienda: { id: "t1", moneda: "CUP", pais } };
    },
    loadReport: async (...args) => {
      calls.push(["report", ...args]);
      return report;
    },
    ...overrides,
  });
  const response = await handler(new Request(`https://example.test/api/app/tiendas/moto/reportes${query}`), {
    params: Promise.resolve({ slug: "moto" }),
  });
  return { response, body: await response.json(), calls };
}

test("returns the report with its period and the store currency, for the owner only", async () => {
  const { response, body, calls } = await get("?periodo=semana", {}, "CU");

  assert.equal(response.status, 200);
  assert.deepEqual(body, { periodo: "semana", moneda: "CUP", ...report });
  assert.deepEqual(calls, [
    ["member", "moto", ["dueno"]],
    ["report", "t1", "semana", "America/Havana"],
  ]);
});

for (const query of ["", "?periodo=año", "?periodo=toString"]) {
  test(`falls back to the day period (${query || "no periodo"})`, async () => {
    const { body } = await get(query);
    assert.equal(body.periodo, "dia");
  });
}

test("a member who is not the owner gets the access error and no report is loaded", async () => {
  let loaded = false;
  const { response, body } = await get("", {
    miembroApi: async () => {
      throw new ErrorApi(403, "No tienes permiso para esta acción.");
    },
    loadReport: async () => {
      loaded = true;
      return report;
    },
  });

  assert.equal(response.status, 403);
  assert.equal(body.error, "No tienes permiso para esta acción.");
  assert.equal(loaded, false);
});
