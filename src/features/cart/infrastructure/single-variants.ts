import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { schema, type Tx } from "@/db";
import { currentPrice, variantName } from "../domain/order";

export type SingleVariant = {
  variantId: string;
  variant: string | null;
  price: string;
  compareAtPrice: string | null;
  stock: number;
};

/** Products with exactly one active variant, which can be added from the catalog. */
export async function findSingleVariants(tx: Tx, productIds: string[]): Promise<Map<string, SingleVariant>> {
  if (!productIds.length) return new Map();
  const { variantes: v, productos: p, stockVariantes: s } = schema;
  const rows = await tx
    .select({
      id: v.id,
      productId: v.productoId,
      name: v.nombre,
      price: v.precio,
      offerPrice: v.precioOferta,
      offerUntil: p.ofertaHasta,
      stock: sql<number>`coalesce(${s.stock}, 0)::int`,
    })
    .from(v)
    .innerJoin(p, eq(p.id, v.productoId))
    .leftJoin(s, eq(s.varianteId, v.id))
    .where(and(inArray(v.productoId, productIds), eq(v.activa, true)));

  const counts = new Map<string, number>();
  for (const row of rows) counts.set(row.productId, (counts.get(row.productId) ?? 0) + 1);
  return new Map(
    rows
      .filter((row) => counts.get(row.productId) === 1)
      .map((row) => [
        row.productId,
        { variantId: row.id, variant: variantName(row.name), stock: row.stock, ...currentPrice(row.price, row.offerPrice, row.offerUntil) },
      ]),
  );
}
