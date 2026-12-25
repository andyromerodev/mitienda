"use server";

import { revalidatePath } from "next/cache";
import { count, eq } from "drizzle-orm";
import { z } from "zod";
import { conTienda, schema } from "@/db";
import { requireMiembro } from "@/lib/acceso";
import { getCountryConfig } from "@/lib/countries";
import { endOfDayInTimeZone, esFechaValida, startOfDayInTimeZone } from "@/lib/fechas";
import { type EstadoAccion, esErrorDeNext, mensajeDeError } from "@/lib/acciones";
import { MAX_CUPONES_POR_TIENDA, normalizarCodigo } from "@/lib/cupones";
import { exigirPlanVigente, frenarRafagas } from "@/lib/limites";

const vacioAUndefined = (v: unknown) => (v === "" || v == null ? undefined : v);
// "2026-12-31" -> start or end of that day in the store's time zone.
const fecha = (toInstant: (date: string) => Date) =>
  z.preprocess(
    (v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? toInstant(esFechaValida(v) ? v : "") : undefined),
    z.date().optional(),
  );

const esquemaCupon = (timeZone: string) => z
  .object({
    codigo: z
      .string()
      .transform(normalizarCodigo)
      .pipe(z.string().min(3, "El código debe tener al menos 3 letras o números").max(20, "Usa como máximo 20 caracteres")),
    tipo: z.enum(["porcentaje", "monto"], { message: "Elige el tipo de descuento" }),
    valor: z.coerce.number({ message: "Escribe el descuento" }).positive("El descuento debe ser mayor que 0").max(9_999_999),
    minimo: z.preprocess(vacioAUndefined, z.coerce.number().min(0, "El mínimo no puede ser negativo").max(9_999_999).optional()),
    desde: fecha((d) => (d ? startOfDayInTimeZone(d, timeZone) : new Date(Number.NaN))),
    hasta: fecha((d) => endOfDayInTimeZone(d, timeZone)),
    maxUsos: z.preprocess(vacioAUndefined, z.coerce.number().int("Los usos deben ser un número entero").min(1, "Al menos 1 uso").max(1_000_000).optional()),
    activo: z.preprocess((v) => v === "on", z.boolean()),
  })
  .refine((c) => c.tipo !== "porcentaje" || c.valor <= 100, { message: "El porcentaje va de 1 a 100", path: ["valor"] })
  .refine((c) => !c.desde || !c.hasta || c.desde <= c.hasta, { message: "La fecha de inicio es posterior a la de fin", path: ["hasta"] });

export async function crearCupon(slug: string, _: EstadoAccion, datos: FormData): Promise<EstadoAccion> {
  try {
    const { tienda, usuario } = await requireMiembro(slug, ["dueno"]);
    exigirPlanVigente(tienda);
    const r = esquemaCupon(getCountryConfig(tienda.pais).timeZone).safeParse(Object.fromEntries(datos));
    if (!r.success) return { error: r.error.issues[0].message };
    await frenarRafagas(usuario.id);
    const c = r.data;
    const error = await conTienda(tienda.id, async (tx) => {
      const [{ n }] = await tx.select({ n: count() }).from(schema.cupones);
      if (n >= MAX_CUPONES_POR_TIENDA) return `Puedes tener hasta ${MAX_CUPONES_POR_TIENDA} cupones. Borra alguno que ya no uses.`;
      const [existe] = await tx.select({ id: schema.cupones.id }).from(schema.cupones).where(eq(schema.cupones.codigo, c.codigo)).limit(1);
      if (existe) return `Ya tienes un cupón ${c.codigo}.`;
      await tx.insert(schema.cupones).values({
        tiendaId: tienda.id,
        codigo: c.codigo,
        tipo: c.tipo,
        valor: c.valor.toFixed(2),
        minimo: c.minimo ? c.minimo.toFixed(2) : null,
        desde: c.desde ?? null,
        hasta: c.hasta ?? null,
        maxUsos: c.maxUsos ?? null,
        activo: c.activo,
      });
      return null;
    });
    if (error) return { error };
    revalidatePath(`/panel/${slug}/cupones`);
    return { ok: `Cupón ${c.codigo} creado.` };
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
}

export async function cambiarEstadoCupon(slug: string, id: string, activo: boolean, _: EstadoAccion): Promise<EstadoAccion> {
  try {
    const { tienda } = await requireMiembro(slug, ["dueno"]);
    if (activo) exigirPlanVigente(tienda);
    await conTienda(tienda.id, (tx) => tx.update(schema.cupones).set({ activo }).where(eq(schema.cupones.id, id)));
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath(`/panel/${slug}/cupones`);
  return { ok: activo ? "Cupón activado." : "Cupón pausado." };
}

export async function eliminarCupon(slug: string, id: string, _: EstadoAccion): Promise<EstadoAccion> {
  try {
    const { tienda } = await requireMiembro(slug, ["dueno"]);
    // Las ventas que lo usaron conservan el código y el descuento (cupon_id pasa a null).
    await conTienda(tienda.id, (tx) => tx.delete(schema.cupones).where(eq(schema.cupones.id, id)));
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath(`/panel/${slug}/cupones`);
  return { ok: "Cupón eliminado." };
}
