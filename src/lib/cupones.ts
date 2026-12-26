import { getCountryConfig } from "@/lib/countries";
import "server-only";
import { and, count, eq, ne, sql } from "drizzle-orm";
import { schema, type Tx } from "@/db";
import type { Cupon } from "@/db/schema";
import { formatoMoneda, formatoFecha } from "@/lib/utils";
import { couponStatus, discountFor, normalizeCode, type CouponStatus } from "@/features/cart/domain/coupon";

/**
 * Cupones de descuento. Reglas:
 * - Se aplican al subtotal ya calculado con precios de oferta (se acumulan con la oferta).
 * - Un uso = una venta no anulada con ese cupon_id; anular la venta libera el uso.
 * - Todo se valida en el servidor dentro de conTienda (RLS por tienda).
 */

// The admin panel still uses these Spanish names.
export const normalizarCodigo = normalizeCode;
export type EstadoCupon = CouponStatus;
export function estadoCupon(c: Pick<Cupon, "activo" | "desde" | "hasta" | "maxUsos">, usos: number, ahora = new Date()): EstadoCupon {
  return couponStatus({ active: c.activo, startsAt: c.desde, endsAt: c.hasta, maxUses: c.maxUsos }, usos, ahora);
}

export const MAX_CUPONES_POR_TIENDA = 50;

/** "10% de descuento" / "S/ 5.00 de descuento" + condiciones. */
export function describirCupon(c: Pick<Cupon, "tipo" | "valor" | "minimo">, moneda = "PEN"): string {
  const base = c.tipo === "porcentaje" ? `${Number(c.valor)}% de descuento` : `${formatoMoneda(c.valor, moneda)} de descuento`;
  return c.minimo && Number(c.minimo) > 0 ? `${base} en compras desde ${formatoMoneda(c.minimo, moneda)}` : base;
}

/** Usos de un cupón (ventas no anuladas). */
export async function usosCupon(tx: Tx, cuponId: string): Promise<number> {
  const [{ n }] = await tx
    .select({ n: count() })
    .from(schema.ventas)
    .where(and(eq(schema.ventas.cuponId, cuponId), ne(schema.ventas.estado, "anulada")));
  return n;
}

export type CuponEvaluado =
  | { ok: true; cupon: Cupon; codigo: string; descuento: number; descripcion: string }
  | { ok: false; error: string };

/**
 * Busca y valida un cupón para un subtotal. Con `bloquear`, toma un candado
 * sobre la fila (FOR UPDATE) para que dos pedidos simultáneos no superen max_usos.
 * Debe llamarse dentro de conTienda(tiendaId, ...).
 */
export async function evaluarCupon(
  tx: Tx,
  { codigo, subtotal, moneda = "PEN", bloquear = false }: { codigo: string; subtotal: number; moneda?: string; bloquear?: boolean },
): Promise<CuponEvaluado> {
  const limpio = normalizarCodigo(codigo);
  if (limpio.length < 3) return { ok: false, error: "Ese cupón no existe." };
  const consulta = tx.select().from(schema.cupones).where(eq(schema.cupones.codigo, limpio)).limit(1);
  const [cupon] = bloquear ? await consulta.for("update") : await consulta;
  if (!cupon) return { ok: false, error: "Ese cupón no existe." };

  const ahora = new Date();
  const usos = cupon.maxUsos != null ? await usosCupon(tx, cupon.id) : 0;
  switch (estadoCupon(cupon, usos, ahora)) {
    case "pausado":
      return { ok: false, error: "Ese cupón no está disponible." };
    case "vencido":
      return { ok: false, error: "Ese cupón ya venció." };
    case "agotado":
      return { ok: false, error: "Ese cupón ya se agotó." };
    case "programado": {
      const [shop] = await tx.select({ pais: schema.tiendas.pais }).from(schema.tiendas).where(eq(schema.tiendas.id, cupon.tiendaId));
      return { ok: false, error: `Ese cupón vale desde el ${formatoFecha(cupon.desde, getCountryConfig(shop?.pais).timeZone)}.` };
    }
  }
  if (cupon.minimo && subtotal < Number(cupon.minimo)) {
    return { ok: false, error: `Este cupón vale en compras desde ${formatoMoneda(cupon.minimo, moneda)}.` };
  }
  const descuento = discountFor({ type: cupon.tipo, value: cupon.valor }, subtotal);
  if (descuento <= 0) return { ok: false, error: "Este cupón no aplica a tu pedido." };
  return { ok: true, cupon, codigo: cupon.codigo, descuento, descripcion: describirCupon(cupon, moneda) };
}

/**
 * Registra el cupón en una venta recién creada (misma transacción):
 * guarda el descuento y deja `total` como el neto cobrado.
 */
export async function aplicarCuponAVenta(tx: Tx, { ventaId, cupon, descuento }: { ventaId: string; cupon: Cupon; descuento: number }) {
  const d = descuento.toFixed(2);
  await tx
    .update(schema.ventas)
    .set({
      descuento: d,
      total: sql`greatest(${schema.ventas.total} - ${d}::numeric, 0)`,
      cuponId: cupon.id,
      cuponCodigo: cupon.codigo,
    })
    .where(eq(schema.ventas.id, ventaId));
}
