"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { conTienda, schema } from "@/db";
import { requireMiembro } from "@/lib/acceso";
import { type EstadoAccion, esErrorDeNext, mensajeDeError } from "@/lib/acciones";

const esquemaLista = z.object({
  nombre: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres.").max(60),
  tipo: z.enum(["minorista", "mayorista", "estatal"]),
  descuentoPorcentaje: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0 && v <= 100), "El descuento debe estar entre 0 y 100%."),
  cantidadMinima: z.coerce.number().int().min(1, "La cantidad mínima debe ser al menos 1.").max(9999),
});

export async function crearListaPrecio(slug: string, _: EstadoAccion, datos: FormData): Promise<EstadoAccion> {
  try {
    const { tienda } = await requireMiembro(slug, ["dueno"]);
    const parsed = esquemaLista.safeParse(Object.fromEntries(datos));
    if (!parsed.success) return { error: parsed.error.issues[0].message };

    const { nombre, tipo, descuentoPorcentaje, cantidadMinima } = parsed.data;
    await conTienda(tienda.id, (tx) =>
      tx.insert(schema.listasPrecios).values({
        tiendaId: tienda.id,
        nombre,
        tipo,
        descuentoPorcentaje: descuentoPorcentaje !== null ? descuentoPorcentaje.toFixed(2) : null,
        cantidadMinima,
        activa: true,
      }),
    );
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath(`/panel/${slug}`, "layout");
  return { ok: "Lista de precios creada." };
}

export async function toggleListaPrecio(slug: string, id: string, activa: boolean): Promise<void> {
  const { tienda } = await requireMiembro(slug, ["dueno"]);
  await conTienda(tienda.id, (tx) =>
    tx
      .update(schema.listasPrecios)
      .set({ activa })
      .where(and(eq(schema.listasPrecios.id, id), eq(schema.listasPrecios.tiendaId, tienda.id))),
  );
  revalidatePath(`/panel/${slug}`, "layout");
}

const esquemaPrecioVariante = z.object({
  listaPrecioId: z.string().uuid("Elige una lista válida."),
  varianteId: z.string().uuid("Elige una variante."),
  precio: z
    .string()
    .trim()
    .min(1, "Indica el precio.")
    .transform((v) => Number(v))
    .refine((v) => Number.isFinite(v) && v > 0, "El precio debe ser mayor que 0."),
  cantidadMinima: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .refine(
      (v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 9999),
      "La cantidad mínima debe ser al menos 1.",
    ),
});

/** Sets or replaces the explicit price of one variant on a list. */
export async function guardarPrecioVariante(slug: string, _: EstadoAccion, datos: FormData): Promise<EstadoAccion> {
  try {
    const { tienda } = await requireMiembro(slug, ["dueno"]);
    const parsed = esquemaPrecioVariante.safeParse(Object.fromEntries(datos));
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const { listaPrecioId, varianteId, precio, cantidadMinima } = parsed.data;

    const guardado = await conTienda(tienda.id, async (tx) => {
      const [lista] = await tx
        .select({ id: schema.listasPrecios.id })
        .from(schema.listasPrecios)
        .where(and(eq(schema.listasPrecios.id, listaPrecioId), eq(schema.listasPrecios.tiendaId, tienda.id)));
      const [variante] = await tx
        .select({ id: schema.variantes.id })
        .from(schema.variantes)
        .where(and(eq(schema.variantes.id, varianteId), eq(schema.variantes.tiendaId, tienda.id)));
      if (!lista || !variante) return false;

      const valor = precio.toFixed(2);
      await tx
        .insert(schema.preciosVariante)
        .values({ tiendaId: tienda.id, listaPrecioId, varianteId, precio: valor, cantidadMinima })
        .onConflictDoUpdate({
          target: [schema.preciosVariante.listaPrecioId, schema.preciosVariante.varianteId],
          set: { precio: valor, cantidadMinima },
        });
      return true;
    });
    if (!guardado) return { error: "La lista o la variante no pertenecen a esta tienda." };
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath(`/panel/${slug}`, "layout");
  return { ok: "Precio de la variante guardado." };
}

export async function eliminarPrecioVariante(slug: string, id: string): Promise<void> {
  const { tienda } = await requireMiembro(slug, ["dueno"]);
  await conTienda(tienda.id, (tx) =>
    tx
      .delete(schema.preciosVariante)
      .where(and(eq(schema.preciosVariante.id, id), eq(schema.preciosVariante.tiendaId, tienda.id))),
  );
  revalidatePath(`/panel/${slug}`, "layout");
}

export async function eliminarListaPrecio(slug: string, id: string): Promise<void> {
  const { tienda } = await requireMiembro(slug, ["dueno"]);
  await conTienda(tienda.id, (tx) =>
    tx
      .delete(schema.listasPrecios)
      .where(and(eq(schema.listasPrecios.id, id), eq(schema.listasPrecios.tiendaId, tienda.id))),
  );
  revalidatePath(`/panel/${slug}`, "layout");
}
