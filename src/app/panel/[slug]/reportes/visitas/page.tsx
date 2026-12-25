import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { requireMiembro } from "@/lib/acceso";
import { getCountryConfig } from "@/lib/countries";
import { RANGOS_ANALITICA, esRangoAnalitica, reporteVisitas, type RangoAnalitica } from "@/lib/analitica";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GraficoVisitas } from "@/components/grafico-visitas";
import { etiquetaLarga } from "@/components/grafico-ventas";
import { PestanasReportes } from "@/components/pestanas-reportes";

export const metadata = { title: "Visitas" };

export default async function Visitas({ params, searchParams }: PageProps<"/panel/[slug]/reportes/visitas">) {
  const { slug } = await params;
  const { tienda } = await requireMiembro(slug, ["dueno"]);
  const { dias } = await searchParams;
  const rango: RangoAnalitica = esRangoAnalitica(dias) ? dias : "30";
  const { serie, totales, productos } = await reporteVisitas(tienda.id, rango, getCountryConfig(tienda.pais).timeZone);
  const base = `/panel/${slug}/reportes/visitas`;
  const porcentaje = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 1000) / 10}%` : "—");
  const maxVistas = Math.max(...productos.map((p) => p.vistas), 1);

  const cifras = [
    { titulo: "Visitantes", valor: totales.visitantes, nota: "Personas distintas por día" },
    { titulo: "Vistas", valor: totales.vistas, nota: "Páginas abiertas" },
    { titulo: "Clics a WhatsApp", valor: totales.clics, nota: `${porcentaje(totales.clics, totales.visitantes)} de los visitantes` },
    { titulo: "Pedidos por WhatsApp", valor: totales.pedidos, nota: "Armados con el carrito" },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Reportes</h1>
        <PestanasReportes slug={slug} actual="visitas" />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-muted-foreground text-sm">Lo que pasó en tu vitrina en los últimos {RANGOS_ANALITICA[rango].etiqueta}.</p>
        <nav aria-label="Rango" className="bg-muted inline-flex rounded-lg p-1">
          {(Object.keys(RANGOS_ANALITICA) as RangoAnalitica[]).map((k) => (
            <Link
              key={k}
              href={k === "30" ? base : `${base}?dias=${k}`}
              aria-current={k === rango ? "page" : undefined}
              scroll={false}
              className={cn(
                "inline-flex min-h-9 items-center rounded-md px-3 text-sm",
                k === rango ? "bg-background font-medium shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {RANGOS_ANALITICA[k].etiqueta}
            </Link>
          ))}
        </nav>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cifras.map((c) => (
          <Card key={c.titulo} className="gap-1 py-4">
            <CardHeader className="px-4">
              <CardDescription>{c.titulo}</CardDescription>
              <CardTitle className="truncate text-xl tabular-nums sm:text-2xl">{c.valor.toLocaleString("es-PE")}</CardTitle>
              <p className="text-muted-foreground text-xs">{c.nota}</p>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Visitas por día</CardTitle>
          <CardDescription>Pasa el dedo o el mouse por una barra para ver el detalle.</CardDescription>
        </CardHeader>
        <CardContent>
          {totales.vistas === 0 ? (
            <p className="text-muted-foreground text-sm">
              Aún no hay visitas en este rango. Comparte el enlace de tu tienda para empezar a recibirlas.
            </p>
          ) : (
            <>
              <GraficoVisitas serie={serie} />
              <details className="mt-4 text-sm">
                <summary className="text-muted-foreground hover:text-foreground min-h-11 cursor-pointer py-2">Ver como tabla</summary>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-muted-foreground text-left text-xs">
                      <tr>
                        <th className="py-2 font-medium">Día</th>
                        <th className="py-2 text-right font-medium">Visitantes</th>
                        <th className="py-2 text-right font-medium">Vistas</th>
                        <th className="py-2 text-right font-medium">WhatsApp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y tabular-nums">
                      {[...serie].reverse().map((x) => (
                        <tr key={x.fecha}>
                          <td className="py-2 pr-2">{etiquetaLarga(x.fecha, "dia")}</td>
                          <td className="py-2 text-right">{x.visitantes}</td>
                          <td className="py-2 text-right">{x.vistas}</td>
                          <td className="py-2 text-right">{x.clics}</td>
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
          <CardTitle>Productos más vistos</CardTitle>
          <CardDescription>Y cuántas veces escribieron por WhatsApp desde cada uno.</CardDescription>
        </CardHeader>
        <CardContent>
          {productos.length === 0 ? (
            <p className="text-muted-foreground text-sm">Cuando tus clientes abran productos, aquí verás cuáles les interesan más.</p>
          ) : (
            <ol className="space-y-3">
              {productos.map((x, i) => (
                <li key={x.productoId} className="text-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <Link href={`/panel/${slug}/productos/${x.productoId}`} className="min-w-0 truncate hover:underline">
                      <span className="text-muted-foreground mr-2 tabular-nums">{i + 1}.</span>
                      {x.producto}
                    </Link>
                    <span className="shrink-0 tabular-nums">
                      {x.vistas} {x.vistas === 1 ? "vista" : "vistas"}
                      <span className="text-muted-foreground"> · {x.clics} WhatsApp</span>
                    </span>
                  </div>
                  <div aria-hidden className="bg-muted mt-1.5 h-1.5 overflow-hidden rounded-full">
                    <div className="bg-primary h-full rounded-full" style={{ width: `${(x.vistas / maxVistas) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>

      <p className="text-muted-foreground flex items-start gap-2 text-xs">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          Contamos de forma anónima, sin cookies ni datos personales de tus clientes. No se cuentan buscadores ni bots, ni tus propias
          visitas mientras tienes la sesión iniciada. Los días van en hora de Perú.
        </span>
      </p>
    </div>
  );
}
