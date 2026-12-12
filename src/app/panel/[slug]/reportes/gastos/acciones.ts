"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { conTienda, schema } from "@/db";
import { requireMiembro } from "@/lib/acceso";
import { type EstadoAccion, esErrorDeNext, mensajeDeError } from "@/lib/acciones";

export const EXPENSE_CATEGORIES = [
  { value: "alquiler", label: "Alquiler" },
  { value: "servicios", label: "Servicios / Combustible" },
  { value: "nomina", label: "Salarios / Nómina" },
  { value: "transporte", label: "Transporte / Envíos" },
  { value: "insumos", label: "Insumos / Empaques" },
  { value: "otro", label: "Otro" },
] as const;

const esquemaGasto = z.object({
  categoria: z.enum(["alquiler", "servicios", "nomina", "transporte", "insumos", "otro"]),
  descripcion: z.string().trim().min(2, "Describe el gasto.").max(140),
  monto: z.coerce.number().positive("El monto debe ser mayor a 0."),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elige una fecha válida."),
});

export async function crearGasto(slug: string, _: EstadoAccion, datos: FormData): Promise<EstadoAccion> {
  try {
    const { tienda, usuario } = await requireMiembro(slug, ["dueno"]);
    const parsed = esquemaGasto.safeParse(Object.fromEntries(datos));
    if (!parsed.success) return { error: parsed.error.issues[0].message };

    const { categoria, descripcion, monto, fecha } = parsed.data;
    await conTienda(tienda.id, (tx) =>
      tx.insert(schema.gastosOperativos).values({
        tiendaId: tienda.id,
        categoria,
        descripcion,
        monto: monto.toFixed(2),
        fecha,
        usuarioId: usuario.id,
      }),
    );
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
  revalidatePath(`/panel/${slug}/reportes`);
  return { ok: "Gasto registrado." };
}

export async function eliminarGasto(slug: string, id: string): Promise<void> {
  const { tienda } = await requireMiembro(slug, ["dueno"]);
  await conTienda(tienda.id, (tx) =>
    tx
      .delete(schema.gastosOperativos)
      .where(and(eq(schema.gastosOperativos.id, id), eq(schema.gastosOperativos.tiendaId, tienda.id))),
  );
  revalidatePath(`/panel/${slug}/reportes`);
}
