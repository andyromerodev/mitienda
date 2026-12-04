"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { placeOrder, type PlaceOrderResult } from "@/features/cart/application/place-order";
import { MAX_LINE_QUANTITY, MAX_ORDER_LINES } from "@/features/cart/domain/order";
import { orderPorts } from "@/features/cart/infrastructure/order-ports";

const text = (max: number) => z.string().trim().max(max, `Usa como máximo ${max} caracteres`);

const schema = z.object({
  customer: z
    .object({
      name: text(80).min(1, "Escribe tu nombre"),
      phone: text(30),
      fulfillment: z.enum(["delivery", "recojo"]),
      address: text(300),
      note: text(500),
    })
    .refine((c) => c.fulfillment !== "delivery" || c.address.length > 0, { message: "Escribe la dirección de entrega", path: ["address"] }),
  lines: z
    .array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY) }))
    .min(1, "Tu pedido está vacío")
    .max(MAX_ORDER_LINES, `Máximo ${MAX_ORDER_LINES} productos por pedido`),
  /** Revalidated here even if the cart already showed it. */
  coupon: text(40).optional(),
});

export async function submitOrder(slug: string, draft: z.input<typeof schema>): Promise<PlaceOrderResult> {
  try {
    const parsed = schema.safeParse(draft);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message, fixable: true };
    const clientId = (await headers()).get("cf-connecting-ip") ?? "sin-ip";
    return await placeOrder(orderPorts, slug, clientId, parsed.data);
  } catch (error) {
    console.error("submitOrder", error);
    return { ok: false, error: "No pudimos guardar el pedido.", fixable: false };
  }
}
