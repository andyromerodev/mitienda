"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/acceso";
import { type EstadoAccion, esErrorDeNext, mensajeDeError } from "@/lib/acciones";
import { urlApp } from "@/lib/dominio";
import { DIAS_PRUEBA } from "@/lib/limites";
import { ApproveStoreUseCase } from "@/features/store-approval/application/approve-store";
import { ChangeStoreStatusUseCase } from "@/features/store-approval/application/change-store-status";
import { RejectStoreUseCase } from "@/features/store-approval/application/reject-store";
import { BrevoStoreApprovalMailerImpl } from "@/features/store-approval/infrastructure/brevo-store-approval-mailer";
import {
  DrizzleStoreApprovalRepositoryImpl,
  DrizzleStoreStatusRepositoryImpl,
} from "@/features/store-approval/infrastructure/drizzle-store-approval-repository";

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
  let result: EstadoAccion;
  try {
    await requireAdmin();
    result = await new ChangeStoreStatusUseCase(new DrizzleStoreStatusRepositoryImpl()).execute(tiendaId, estado);
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath("/admin/tiendas");
  return result;
}

export async function aprobarTienda(tiendaId: string, _: EstadoAccion): Promise<EstadoAccion> {
  let result: Awaited<ReturnType<ApproveStoreUseCase["execute"]>>;
  try {
    await requireAdmin();
    const useCase = new ApproveStoreUseCase(
      new DrizzleStoreApprovalRepositoryImpl(),
      new BrevoStoreApprovalMailerImpl(),
      {
        trialDays: DIAS_PRUEBA,
        panelUrlForSlug: (slug) => urlApp(`/panel/${slug}`),
      },
    );
    result = await useCase.execute(tiendaId);
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath("/admin/tiendas");
  if ("ok" in result && result.ok) {
    const tipo = result.warning ? "aviso" : "exito";
    redirect(`/admin/tiendas?estado=pendiente&aviso=${encodeURIComponent(result.ok)}&tipo=${tipo}`);
  }
  return result;
}

export async function rechazarTienda(tiendaId: string, _: EstadoAccion, datos: FormData): Promise<EstadoAccion> {
  let result: Awaited<ReturnType<RejectStoreUseCase["execute"]>>;
  try {
    await requireAdmin();
    const motivo = String(datos.get("motivo") ?? "");
    const useCase = new RejectStoreUseCase(
      new DrizzleStoreApprovalRepositoryImpl(),
      new BrevoStoreApprovalMailerImpl(),
    );
    result = await useCase.execute(tiendaId, motivo);
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath("/admin/tiendas");
  if ("ok" in result && result.ok) {
    const tipo = result.warning ? "aviso" : "exito";
    redirect(`/admin/tiendas?estado=pendiente&aviso=${encodeURIComponent(result.ok)}&tipo=${tipo}`);
  }
  return result;
}
