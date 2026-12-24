import Link from "next/link";
import { Info } from "lucide-react";
import { requireMiembro } from "@/lib/acceso";
import { getCountryConfig } from "@/lib/countries";
import { PERIODOS, esPeriodo, reporteVentas, type Periodo } from "@/lib/reportes";
import { formatoMoneda, cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GraficoVentas, etiquetaLarga } from "@/components/grafico-ventas";
import { PestanasReportes } from "@/components/pestanas-reportes";

export default async function Reportes({ params, searchParams }: PageProps<"/panel/[slug]/reportes">) {
  const { slug } = await params;
  const { tienda } = await requireMiembro(slug, ["dueno"]);
  const { periodo: p } = await searchParams;
  const periodo: Periodo = esPeriodo(p) ? p : "dia";
  const { serie, totales, masVendidos, unidadesSinCosto } = await reporteVentas(tienda.id, periodo, getCountryConfig(tienda.pais).timeZone);
  const m = tienda.moneda;
  const margen = totales.ventas > 0 ? Math.round((totales.ganancia / totales.ventas) * 100) : 0;
  const maxUnidades = Math.max(...masVendidos.map((x) => x.unidades), 1);

  const cifras = [
    { titulo: "Ventas", valor: formatoMoneda(totales.ventas, m), nota: `${totales.pedidos} ${totales.pedidos === 1 ? "venta" : "ventas"}` },
    { titulo: "Ganancia bruta", valor: formatoMoneda(totales.ganancia, m), nota: totales.ventas > 0 ? `${margen}% de margen` : undefined },
    { titulo: "Gastos operativos", valor: formatoMoneda(totales.gastos, m) },
    { titulo: "Ganancia neta (P&L)", valor: formatoMoneda(totales.gananciaNeta, m) },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Reportes</h1>
        <PestanasReportes slug={slug} actual="ventas" />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-muted-foreground text-sm">Ventas pagadas de los {PERIODOS[periodo].rango}.</p>
        <nav aria-label="Agrupar por" className="bg-muted inline-flex rounded-lg p-1">
          {(Object.keys(PERIODOS) as Periodo[]).map((k) => (
            <Link
              key={k}
              href={`/panel/${slug}/reportes${k === "dia" ? "" : `?periodo=${k}`}`}
              aria-current={k === periodo ? "page" : undefined}
              scroll={false}
              className={cn(
                "inline-flex min-h-9 items-center rounded-md px-3 text-sm",
                k === periodo ? "bg-background font-medium shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {PERIODOS[k].etiqueta}
            </Link>
          ))}
        </nav>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cifras.map((c) => (
          <Card key={c.titulo} className="gap-1 py-4">
            <CardHeader className="px-4">
              <CardDescription>{c.titulo}</CardDescription>
              <CardTitle className="truncate text-xl tabular-nums sm:text-2xl">{c.valor}</CardTitle>
              {c.nota && <p className="text-muted-foreground text-xs">{c.nota}</p>}
            </CardHeader>
          </Card>
        ))}
      </div>

      {unidadesSinCosto > 0 && (
        <p className="text-muted-foreground flex items-start gap-2 text-sm">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            {unidadesSinCosto} {unidadesSinCosto === 1 ? "unidad vendida no tiene" : "unidades vendidas no tienen"} costo registrado, así
            que no suman a la ganancia. Agrega el costo en cada{" "}
            <Link className="underline" href={`/panel/${slug}/productos`}>
              producto
            </Link>
            .
          </span>
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Ventas por {periodo === "dia" ? "día" : periodo}</CardTitle>
          <CardDescription>Pasa el dedo o el mouse por una barra para ver la ganancia.</CardDescription>
        </CardHeader>
        <CardContent>
          {totales.ventas === 0 ? (
            <p className="text-muted-foreground text-sm">Aún no hay ventas pagadas en este rango.</p>
          ) : (
            <>
              <GraficoVentas serie={serie} periodo={periodo} moneda={m} />
              <details className="mt-4 text-sm">
                <summary className="text-muted-foreground hover:text-foreground min-h-11 cursor-pointer py-2">Ver como tabla</summary>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-muted-foreground text-left text-xs">
                      <tr>
                        <th className="py-2 font-medium">Periodo</th>
                        <th className="py-2 text-right font-medium">Ventas</th>
                        <th className="py-2 text-right font-medium">Ganancia</th>
                        <th className="py-2 text-right font-medium">N.º</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y tabular-nums">
                      {[...serie].reverse().map((x) => (
                        <tr key={x.inicio}>
                          <td className="py-2 pr-2">{etiquetaLarga(x.inicio, periodo)}</td>
                          <td className="py-2 text-right">{formatoMoneda(x.ventas, m)}</td>
                          <td className="py-2 text-right">{formatoMoneda(x.ganancia, m)}</td>
                          <td className="py-2 text-right">{x.pedidos}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lo más vendido</CardTitle>
          <CardDescription>Por unidades, en los {PERIODOS[periodo].rango}.</CardDescription>
        </CardHeader>
        <CardContent>
          {masVendidos.length === 0 ? (
            <p className="text-muted-foreground text-sm">Cuando registres ventas, aquí verás tus productos estrella.</p>
          ) : (
            <ol className="space-y-3">
              {masVendidos.map((x, i) => (
                <li key={x.productoId} className="text-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <Link href={`/panel/${slug}/productos/${x.productoId}`} className="min-w-0 truncate hover:underline">
                      <span className="text-muted-foreground mr-2 tabular-nums">{i + 1}.</span>
                      {x.producto}
                    </Link>
                    <span className="shrink-0 tabular-nums">
                      {x.unidades} u. <span className="text-muted-foreground">· {formatoMoneda(x.ventas, m)}</span>
                    </span>
                  </div>
                  <div aria-hidden className="bg-muted mt-1.5 h-1.5 overflow-hidden rounded-full">
                    <div className="bg-primary h-full rounded-full" style={{ width: `${(x.unidades / maxUnidades) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
