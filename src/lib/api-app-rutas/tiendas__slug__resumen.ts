import { and, asc, eq, lte, sql } from "drizzle-orm";
import { conTienda, schema } from "@/db";
import { json, miembroApi, ruta } from "@/lib/api-app";
import { canViewFinancials } from "@/lib/rbac";

const { variantes: v, productos: p, stockVariantes: s } = schema;

type Ctx = { params: Promise<{ slug: string }> };

/** GET /api/app/tiendas/[slug]/resumen → los mismos números que el resumen del panel web. */
export const GET = ruta(async (req, { params }: Ctx) => {
  const { slug } = await params;
  const { tienda, rol } = await miembroApi(req, slug);

  const datos = await conTienda(tienda.id, async (tx) => {
    const { rows } = await tx.execute<{ productos: number; stockBajo: number; movimientosHoy: number; ventasSemana: number }>(sql`
      select
        (select count(*) from ${schema.productos})::int as "productos",
        (select count(*) from ${schema.variantes} v join ${schema.stockVariantes} s on s.variante_id = v.id
          where v.activa and s.stock <= v.stock_minimo)::int as "stockBajo",
        (select count(*) from ${schema.movimientosInventario}
          where created_at >= date_trunc('day', now() at time zone 'America/Lima') at time zone 'America/Lima')::int as "movimientosHoy",
        (select coalesce(sum(total), 0) from ${schema.ventas}
          where estado = 'pagada'
            and created_at >= (date_trunc('day', now() at time zone 'America/Lima') - interval '6 days') at time zone 'America/Lima')::float8 as "ventasSemana"
    `);
    const bajos = await tx
      .select({ productoId: p.id, varianteId: v.id, producto: p.nombre, variante: v.nombre, stock: s.stock, minimo: v.stockMinimo })
      .from(v)
      .innerJoin(p, eq(p.id, v.productoId))
      .innerJoin(s, eq(s.varianteId, v.id))
      .where(and(eq(v.activa, true), lte(s.stock, v.stockMinimo)))
      .orderBy(asc(s.stock), asc(p.nombre))
      .limit(5);
    return { ...rows[0], bajos };
  });

  // Las ventas solo las ve el dueño, igual que en la web.
  const { ventasSemana, ...resto } = datos;
  return json({ ...resto, ...(canViewFinancials(rol) ? { ventasSemana } : {}), moneda: tienda.moneda });
});
