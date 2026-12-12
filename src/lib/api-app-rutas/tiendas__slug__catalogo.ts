import { and, asc, eq, gt, sql } from "drizzle-orm";
import { conTienda, schema } from "@/db";
import { ErrorApi, json, miembroApi, ruta } from "@/lib/api-app";
import { getCountryConfig } from "@/lib/countries";
import { paymentMethodsForCountry } from "@/lib/metodos-pago";
import { PRECIO_VIGENTE } from "@/lib/ventas";

const { productos: p, variantes: v, stockVariantes: s, imagenesProducto: img, listasPrecios: lp, preciosVariante: pv } = schema;

type Ctx = { params: Promise<{ slug: string }> };

/**
 * GET /api/app/tiendas/[slug]/catalogo?updatedAfter=<ISO>
 * Returns delta-friendly catalog, active price lists, and country/payment config for offline SQLite storage.
 */
export const GET = ruta(async (req, { params }: Ctx) => {
  const { slug } = await params;
  const { tienda, rol } = await miembroApi(req, slug);

  const url = new URL(req.url);
  const rawAfter = url.searchParams.get("updatedAfter");
  let updatedAfter: Date | null = null;
  if (rawAfter) {
    const parsed = new Date(rawAfter);
    if (Number.isNaN(parsed.getTime())) throw new ErrorApi(400, "Parámetro updatedAfter inválido.");
    updatedAfter = parsed;
  }

  const serverTime = new Date().toISOString();
  const countryConfig = getCountryConfig(tienda.pais);

  const [productos, listasPrecios, preciosVariante] = await conTienda(tienda.id, async (tx) => {
    const prods = await tx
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
      .where(updatedAfter ? gt(p.updatedAt, updatedAfter) : undefined)
      .orderBy(asc(p.nombre), asc(v.orden), asc(v.createdAt))
      .limit(3000);

    const listas = await tx
      .select({
        id: lp.id,
        nombre: lp.nombre,
        tipo: lp.tipo,
        descuentoPorcentaje: lp.descuentoPorcentaje,
        cantidadMinima: lp.cantidadMinima,
        activa: lp.activa,
      })
      .from(lp)
      .where(and(eq(lp.tiendaId, tienda.id), eq(lp.activa, true)))
      .orderBy(asc(lp.createdAt));

    const overrides = await tx
      .select({
        listaPrecioId: pv.listaPrecioId,
        varianteId: pv.varianteId,
        precio: pv.precio,
        cantidadMinima: pv.cantidadMinima,
      })
      .from(pv)
      .where(eq(pv.tiendaId, tienda.id));

    return [prods, listas, overrides] as const;
  });

  return json({
    serverTime,
    delta: Boolean(updatedAfter),
    tienda: {
      id: tienda.id,
      slug: tienda.slug,
      nombre: tienda.nombre,
      pais: countryConfig.code,
      moneda: tienda.moneda,
      locale: countryConfig.locale,
      timeZone: countryConfig.timeZone,
      rol,
    },
    metodosPago: paymentMethodsForCountry(countryConfig.code),
    productos: productos.map((item) => ({
      ...item,
      precio: Number(item.precio),
      precioVenta: Number(item.precioVenta),
    })),
    listasPrecios: listasPrecios.map((l) => ({
      ...l,
      descuentoPorcentaje: l.descuentoPorcentaje != null ? Number(l.descuentoPorcentaje) : null,
    })),
    preciosVariante: preciosVariante.map((o) => ({
      ...o,
      precio: Number(o.precio),
    })),
  });
});
