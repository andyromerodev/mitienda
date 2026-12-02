import type { Metadata } from "next";
import { asc, eq, sql } from "drizzle-orm";
import { conTienda, schema } from "@/db";
import { requireMiembro, suscripcionVigente } from "@/lib/acceso";
import { PRECIO_VIGENTE } from "@/lib/ventas";
import { Caja, type ProductoCaja } from "@/components/caja/caja";
import { PestanasCaja } from "@/components/caja/pestanas-caja";

export const metadata: Metadata = { title: "Caja" };

const { productos: p, variantes: v, stockVariantes: s, imagenesProducto: img } = schema;

export default async function PaginaCaja({ params }: PageProps<"/panel/[slug]/caja">) {
  const { slug } = await params;
  const { tienda } = await requireMiembro(slug);

  // El catálogo completo viaja al navegador: la búsqueda y el lector de códigos responden al instante.
  const filas = await conTienda(tienda.id, (tx) =>
    tx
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
      .limit(3000),
  );

  const catalogo: ProductoCaja[] = filas.map((f) => ({
    ...f,
    precio: Number(f.precio),
    precioVenta: Number(f.precioVenta),
  }));

  return (
    <div className="space-y-4">
      <PestanasCaja slug={slug} />
      <Caja slug={slug} tiendaId={tienda.id} catalogo={catalogo} bloqueada={!suscripcionVigente(tienda)} moneda={tienda.moneda} />
    </div>
  );
}
