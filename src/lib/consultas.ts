import "server-only";
import { and, asc, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { conTienda, schema, type Tx } from "@/db";

const { productos, variantes, stockVariantes, imagenesProducto, categorias } = schema;

/** Listado de productos con precio mínimo, stock total e imagen principal. */
export async function listarProductos(tx: Tx, opciones: { q?: string; soloPublicados?: boolean; categoriaSlug?: string; limite?: number; desde?: number; ids?: string[]; soloOferta?: boolean } = {}) {
  const filtros: SQL[] = [];
  if (opciones.soloPublicados) filtros.push(eq(productos.publicado, true));
  // An empty list matches nothing.
  if (opciones.ids) filtros.push(inArray(productos.id, opciones.ids));
  // Same rule as the `oferta` column below.
  if (opciones.soloOferta) {
    filtros.push(
      sql`(${productos.ofertaHasta} is null or ${productos.ofertaHasta} > now()) and exists (select 1 from ${variantes} vo where vo.producto_id = ${productos.id} and vo.activa and vo.precio_oferta > 0 and vo.precio_oferta < vo.precio)`,
    );
  }
  if (opciones.q) {
    const q = `%${opciones.q}%`;
    filtros.push(
      or(
        ilike(productos.nombre, q),
        ilike(productos.marca, q),
        // Busca también dentro de los atributos (ej. "compatible con: Honda CG")
        sql`${productos.atributos}::text ilike ${q}`,
        sql`exists (select 1 from ${variantes} vv where vv.producto_id = ${productos.id} and (vv.sku ilike ${q} or vv.codigo_barras = ${opciones.q}))`,
      )!,
    );
  }
  if (opciones.categoriaSlug) {
    filtros.push(sql`${productos.categoriaId} = (select id from ${categorias} where slug = ${opciones.categoriaSlug})`);
  }

  return tx
    .select({
      id: productos.id,
      nombre: productos.nombre,
      slug: productos.slug,
      marca: productos.marca,
      publicado: productos.publicado,
      categoria: categorias.nombre,
      precioMin: sql<string | null>`min(${variantes.precio}) filter (where ${variantes.activa})`,
      precioMax: sql<string | null>`max(${variantes.precio}) filter (where ${variantes.activa})`,
      /** Precio de oferta vigente más bajo (null si no hay oferta). */
      oferta: sql<string | null>`case when ${productos.ofertaHasta} is null or ${productos.ofertaHasta} > now() then min(${variantes.precioOferta}) filter (where ${variantes.activa} and ${variantes.precioOferta} < ${variantes.precio}) end`,
      stock: sql<number>`coalesce(sum(${stockVariantes.stock}) filter (where ${variantes.activa}), 0)::int`,
      numVariantes: sql<number>`count(${variantes.id})::int`,
      imagen: sql<string | null>`(select ${imagenesProducto.url} from ${imagenesProducto} where ${imagenesProducto.productoId} = ${productos.id} order by ${imagenesProducto.orden} limit 1)`,
    })
    .from(productos)
    .leftJoin(categorias, eq(categorias.id, productos.categoriaId))
    .leftJoin(variantes, eq(variantes.productoId, productos.id))
    .leftJoin(stockVariantes, eq(stockVariantes.varianteId, variantes.id))
    .where(filtros.length ? and(...filtros) : undefined)
    .groupBy(productos.id, categorias.nombre)
    .orderBy(desc(productos.createdAt), desc(productos.id))
    .limit(opciones.limite ?? 200)
    .offset(opciones.desde ?? 0);
}

/** Producto con variantes (y su stock), imágenes y categoría. */
export async function obtenerProducto(tx: Tx, where: { id?: string; slug?: string }) {
  const cond = where.id ? eq(productos.id, where.id) : eq(productos.slug, where.slug!);
  const [fila] = await tx
    .select({ producto: productos, categoria: categorias.nombre })
    .from(productos)
    .leftJoin(categorias, eq(categorias.id, productos.categoriaId))
    .where(cond)
    .limit(1);
  if (!fila) return null;
  const [vars, imgs] = await Promise.all([
    tx
      .select({ variante: variantes, stock: sql<number>`coalesce(${stockVariantes.stock}, 0)::int` })
      .from(variantes)
      .leftJoin(stockVariantes, eq(stockVariantes.varianteId, variantes.id))
      .where(eq(variantes.productoId, fila.producto.id))
      .orderBy(asc(variantes.orden), asc(variantes.createdAt)),
    tx.select().from(imagenesProducto).where(eq(imagenesProducto.productoId, fila.producto.id)).orderBy(asc(imagenesProducto.orden)),
  ]);
  return { ...fila.producto, categoria: fila.categoria, variantes: vars.map((v) => ({ ...v.variante, stock: v.stock })), imagenes: imgs };
}

export async function listarCategorias(tx: Tx) {
  return tx.select().from(categorias).orderBy(asc(categorias.orden), asc(categorias.nombre));
}

/** Pedidos de WhatsApp sin confirmar (contador de la navegación del panel). */
export async function contarPedidosPendientes(tiendaId: string): Promise<number> {
  try {
    return await conTienda(tiendaId, async (tx) => {
      const [{ n }] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(schema.ventas)
        .where(and(eq(schema.ventas.canal, "whatsapp"), eq(schema.ventas.estado, "pendiente")));
      return n;
    });
  } catch {
    return 0; // el contador nunca debe tumbar el panel
  }
}
