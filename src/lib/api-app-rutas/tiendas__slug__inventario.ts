import { and, asc, eq, ilike, lte, or, sql, type SQL } from "drizzle-orm";
import { conTienda, schema } from "@/db";
import { json, miembroApi, ruta } from "@/lib/api-app";

const { variantes: v, productos: p, stockVariantes: s, imagenesProducto: i } = schema;

type Ctx = { params: Promise<{ slug: string }> };

/**
 * GET /api/app/tiendas/[slug]/inventario?q=&bajo=1
 * Variantes activas con su producto, imagen, stock y stock mínimo.
 * `bajo=1` filtra las que están en o por debajo del mínimo (como la alerta del panel web).
 */
export const GET = ruta(async (req, { params }: Ctx) => {
  const { slug } = await params;
  const { tienda } = await miembroApi(req, slug);
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim();
  const soloBajo = url.searchParams.get("bajo") === "1";

  const filtros: SQL[] = [eq(v.activa, true)];
  if (soloBajo) filtros.push(lte(sql`coalesce(${s.stock}, 0)`, v.stockMinimo));
  if (q) {
    const patron = `%${q}%`;
    filtros.push(or(ilike(p.nombre, patron), ilike(v.nombre, patron), ilike(v.sku, patron), eq(v.codigoBarras, q))!);
  }

  const variantes = await conTienda(tienda.id, (tx) =>
    tx
      .select({
        varianteId: v.id,
        variante: v.nombre,
        sku: v.sku,
        productoId: p.id,
        producto: p.nombre,
        stock: sql<number>`coalesce(${s.stock}, 0)::int`,
        stockMinimo: v.stockMinimo,
        imagen: sql<string | null>`(select ${i.url} from ${i} where ${i.productoId} = ${p.id} order by ${i.orden} limit 1)`,
      })
      .from(v)
      .innerJoin(p, eq(p.id, v.productoId))
      .leftJoin(s, eq(s.varianteId, v.id))
      .where(and(...filtros))
      .orderBy(soloBajo ? asc(sql`coalesce(${s.stock}, 0)`) : asc(p.nombre), asc(v.orden))
      .limit(300),
  );
  return json({ variantes });
});
