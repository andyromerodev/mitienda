"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { conTienda, schema } from "@/db";
import { rolesForPosSales } from "@/features/store-membership/domain/write-permissions";
import { requireMiembro, suscripcionVigente } from "@/lib/acceso";
import { esErrorDeNext, mensajeDeError } from "@/lib/acciones";
import { VALORES_METODO_PAGO } from "@/lib/metodos-pago";
import { MAX_CANTIDAD_ITEM, MAX_ITEMS_VENTA, anularVenta, crearVenta } from "@/lib/ventas";
import { startOfDayInTimeZone, todayInTimeZone } from "@/lib/fechas";
import { getCountryConfig } from "@/lib/countries";

const esquemaCobro = z.object({
  /** Lo genera el navegador por cada carrito: si el cobro se envía dos veces, no se duplica. */
  clave: z.uuid(),
  metodoPago: z.enum(VALORES_METODO_PAGO, "Elige cómo pagó el cliente."),
  clienteNombre: z.string().trim().max(80).optional(),
  listaPrecioId: z.uuid().nullable().optional(),
  items: z
    .array(z.object({ varianteId: z.uuid(), cantidad: z.number().int().min(1).max(MAX_CANTIDAD_ITEM) }))
    .min(1, "Agrega al menos un producto.")
    .max(MAX_ITEMS_VENTA),
});

export type ResultadoCobro = { ok: true; numero: number; total: string; repetida?: boolean } | { ok: false; error: string };

/** Registra una venta de mostrador pagada y descuenta el stock. Dueños y empleados. */
export async function cobrarVenta(slug: string, entrada: z.input<typeof esquemaCobro>): Promise<ResultadoCobro> {
  try {
    const { tienda, usuario } = await requireMiembro(slug, rolesForPosSales());
    if (!suscripcionVigente(tienda)) {
      return { ok: false, error: "Tu plan venció. Renuévalo con Yape para seguir registrando ventas." };
    }
    const r = esquemaCobro.safeParse(entrada);
    if (!r.success) return { ok: false, error: r.error.issues[0].message };
    const { clave, metodoPago, clienteNombre, listaPrecioId, items } = r.data;

    const venta = await conTienda(tienda.id, (tx) =>
      crearVenta(tx, {
        id: clave,
        tiendaId: tienda.id,
        usuarioId: usuario.id,
        canal: "mostrador",
        estado: "pagada",
        metodoPago,
        clienteNombre: clienteNombre || null,
        listaPrecioId: listaPrecioId ?? null,
        items,
      }),
    );
    revalidatePath(`/panel/${slug}`, "layout");
    return { ok: true, numero: venta.numero, total: venta.total, repetida: venta.repetida };
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { ok: false, error: mensajeDeError(e) };
  }
}

/**
 * Anula una venta y devuelve el stock. El dueño puede anular cualquiera;
 * un empleado solo las ventas que él registró hoy.
 */
export async function anularVentaAccion(slug: string, ventaId: string): Promise<{ ok?: string; error?: string }> {
  try {
    const { tienda, usuario, rol } = await requireMiembro(slug);
    if (!z.uuid().safeParse(ventaId).success) return { error: "Venta no válida." };
    const { timeZone } = getCountryConfig(tienda.pais);

    const { numero } = await conTienda(tienda.id, async (tx) => {
      if (rol !== "dueno") {
        const [v] = await tx
          .select({ usuarioId: schema.ventas.usuarioId, fecha: schema.ventas.createdAt })
          .from(schema.ventas)
          .where(eq(schema.ventas.id, ventaId));
        if (!v) throw new Error("Venta no encontrada.");
        if (v.usuarioId !== usuario.id || v.fecha < startOfDayInTimeZone(todayInTimeZone(timeZone), timeZone)) {
          throw new Error("Solo el dueño puede anular ventas de otros días o de otra persona.");
        }
      }
      return anularVenta(tx, { tiendaId: tienda.id, ventaId, usuarioId: usuario.id });
    });
    revalidatePath(`/panel/${slug}`, "layout");
    return { ok: `Venta #${numero} anulada. El stock se devolvió.` };
  } catch (e) {
    if (esErrorDeNext(e)) throw e;
    return { error: mensajeDeError(e) };
  }
}
