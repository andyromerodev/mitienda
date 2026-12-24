import { json, ruta } from "@/lib/api-app-response";
import { getCountryConfig } from "@/lib/countries";
import type { StoreRole } from "@/lib/rbac";
import { parseReportPeriod, type ReportPeriod, type SalesReport } from "../domain/sales-report";

export type ReportGetDeps = {
  miembroApi: (req: Request, slug: string, roles: StoreRole[]) => Promise<{ tienda: { id: string; moneda: string; pais: string } }>;
  loadReport: (tiendaId: string, period: ReportPeriod, timeZone: string) => Promise<SalesReport>;
};

/** GET /api/app/tiendas/[slug]/reportes?periodo=dia|semana|mes, owner only. */
export function createReportGet(deps: ReportGetDeps) {
  return ruta(async (req: Request, { params }: { params: Promise<{ slug: string }> }) => {
    const { slug } = await params;
    const { tienda } = await deps.miembroApi(req, slug, ["dueno"]);
    const periodo = parseReportPeriod(new URL(req.url).searchParams.get("periodo"));
    const report = await deps.loadReport(tienda.id, periodo, getCountryConfig(tienda.pais).timeZone);
    return json({ periodo, moneda: tienda.moneda, ...report });
  });
}
