"use server";

import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { conTienda, schema } from "@/db";
import { rolesForInventoryWrites } from "@/features/store-membership/domain/write-permissions";
import { requireMiembro } from "@/lib/acceso";
import { exigirPlanVigente, frenarRafagas } from "@/lib/limites";
import { type EstadoAccion, esErrorDeNext, mensajeDeError } from "@/lib/acciones";

const esquema = z.object({
  tipo: z.enum(["entrada", "salida", "ajuste", "devolucion"]),
  cantidad: z.coerce.number().int("Usa números enteros").min(0, "La cantidad no puede ser negativa").max(1_000_000),
  costoUnitario: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().min(0).optional()),
  nota: z.preprocess((v) => (v === "" ? undefined : v), z.string().trim().max(300).optional()),
});

/**
 * Registra un movimiento de inventario. Dueños y empleados pueden hacerlo.
 * - entrada / devolución: suma
 * - salida: resta (no deja el stock en negativo)
 * - ajuste: la cantidad es el stock contado; se guarda la diferencia
 */
export async function registrarMovimiento(slug: string, varianteId: string, _: EstadoAccion, datos: FormData): Promise<EstadoAccion> {
  try {
    const { tienda, usuario } = await requireMiembro(slug, rolesForInventoryWrites());
    exigirPlanVigente(tienda);
    await frenarRafagas(usuario.id);
    const r = esquema.safeParse(Object.fromEntries(datos));
    if (!r.success) return { error: r.error.issues[0].message };
    const { tipo, cantidad, costoUnitario, nota } = r.data;

    const resultado = await conTienda(tienda.id, async (tx) => {
      // Bloquea la variante para que dos movimientos simultáneos no calculen mal el stock.
      const [v] = await tx.select({ id: schema.variantes.id }).from(schema.variantes).where(eq(schema.variantes.id, varianteId)).for("update");
      if (!v) throw new Error("Variante no encontrada.");
      const [{ stock }] = await tx
        .select({ stock: sql<number>`coalesce(sum(${schema.movimientosInventario.cantidad}), 0)::int` })
        .from(schema.movimientosInventario)
        .where(eq(schema.movimientosInventario.varianteId, varianteId));

      let delta: number;
      if (tipo === "ajuste") delta = cantidad - stock;
      else if (tipo === "salida") delta = -cantidad;
      else delta = cantidad;

      if (delta === 0) return { stock, delta };
      if (stock + delta < 0) throw new Error(`No hay suficiente stock (hay ${stock}).`);

      await tx.insert(schema.movimientosInventario).values({
        tiendaId: tienda.id,
        varianteId,
        tipo,
        cantidad: delta,
        costoUnitario: costoUnitario != null ? String(costoUnitario) : null,
        nota: nota ?? (tipo === "ajuste" ? `Conteo físico: ${cantidad}` : null),
        usuarioId: usuario.id,
      });
      return { stock: stock + delta, delta };
    });

    revalidatePath(`/panel/${slug}`, "layout");
    return {
      ok: resultado.delta === 0 ? "El stock ya estaba en ese valor." : `Listo. Stock actual: ${resultado.stock}.`,
    };
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
}
