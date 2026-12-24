export const REPORT_PERIODS = ["dia", "semana", "mes"] as const;

export type ReportPeriod = (typeof REPORT_PERIODS)[number];

export function parseReportPeriod(value: string | null): ReportPeriod {
  return REPORT_PERIODS.find((period) => period === value) ?? "dia";
}

/** Field names are the public API contract read by the store apps. */
export type SalesReport = {
  serie: Array<{ inicio: string; ventas: number; ganancia: number; pedidos: number }>;
  totales: { ventas: number; ganancia: number; gastos: number; gananciaNeta: number; pedidos: number };
  masVendidos: Array<{ productoId: string; producto: string; unidades: number; ventas: number }>;
  unidadesSinCosto: number;
};
