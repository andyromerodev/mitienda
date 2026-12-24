import { and, asc, eq, lte, sql } from "drizzle-orm";
import { conTienda, schema } from "@/db";
import { miembroApi } from "@/lib/api-app";
import { createResumenGet, type ResumenData } from "@/features/store-membership/application/app-api-handlers";

const { variantes: v, productos: p, stockVariantes: s } = schema;

async function cargarResumen(tiendaId: string, timeZone: string): Promise<ResumenData> {
  return conTienda(tiendaId, async (tx) => {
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
}

/** GET /api/app/tiendas/[slug]/resumen → los mismos números que el resumen del panel web. */
export const GET = createResumenGet({ miembroApi, cargarResumen });
