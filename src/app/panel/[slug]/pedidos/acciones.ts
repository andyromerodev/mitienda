"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireMiembro, suscripcionVigente } from "@/lib/acceso";
import { frenarRafagas } from "@/lib/limites";
import { type EstadoAccion, esErrorDeNext, mensajeDeError } from "@/lib/acciones";
import { VALORES_METODO_PAGO } from "@/lib/metodos-pago";
import { ConfirmOrderUseCase } from "@/features/orders/application/confirm-order";
import { CancelOrderUseCase } from "@/features/orders/application/cancel-order";
import { rolesForOrders } from "@/features/orders/domain/order";
import { DrizzleOrderTransitionRepositoryImpl } from "@/features/orders/infrastructure/drizzle-order-transition-repository";

const metodo = z.object({ metodoPago: z.enum(VALORES_METODO_PAGO, "Elige cómo te pagaron") });

/** Confirms a pending online order: becomes paid and discounts stock (src/lib/ventas.ts). */
export async function confirmarPedido(slug: string, ventaId: string, _: EstadoAccion, datos: FormData): Promise<EstadoAccion> {
  try {
    const { tienda, usuario, rol } = await requireMiembro(slug, rolesForOrders());
    await frenarRafagas(usuario.id);
    const r = metodo.safeParse(Object.fromEntries(datos));
    if (!r.success) return { error: r.error.issues[0].message };
    const result = await new ConfirmOrderUseCase(new DrizzleOrderTransitionRepositoryImpl()).execute({
      tiendaId: tienda.id,
      rol,
      orderId: ventaId,
      metodoPago: r.data.metodoPago,
      usuarioId: usuario.id,
      planActive: suscripcionVigente(tienda),
    });
    if (!result.ok) return { error: result.error };
    revalidatePath(`/panel/${slug}`, "layout");
    return { ok: "Pedido confirmado. El stock ya se descontó." };
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
}

/** Cancels a pending online order (src/lib/ventas.ts). */
export async function anularPedido(slug: string, ventaId: string, _: EstadoAccion, _datos: FormData): Promise<EstadoAccion> {
  try {
    const { tienda, usuario, rol } = await requireMiembro(slug, rolesForOrders());
    await frenarRafagas(usuario.id);
    const result = await new CancelOrderUseCase(new DrizzleOrderTransitionRepositoryImpl()).execute({
      tiendaId: tienda.id,
      rol,
      orderId: ventaId,
      usuarioId: usuario.id,
      planActive: suscripcionVigente(tienda),
    });
    if (!result.ok) return { error: result.error };
    revalidatePath(`/panel/${slug}`, "layout");
    return { ok: "Pedido anulado." };
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
}
