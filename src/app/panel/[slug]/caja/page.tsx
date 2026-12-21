import type { Metadata } from "next";
import { and, asc, eq, sql } from "drizzle-orm";
import { conTienda, schema } from "@/db";
import type { PriceListRule, VariantPriceOverride } from "@/features/pricing/domain/price-list";
import { rolesForPosSales } from "@/features/store-membership/domain/write-permissions";
import { canManageCatalog } from "@/lib/rbac";
import { requireMiembro, suscripcionVigente } from "@/lib/acceso";
import { PRECIO_VIGENTE } from "@/lib/ventas";
import { Caja, type ProductoCaja } from "@/components/caja/caja";
import { PestanasCaja } from "@/components/caja/pestanas-caja";

export const metadata: Metadata = { title: "Caja" };

const { productos: p, variantes: v, stockVariantes: s, imagenesProducto: img, listasPrecios: lp, preciosVariante: pv } = schema;

export default async function PaginaCaja({ params }: PageProps<"/panel/[slug]/caja">) {
  const { slug } = await params;
  const { tienda, rol } = await requireMiembro(slug, rolesForPosSales());

  const [filas, listasFilas, overridesFilas] = await conTienda(tienda.id, async (tx) => {
    const f = await tx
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
        stock: sql<number>`coalesce(${s.stock}, 0)::int`,
        imagen: sql<string | null>`(select ${img.url} from ${img} where ${img.productoId} = ${p.id} order by ${img.orden} limit 1)`,
      })
      .from(v)
      .innerJoin(p, eq(p.id, v.productoId))
      .leftJoin(s, eq(s.varianteId, v.id))
      .where(eq(v.activa, true))
      .orderBy(asc(p.nombre), asc(v.orden), asc(v.createdAt))
      .limit(3000);

    const ls = await tx
      .select()
      .from(lp)
      .where(and(eq(lp.tiendaId, tienda.id), eq(lp.activa, true)))
      .orderBy(asc(lp.createdAt));

    const ovs = await tx.select().from(pv).where(eq(pv.tiendaId, tienda.id));
    return [f, ls, ovs] as const;
  });

  const listasPrecios: PriceListRule[] = listasFilas.map((l) => ({
    id: l.id,
    nombre: l.nombre,
    tipo: l.tipo,
    descuentoPorcentaje: l.descuentoPorcentaje != null ? Number(l.descuentoPorcentaje) : null,
    cantidadMinima: l.cantidadMinima,
    activa: l.activa,
  }));

  const preciosVariante: VariantPriceOverride[] = overridesFilas.map((o) => ({
    listaPrecioId: o.listaPrecioId,
    varianteId: o.varianteId,
    precio: Number(o.precio),
    cantidadMinima: o.cantidadMinima,
  }));

  const catalogo: ProductoCaja[] = filas.map((f) => ({
    ...f,
    precio: Number(f.precio),
    precioVenta: Number(f.precioVenta),
  }));

  return (
    <div className="space-y-4">
      <PestanasCaja slug={slug} />
      <Caja
        slug={slug}
        tiendaId={tienda.id}
        catalogo={catalogo}
        listasPrecios={listasPrecios}
        preciosVariante={preciosVariante}
        bloqueada={!suscripcionVigente(tienda)}
        moneda={tienda.moneda}
        pais={tienda.pais}
        puedeGestionarCatalogo={canManageCatalog(rol)}
      />
    </div>
  );
}
