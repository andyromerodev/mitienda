"use server";

import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/acceso";
import { type EstadoAccion, esErrorDeNext, mensajeDeError } from "@/lib/acciones";

/** Aprueba un pago: activa la tienda y extiende el plan desde hoy o desde el vencimiento vigente. */
export async function aprobarPago(pagoId: string, _: EstadoAccion): Promise<EstadoAccion> {
  try {
    const admin = await requireAdmin();
    await db().transaction(async (tx) => {
      const [pago] = await tx
        .select()
        .from(schema.pagosSuscripcion)
        .where(and(eq(schema.pagosSuscripcion.id, pagoId), eq(schema.pagosSuscripcion.estado, "pendiente")))
        .for("update");
      if (!pago) throw new Error("El pago ya fue revisado.");
      await tx
        .update(schema.pagosSuscripcion)
        .set({ estado: "aprobado", revisadoPor: admin.id, revisadoEn: new Date() })
        .where(eq(schema.pagosSuscripcion.id, pagoId));
      await tx
        .update(schema.tiendas)
        .set({
          planId: pago.planId,
          estado: "activa",
          planVenceEn: sql`greatest(coalesce(${schema.tiendas.planVenceEn}, now()), now()) + make_interval(months => ${pago.meses})`,
        })
        .where(eq(schema.tiendas.id, pago.tiendaId));
    });
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath("/admin/pagos");
  return { ok: "Pago aprobado y plan activado." };
}

export async function rechazarPago(pagoId: string, _: EstadoAccion, datos: FormData): Promise<EstadoAccion> {
  try {
    const admin = await requireAdmin();
    const nota = String(datos.get("nota") ?? "").trim() || "No pudimos verificar el pago.";
    const filas = await db()
      .update(schema.pagosSuscripcion)
      .set({ estado: "rechazado", notaAdmin: nota, revisadoPor: admin.id, revisadoEn: new Date() })
      .where(and(eq(schema.pagosSuscripcion.id, pagoId), eq(schema.pagosSuscripcion.estado, "pendiente")))
      .returning({ id: schema.pagosSuscripcion.id });
    if (filas.length === 0) return { error: "El pago ya fue revisado." };
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath("/admin/pagos");
  return { ok: "Pago rechazado." };
}

export async function cambiarEstadoTienda(tiendaId: string, estado: "activa" | "suspendida", _: EstadoAccion): Promise<EstadoAccion> {
  try {
    await requireAdmin();
    await db().update(schema.tiendas).set({ estado }).where(eq(schema.tiendas.id, tiendaId));
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath("/admin/tiendas");
  return { ok: estado === "suspendida" ? "Tienda suspendida." : "Tienda reactivada." };
}
