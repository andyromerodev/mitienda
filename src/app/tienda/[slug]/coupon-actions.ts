"use server";

import { headers } from "next/headers";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { conTienda, schema as db } from "@/db";
import { MAX_LINE_QUANTITY, MAX_ORDER_LINES, currentPrice, linesTotal } from "@/features/cart/domain/order";
import { getTiendaPorSlug, suscripcionVigente } from "@/lib/acceso";
import { evaluarCupon } from "@/lib/cupones";
import { permitirPedidoVitrina } from "@/lib/limites";

const schema = z.object({
  code: z.string().trim().min(1, "Escribe el código del cupón").max(40),
  lines: z
    .array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY) }))
    .min(1, "Tu pedido está vacío")
    .max(MAX_ORDER_LINES),
});

export type CouponPreview = { ok: true; code: string; description: string; discount: number } | { ok: false; error: string };

/** Coupon preview for the cart. The final discount is recalculated when the order is saved. */
export async function previewCoupon(slug: string, input: z.input<typeof schema>): Promise<CouponPreview> {
  try {
    const parsed = schema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

    const shop = await getTiendaPorSlug(slug);
    if (!shop || !suscripcionVigente(shop)) return { ok: false, error: "Esta tienda no está recibiendo pedidos." };

    // Same throttle as orders, with its own key: stops brute forcing codes.
    const clientId = (await headers()).get("cf-connecting-ip") ?? "sin-ip";
    if (!(await permitirPedidoVitrina(`cupon:${shop.id}:${clientId}`))) {
      return { ok: false, error: "Probaste varios cupones seguidos. Espera un minuto." };
    }

    const quantities = new Map<string, number>();
    for (const l of parsed.data.lines) quantities.set(l.variantId, (quantities.get(l.variantId) ?? 0) + l.quantity);

    const { variantes: v, productos: p } = db;
    return await conTienda(shop.id, async (tx): Promise<CouponPreview> => {
      const rows = await tx
        .select({ id: v.id, price: v.precio, offerPrice: v.precioOferta, offerUntil: p.ofertaHasta })
        .from(v)
        .innerJoin(p, eq(p.id, v.productoId))
        .where(and(inArray(v.id, [...quantities.keys()]), eq(v.activa, true), eq(p.publicado, true)));
      const subtotal = linesTotal(
        rows.map((r) => ({ price: currentPrice(r.price, r.offerPrice, r.offerUntil).price, quantity: quantities.get(r.id)! })),
      );
      if (subtotal <= 0) return { ok: false, error: "Tu pedido está vacío." };
      const evaluated = await evaluarCupon(tx, { codigo: parsed.data.code, subtotal, moneda: shop.moneda });
      if (!evaluated.ok) return { ok: false, error: evaluated.error };
      return { ok: true, code: evaluated.codigo, description: evaluated.descripcion, discount: evaluated.descuento };
    });
  } catch (error) {
    console.error("previewCoupon", error);
    return { ok: false, error: "No pudimos revisar el cupón. Inténtalo de nuevo." };
  }
}
