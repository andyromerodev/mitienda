import { and, asc, eq, exists, gt, or, sql, type SQL } from "drizzle-orm";
import { conTienda, schema, type Tx } from "@/db";
import { miembroApi } from "@/lib/api-app";
import { PRECIO_VIGENTE } from "@/lib/ventas";
import {
  createCatalogoGet,
  type CatalogData,
  type CatalogQuery,
} from "@/features/catalog/application/app-catalog-handler";

const {
  productos: p,
  variantes: v,
  stockVariantes: s,
  imagenesProducto: img,
  listasPrecios: lp,
  preciosVariante: pv,
  movimientosInventario: m,
} = schema;

/**
 * A variant belongs to the delta when its product changed, the variant itself
 * changed, or it has an inventory movement after the cursor (mirrors
 * `isCatalogChangeAfter` in catalog-delta.ts). Inactive variants are included
 * so the app can hide them.
 */
function deltaFilter(updatedAfter: Date, tx: Tx): SQL | undefined {
  return or(
    gt(p.updatedAt, updatedAfter),
    gt(v.updatedAt, updatedAfter),
    exists(
      tx
        .select({ uno: sql`1` })
        .from(m)
        .where(and(eq(m.varianteId, v.id), gt(m.createdAt, updatedAfter))),
    ),
  );
}

async function cargarCatalogo(tiendaId: string, query: CatalogQuery): Promise<CatalogData> {
  const { updatedAfter, desde, limite } = query;
  return conTienda(tiendaId, async (tx) => {
    const productos = await tx
      .select({
        varianteId: v.id,
        productoId: p.id,
        producto: p.nombre,
        marca: p.marca,
        variante: v.nombre,
        sku: v.sku,
        codigoBarras: v.codigoBarras,
        precio: v.precio,
        precioVenta: PRECIO_VIGENTE,
        activa: v.activa,
        publicado: p.publicado,
        stock: sql<number>`coalesce(${s.stock}, 0)::int`,
        imagen: sql<string | null>`(select ${img.url} from ${img} where ${img.productoId} = ${p.id} order by ${img.orden} limit 1)`,
        updatedAt: p.updatedAt,
      })
      .from(v)
      .innerJoin(p, eq(p.id, v.productoId))
      .leftJoin(s, eq(s.varianteId, v.id))
      .where(updatedAfter ? deltaFilter(updatedAfter, tx) : undefined)
      .orderBy(asc(p.nombre), asc(v.orden), asc(v.createdAt), asc(v.id))
      .limit(limite)
      .offset(desde);

    // Every variant that still exists in the store, including inactive ones, on every page.
    const filasVarianteIds = await tx
      .select({ id: v.id })
      .from(v)
      .orderBy(asc(v.id));
    const varianteIds = filasVarianteIds.map((fila) => fila.id);

    const listasPrecios = await tx
      .select({
        id: lp.id,
        nombre: lp.nombre,
        tipo: lp.tipo,
        descuentoPorcentaje: lp.descuentoPorcentaje,
        cantidadMinima: lp.cantidadMinima,
        activa: lp.activa,
      })
      .from(lp)
      .where(and(eq(lp.tiendaId, tiendaId), eq(lp.activa, true)))
      .orderBy(asc(lp.createdAt));

    const preciosVariante = await tx
      .select({
        listaPrecioId: pv.listaPrecioId,
        varianteId: pv.varianteId,
        precio: pv.precio,
        cantidadMinima: pv.cantidadMinima,
      })
      .from(pv)
      .where(eq(pv.tiendaId, tiendaId));

    return { productos, varianteIds, listasPrecios, preciosVariante };
  });
}

/**
 * GET /api/app/tiendas/[slug]/catalogo?updatedAfter=<ISO>&desde=<offset>
 * Returns delta-friendly catalog, active price lists, and country/payment config for offline SQLite storage.
 */
export const GET = createCatalogoGet({
  miembroApi,
  cargarCatalogo,
  now: () => new Date(),
});
