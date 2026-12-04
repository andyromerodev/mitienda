"use server";

import { headers } from "next/headers";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { conTienda, schema } from "@/db";
import { getTiendaPorSlug, suscripcionVigente } from "@/lib/acceso";
import { evaluarCupon } from "@/lib/cupones";
import { permitirPedidoVitrina } from "@/lib/limites";
import { MAX_CANTIDAD_LINEA, MAX_LINEAS_PEDIDO, precioVigente, totalLineas } from "@/lib/pedido";

const esquema = z.object({
  codigo: z.string().trim().min(1, "Escribe el código del cupón").max(40),
  lineas: z
    .array(z.object({ varianteId: z.uuid(), cantidad: z.number().int().min(1).max(MAX_CANTIDAD_LINEA) }))
    .min(1, "Tu pedido está vacío")
    .max(MAX_LINEAS_PEDIDO),
});

export type ResultadoCupon =
  | { ok: true; codigo: string; descripcion: string; subtotal: number; descuento: number; total: number }
  | { ok: false; error: string };

/**
 * Vista previa del cupón en el carrito. Recalcula el subtotal desde la base
 * (precios con oferta). El descuento definitivo lo vuelve a calcular crearPedido.
 */
export async function validarCupon(slug: string, datos: z.input<typeof esquema>): Promise<ResultadoCupon> {
  try {
    const r = esquema.safeParse(datos);
    if (!r.success) return { ok: false, error: r.error.issues[0].message };

    const tienda = await getTiendaPorSlug(slug);
    if (!tienda || !suscripcionVigente(tienda)) return { ok: false, error: "Esta tienda no está recibiendo pedidos." };

    // Mismo freno que los pedidos (clave aparte): evita probar códigos a la fuerza.
    const ip = (await headers()).get("cf-connecting-ip") ?? "sin-ip";
    if (!(await permitirPedidoVitrina(`cupon:${tienda.id}:${ip}`))) {
      return { ok: false, error: "Probaste varios cupones seguidos. Espera un minuto." };
    }

    const cantidades = new Map<string, number>();
    for (const l of r.data.lineas) cantidades.set(l.varianteId, (cantidades.get(l.varianteId) ?? 0) + l.cantidad);

    const { variantes: v, productos: p } = schema;
    return await conTienda(tienda.id, async (tx): Promise<ResultadoCupon> => {
      const filas = await tx
        .select({ id: v.id, precio: v.precio, precioOferta: v.precioOferta, ofertaHasta: p.ofertaHasta })
        .from(v)
        .innerJoin(p, eq(p.id, v.productoId))
        .where(and(inArray(v.id, [...cantidades.keys()]), eq(v.activa, true), eq(p.publicado, true)));
      const subtotal = totalLineas(
        filas.map((f) => ({ precio: precioVigente(f.precio, f.precioOferta, f.ofertaHasta).precio, cantidad: cantidades.get(f.id)! })),
      );
      if (subtotal <= 0) return { ok: false, error: "Tu pedido está vacío." };
      const e = await evaluarCupon(tx, { codigo: r.data.codigo, subtotal, moneda: tienda.moneda });
      if (!e.ok) return e;
      return {
        ok: true,
        codigo: e.codigo,
        descripcion: e.descripcion,
        subtotal,
        descuento: e.descuento,
        total: Math.round((subtotal - e.descuento) * 100) / 100,
      };
    });
  } catch (e) {
    console.error("validarCupon", e);
    return { ok: false, error: "No pudimos revisar el cupón. Inténtalo de nuevo." };
  }
}
