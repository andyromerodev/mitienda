import Link from "next/link";
import { and, count, eq, gte, lte, sql } from "drizzle-orm";
import { conTienda, schema } from "@/db";
import { requireMiembro } from "@/lib/acceso";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { urlTienda } from "@/lib/dominio";

export default async function Resumen({ params }: PageProps<"/panel/[slug]">) {
  const { slug } = await params;
  const { tienda } = await requireMiembro(slug);

  const { productos, stockBajo, movimientosHoy } = await conTienda(tienda.id, async (tx) => {
    const [{ productos }] = await tx.select({ productos: count() }).from(schema.productos);
    const [{ stockBajo }] = await tx
      .select({ stockBajo: count() })
      .from(schema.variantes)
      .innerJoin(schema.stockVariantes, eq(schema.stockVariantes.varianteId, schema.variantes.id))
      .where(and(eq(schema.variantes.activa, true), lte(schema.stockVariantes.stock, schema.variantes.stockMinimo)));
    const [{ movimientosHoy }] = await tx
      .select({ movimientosHoy: count() })
      .from(schema.movimientosInventario)
      .where(gte(schema.movimientosInventario.createdAt, sql`date_trunc('day', now() at time zone 'America/Lima') at time zone 'America/Lima'`));
    return { productos, stockBajo, movimientosHoy };
  });

  const tarjetas = [
    { titulo: "Productos", valor: productos, href: `/panel/${slug}/productos` },
    { titulo: "Con stock bajo", valor: stockBajo, href: `/panel/${slug}/inventario?bajo=1` },
    { titulo: "Movimientos hoy", valor: movimientosHoy, href: `/panel/${slug}/inventario` },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Resumen</h1>
        <p className="text-muted-foreground text-sm">
          Tu vitrina:{" "}
          <a className="underline" href={urlTienda(tienda.slug)} target="_blank" rel="noreferrer">
            {urlTienda(tienda.slug).replace(/^https?:\/\//, "")}
          </a>
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {tarjetas.map((t) => (
          <Link key={t.titulo} href={t.href}>
            <Card className="hover:bg-muted/40 transition-colors">
              <CardHeader>
                <CardDescription>{t.titulo}</CardDescription>
                <CardTitle className="text-3xl">{t.valor}</CardTitle>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
      {productos === 0 && (
        <Card>
          <CardContent>
            Aún no tienes productos.{" "}
            <Link className="underline" href={`/panel/${slug}/productos/nuevo`}>
              Crea el primero
            </Link>
            .
          </CardContent>
        </Card>
      )}
    </div>
  );
}
