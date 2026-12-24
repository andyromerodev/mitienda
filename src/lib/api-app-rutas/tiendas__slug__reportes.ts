import { createReportGet } from "@/features/reports/application/report-get-handler";
import { miembroApi } from "@/lib/api-app";
import { reporteVentas } from "@/lib/reportes";

/** GET /api/app/tiendas/[slug]/reportes → los mismos números que Reportes en el panel web. */
export const GET = createReportGet({ miembroApi, loadReport: reporteVentas });
