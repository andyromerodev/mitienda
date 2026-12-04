"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { conTienda } from "@/db";
import { requireMiembro } from "@/lib/acceso";
import { frenarRafagas } from "@/lib/limites";
import { type EstadoAccion, esErrorDeNext, mensajeDeError } from "@/lib/acciones";
import { anularVenta, confirmarVenta } from "@/lib/ventas";
import { VALORES_METODO_PAGO } from "@/lib/metodos-pago";

const metodo = z.object({ metodoPago: z.enum(VALORES_METODO_PAGO, "Elige cómo te pagaron") });

/** Confirma un pedido de WhatsApp: pasa a pagada y descuenta stock (src/lib/ventas.ts). */
export async function confirmarPedido(slug: string, ventaId: string, _: EstadoAccion, datos: FormData): Promise<EstadoAccion> {
  try {
    const { tienda, usuario } = await requireMiembro(slug);
    await frenarRafagas(usuario.id);
    const r = metodo.safeParse(Object.fromEntries(datos));
    if (!r.success) return { error: r.error.issues[0].message };
    await conTienda(tienda.id, (tx) => confirmarVenta(tx, { tiendaId: tienda.id, ventaId, metodoPago: r.data.metodoPago, usuarioId: usuario.id }));
    revalidatePath(`/panel/${slug}`, "layout");
    return { ok: "Pedido confirmado. El stock ya se descontó." };
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
}

/** Anula un pedido de WhatsApp (src/lib/ventas.ts). */
export async function anularPedido(slug: string, ventaId: string, _: EstadoAccion, _datos: FormData): Promise<EstadoAccion> {
  try {
    const { tienda, usuario } = await requireMiembro(slug);
    await frenarRafagas(usuario.id);
    await conTienda(tienda.id, (tx) => anularVenta(tx, { tiendaId: tienda.id, ventaId, usuarioId: usuario.id }));
    revalidatePath(`/panel/${slug}`, "layout");
    return { ok: "Pedido anulado." };
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
}
