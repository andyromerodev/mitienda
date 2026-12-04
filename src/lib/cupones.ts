import "server-only";
import { and, count, eq, ne, sql } from "drizzle-orm";
import { schema, type Tx } from "@/db";
import type { Cupon } from "@/db/schema";
import { formatoMoneda, formatoFecha } from "@/lib/utils";

/**
 * Cupones de descuento. Reglas:
 * - Se aplican al subtotal ya calculado con precios de oferta (se acumulan con la oferta).
 * - Un uso = una venta no anulada con ese cupon_id; anular la venta libera el uso.
 * - Todo se valida en el servidor dentro de conTienda (RLS por tienda).
 */

export const MAX_CUPONES_POR_TIENDA = 50;

/** "verano 10" -> "VERANO10". Solo letras, números y guiones. */
export function normalizarCodigo(codigo: string): string {
  return codigo
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "");
}

/** Descuento en moneda (redondeado a céntimos), nunca mayor que el subtotal. */
export function calcularDescuento(cupon: Pick<Cupon, "tipo" | "valor">, subtotal: number): number {
  const cent = Math.round(subtotal * 100);
  const desc =
    cupon.tipo === "porcentaje"
      ? Math.round((cent * Math.min(100, Number(cupon.valor))) / 100)
      : Math.round(Number(cupon.valor) * 100);
  return Math.max(0, Math.min(cent, desc)) / 100;
}

/** "10% de descuento" / "S/ 5.00 de descuento" + condiciones. */
export function describirCupon(c: Pick<Cupon, "tipo" | "valor" | "minimo">, moneda = "PEN"): string {
  const base = c.tipo === "porcentaje" ? `${Number(c.valor)}% de descuento` : `${formatoMoneda(c.valor, moneda)} de descuento`;
  return c.minimo && Number(c.minimo) > 0 ? `${base} en compras desde ${formatoMoneda(c.minimo, moneda)}` : base;
}

export type EstadoCupon = "activo" | "pausado" | "programado" | "vencido" | "agotado";

export function estadoCupon(c: Pick<Cupon, "activo" | "desde" | "hasta" | "maxUsos">, usos: number, ahora = new Date()): EstadoCupon {
  if (!c.activo) return "pausado";
  if (c.hasta && c.hasta.getTime() <= ahora.getTime()) return "vencido";
  if (c.maxUsos != null && usos >= c.maxUsos) return "agotado";
  if (c.desde && c.desde.getTime() > ahora.getTime()) return "programado";
  return "activo";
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
    case "programado":
      return { ok: false, error: `Ese cupón vale desde el ${formatoFecha(cupon.desde)}.` };
  }
  if (cupon.minimo && subtotal < Number(cupon.minimo)) {
    return { ok: false, error: `Este cupón vale en compras desde ${formatoMoneda(cupon.minimo, moneda)}.` };
  }
  const descuento = calcularDescuento(cupon, subtotal);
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
