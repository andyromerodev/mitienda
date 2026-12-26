import { getCountryConfig } from "@/lib/countries";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/acceso";
import { BUCKET_COMPROBANTES, urlFirmada } from "@/lib/storage";
import { formatoFecha, formatoMoneda } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Formulario } from "@/components/formulario";
import { aprobarPago, rechazarPago } from "../acciones";

export default async function PagosAdmin({ searchParams }: PageProps<"/admin/pagos">) {
  await requireAdmin();
  const { estado = "pendiente" } = (await searchParams) as { estado?: "pendiente" | "aprobado" | "rechazado" };
  const pagos = await db()
    .select({
      pago: schema.pagosSuscripcion,
      tienda: schema.tiendas.nombre,
      slug: schema.tiendas.slug,
      pais: schema.tiendas.pais,
      plan: schema.planes.nombre,
      enviadoPor: schema.user.email,
    })
    .from(schema.pagosSuscripcion)
    .innerJoin(schema.tiendas, eq(schema.tiendas.id, schema.pagosSuscripcion.tiendaId))
    .innerJoin(schema.planes, eq(schema.planes.id, schema.pagosSuscripcion.planId))
    .leftJoin(schema.user, eq(schema.user.id, schema.pagosSuscripcion.enviadoPor))
    .where(eq(schema.pagosSuscripcion.estado, estado))
    .orderBy(desc(schema.pagosSuscripcion.createdAt))
    .limit(100);

  // Los comprobantes están en un bucket privado: generamos enlaces temporales.
  const enlaces = await Promise.all(
    pagos.map((p) => (p.pago.comprobanteClave ? urlFirmada(BUCKET_COMPROBANTES(), p.pago.comprobanteClave).catch(() => null) : null)),
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <h1 className="text-2xl font-semibold">Pagos por Yape</h1>
        <nav className="flex gap-2 text-sm">
          {(["pendiente", "aprobado", "rechazado"] as const).map((e) => (
            <Link key={e} href={`/admin/pagos?estado=${e}`} className={e === estado ? "font-semibold underline" : "text-muted-foreground"}>
              {e}
            </Link>
          ))}
        </nav>
      </div>
      {pagos.length === 0 && <p className="text-muted-foreground text-sm">No hay pagos {estado}s.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {pagos.map(({ pago, tienda, slug, pais, plan, enviadoPor }, i) => (
          <Card key={pago.id}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                {tienda} <Badge variant="secondary">{slug}</Badge>
              </CardTitle>
              <CardDescription>
                {plan} × {pago.meses} · <strong className="text-foreground">{formatoMoneda(pago.monto)}</strong> ·{" "}
                {formatoFecha(pago.createdAt, getCountryConfig(pais).timeZone)}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p>
                N.º operación: <strong>{pago.numeroOperacion ?? "—"}</strong>
                <br />
                Enviado por: {enviadoPor ?? "—"}
              </p>
              {enlaces[i] && (
                <a href={enlaces[i]!} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={enlaces[i]!} alt="Comprobante" className="max-h-72 rounded border object-contain" />
                </a>
              )}
              {pago.notaAdmin && <p className="text-muted-foreground">Nota: {pago.notaAdmin}</p>}
              {pago.estado === "pendiente" && (
                <div className="flex flex-wrap items-end gap-2">
                  <Formulario action={aprobarPago.bind(null, pago.id)} boton="Aprobar y activar" enviando="Aprobando…" className="space-y-1">
                    {null}
                  </Formulario>
                  <Formulario action={rechazarPago.bind(null, pago.id)} boton="Rechazar" enviando="Rechazando…" variante="outline" className="flex-1 space-y-1">
                    <Input name="nota" placeholder="Motivo (lo ve la tienda)" />
                  </Formulario>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
