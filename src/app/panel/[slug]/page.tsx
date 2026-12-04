import Link from "next/link";
import { sql } from "drizzle-orm";
import { conTienda, schema } from "@/db";
import { requireMiembro } from "@/lib/acceso";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { urlTienda } from "@/lib/dominio";

export default async function Resumen({ params }: PageProps<"/panel/[slug]">) {
  const { slug } = await params;
  const { tienda } = await requireMiembro(slug);

  // Los tres números en una sola consulta (un viaje a la base en vez de tres).
  const { productos, stockBajo, movimientosHoy } = await conTienda(tienda.id, async (tx) => {
    const { rows } = await tx.execute<{ productos: number; stockBajo: number; movimientosHoy: number }>(sql`
      select
        (select count(*) from ${schema.productos})::int as "productos",
        (select count(*) from ${schema.variantes} v join ${schema.stockVariantes} s on s.variante_id = v.id
          where v.activa and s.stock <= v.stock_minimo)::int as "stockBajo",
        (select count(*) from ${schema.movimientosInventario}
          where created_at >= date_trunc('day', now() at time zone 'America/Lima') at time zone 'America/Lima')::int as "movimientosHoy"
    `);
    return rows[0];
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
