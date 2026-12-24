import Link from "next/link";
import { and, asc, eq, lte, sql } from "drizzle-orm";
import { conTienda, schema } from "@/db";
import { requireMiembro } from "@/lib/acceso";
import { getCountryConfig } from "@/lib/countries";
import { canAccessInventory, canManageCatalog } from "@/lib/rbac";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { urlTienda } from "@/lib/dominio";
import { Badge } from "@/components/ui/badge";
import { formatoMoneda } from "@/lib/utils";

const { variantes: v, productos: p, stockVariantes: s } = schema;

export default async function Resumen({ params }: PageProps<"/panel/[slug]">) {
  const { slug } = await params;
  const { tienda, rol } = await requireMiembro(slug);
  const esDueno = rol === "dueno";
  const puedeCatalogo = canManageCatalog(rol);
  const puedeInventario = canAccessInventory(rol);
  const { timeZone } = getCountryConfig(tienda.pais);

  // Los tres números en una sola consulta (un viaje a la base en vez de tres).
  const { productos, stockBajo, movimientosHoy, ventasSemana, bajos } = await conTienda(tienda.id, async (tx) => {
    const { rows } = await tx.execute<{ productos: number; stockBajo: number; movimientosHoy: number; ventasSemana: number }>(sql`
      select
        (select count(*) from ${schema.productos})::int as "productos",
        (select count(*) from ${schema.variantes} v join ${schema.stockVariantes} s on s.variante_id = v.id
          where v.activa and s.stock <= v.stock_minimo)::int as "stockBajo",
        (select count(*) from ${schema.movimientosInventario}
          where created_at >= date_trunc('day', now() at time zone ${timeZone}) at time zone ${timeZone})::int as "movimientosHoy",
        (select coalesce(sum(total), 0) from ${schema.ventas}
          where estado = 'pagada'
            and created_at >= (date_trunc('day', now() at time zone ${timeZone}) - interval '6 days') at time zone ${timeZone})::float8 as "ventasSemana"
    `);
    // Alerta de stock bajo: las 5 variantes más cerca de agotarse (umbral = stock mínimo de cada una).
    const bajos = await tx
      .select({ productoId: p.id, producto: p.nombre, variante: v.nombre, stock: s.stock, minimo: v.stockMinimo })
      .from(v)
      .innerJoin(p, eq(p.id, v.productoId))
      .innerJoin(s, eq(s.varianteId, v.id))
      .where(and(eq(v.activa, true), lte(s.stock, v.stockMinimo)))
      .orderBy(asc(s.stock), asc(p.nombre))
      .limit(5);
    return { ...rows[0], bajos };
  });

  const tarjetas = [
    { titulo: "Productos", valor: productos, href: puedeCatalogo ? `/panel/${slug}/productos` : null },
    { titulo: "Con stock bajo", valor: stockBajo, href: puedeInventario ? `/panel/${slug}/inventario?bajo=1` : null },
    { titulo: "Movimientos hoy", valor: movimientosHoy, href: puedeInventario ? `/panel/${slug}/inventario` : null },
    ...(esDueno
      ? [{ titulo: "Ventas, últimos 7 días", valor: formatoMoneda(ventasSemana, tienda.moneda), href: `/panel/${slug}/reportes` }]
      : []),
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
      <div className={esDueno ? "grid grid-cols-2 gap-4 lg:grid-cols-4" : "grid gap-4 sm:grid-cols-3"}>
        {tarjetas.map((t) => {
          const tarjeta = (
            <Card className={t.href ? "hover:bg-muted/40 transition-colors" : undefined}>
              <CardHeader>
                <CardDescription>{t.titulo}</CardDescription>
                <CardTitle className="text-2xl tabular-nums sm:text-3xl">{t.valor}</CardTitle>
              </CardHeader>
            </Card>
          );
          return t.href ? (
            <Link key={t.titulo} href={t.href}>
              {tarjeta}
            </Link>
          ) : (
            <div key={t.titulo}>{tarjeta}</div>
          );
        })}
      </div>
      {bajos.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle>Por reponer</CardTitle>
            {puedeInventario && (
              <Link className="text-muted-foreground hover:text-foreground -my-2 inline-flex min-h-11 items-center text-sm underline" href={`/panel/${slug}/inventario?bajo=1`}>
                {stockBajo > bajos.length ? `Ver los ${stockBajo}` : "Ver inventario"}
              </Link>
            )}
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {bajos.map((b, i) => (
                <li key={i} className="flex items-center justify-between gap-3 text-sm">
                  {puedeCatalogo ? (
                    <Link href={`/panel/${slug}/productos/${b.productoId}`} className="block min-h-11 min-w-0 flex-1 truncate py-3 hover:underline">
                      {b.producto} {b.variante !== "Única" && <span className="text-muted-foreground">({b.variante})</span>}
                    </Link>
                  ) : (
                    <span className="block min-h-11 min-w-0 flex-1 truncate py-3">
                      {b.producto} {b.variante !== "Única" && <span className="text-muted-foreground">({b.variante})</span>}
                    </span>
                  )}
                  <span className="shrink-0 tabular-nums">
                    <Badge variant={b.stock <= 0 ? "destructive" : "warning"}>{b.stock <= 0 ? "Agotado" : `Quedan ${b.stock}`}</Badge>{" "}
                    <span className="text-muted-foreground text-xs">mín. {b.minimo}</span>
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      {productos === 0 && (
        <Card>
          <CardContent>
            {puedeCatalogo ? (
              <>
                Aún no tienes productos.{" "}
                <Link className="underline" href={`/panel/${slug}/productos/nuevo`}>
                  Crea el primero
                </Link>
                .
              </>
            ) : (
              "Aún no tienes productos."
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
