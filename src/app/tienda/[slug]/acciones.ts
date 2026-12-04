"use server";

import { headers } from "next/headers";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { conTienda, schema } from "@/db";
import { getTiendaPorSlug, suscripcionVigente } from "@/lib/acceso";
import { permitirPedidoVitrina } from "@/lib/limites";
import { MAX_CANTIDAD_LINEA, MAX_LINEAS_PEDIDO, descripcionLinea, nombreVariante, precioVigente, totalLineas } from "@/lib/pedido";
import { crearVenta } from "@/lib/ventas";
import { aplicarCuponAVenta, evaluarCupon } from "@/lib/cupones";

const texto = (max: number) => z.string().trim().max(max, `Usa como máximo ${max} caracteres`);

const esquema = z
  .object({
    nombre: texto(80).min(1, "Escribe tu nombre"),
    telefono: texto(30),
    entrega: z.enum(["delivery", "recojo"]),
    direccion: texto(300),
    nota: texto(500),
    lineas: z
      .array(z.object({ varianteId: z.uuid(), cantidad: z.number().int().min(1).max(MAX_CANTIDAD_LINEA) }))
      .min(1, "Tu pedido está vacío")
      .max(MAX_LINEAS_PEDIDO, `Máximo ${MAX_LINEAS_PEDIDO} productos por pedido`),
    /** Código de cupón (opcional). Se revalida aquí aunque el carrito ya lo haya mostrado. */
    cupon: texto(40).optional(),
  })
  .refine((d) => d.entrega !== "delivery" || d.direccion.length > 0, { message: "Escribe la dirección de entrega", path: ["direccion"] });

export type DatosPedido = z.input<typeof esquema>;

export type ResultadoPedido =
  | {
      ok: true;
      numero: number;
      items: { descripcion: string; cantidad: number; precio: string }[];
      total: number;
      /** Solo si se aplicó un cupón: subtotal antes del descuento. */
      cupon: { codigo: string; descuento: number; subtotal: number } | null;
    }
  /** `corregir`: el cliente debe cambiar algo (stock, producto retirado). Si no, igual puede escribir por WhatsApp. */
  | { ok: false; error: string; corregir: boolean };

class ErrorCliente extends Error {}

/**
 * Guarda un pedido de la vitrina como venta pendiente (canal WhatsApp).
 * Precios y nombres se recalculan desde la base; el pedido no descuenta stock.
 */
export async function crearPedido(slug: string, datos: DatosPedido): Promise<ResultadoPedido> {
  try {
    const r = esquema.safeParse(datos);
    if (!r.success) return { ok: false, error: r.error.issues[0].message, corregir: true };
    const d = r.data;

    const tienda = await getTiendaPorSlug(slug);
    if (!tienda || !suscripcionVigente(tienda) || !tienda.whatsapp) {
      return { ok: false, error: "Esta tienda no está recibiendo pedidos.", corregir: false };
    }

    const ip = (await headers()).get("cf-connecting-ip") ?? "sin-ip";
    if (!(await permitirPedidoVitrina(`pedido:${tienda.id}:${ip}`))) {
      return { ok: false, error: "Enviaste varios pedidos seguidos. Espera un minuto.", corregir: false };
    }

    // Une líneas repetidas de la misma variante.
    const cantidades = new Map<string, number>();
    for (const l of d.lineas) cantidades.set(l.varianteId, Math.min(MAX_CANTIDAD_LINEA, (cantidades.get(l.varianteId) ?? 0) + l.cantidad));
    const ids = [...cantidades.keys()];

    const { variantes: v, productos: p, stockVariantes: s } = schema;
    const resultado = await conTienda(tienda.id, async (tx) => {
      // RLS limita a esta tienda: una variante de otra tienda simplemente no aparece.
      const filas = await tx
        .select({
          id: v.id,
          nombre: v.nombre,
          precio: v.precio,
          precioOferta: v.precioOferta,
          ofertaHasta: p.ofertaHasta,
          producto: p.nombre,
          stock: sql<number>`coalesce(${s.stock}, 0)::int`,
        })
        .from(v)
        .innerJoin(p, eq(p.id, v.productoId))
        .leftJoin(s, eq(s.varianteId, v.id))
        .where(and(inArray(v.id, ids), eq(v.activa, true), eq(p.publicado, true)));

      const porId = new Map(filas.map((f) => [f.id, f]));
      const items = ids.map((id) => {
        const f = porId.get(id);
        if (!f) throw new ErrorCliente("Un producto de tu pedido ya no está disponible. Quítalo e inténtalo de nuevo.");
        const cantidad = cantidades.get(id)!;
        const descripcion = descripcionLinea(f.producto, nombreVariante(f.nombre));
        if (f.stock <= 0) throw new ErrorCliente(`${descripcion} está agotado. Quítalo de tu pedido.`);
        if (cantidad > f.stock) throw new ErrorCliente(`Solo quedan ${f.stock} de ${descripcion}.`);
        return { varianteId: id, descripcion, cantidad, precio: precioVigente(f.precio, f.precioOferta, f.ofertaHasta).precio };
      });

      // crearVenta (compartida con la caja) vuelve a calcular precios y descripciones,
      // numera la venta y, al ser 'pendiente', no descuenta stock.
      const venta = await crearVenta(tx, {
        tiendaId: tienda.id,
        usuarioId: null,
        canal: "whatsapp",
        estado: "pendiente",
        clienteNombre: d.nombre,
        clienteTelefono: d.telefono || null,
        entrega: d.entrega,
        direccion: d.entrega === "delivery" ? d.direccion : null,
        nota: d.nota || null,
        items: items.map((i) => ({ varianteId: i.varianteId, cantidad: i.cantidad })),
      });
      const subtotal = Number(venta.total) || totalLineas(items);

      // Cupón: se valida con candado sobre su fila (dos pedidos a la vez no superan max_usos)
      // y se aplica sobre el subtotal que ya tiene los precios de oferta.
      let cupon: { codigo: string; descuento: number; subtotal: number } | null = null;
      if (d.cupon && !venta.repetida) {
        const c = await evaluarCupon(tx, { codigo: d.cupon, subtotal, moneda: tienda.moneda, bloquear: true });
        if (!c.ok) throw new ErrorCliente(`${c.error} Quítalo para enviar tu pedido.`);
        await aplicarCuponAVenta(tx, { ventaId: venta.id, cupon: c.cupon, descuento: c.descuento });
        cupon = { codigo: c.codigo, descuento: c.descuento, subtotal };
      }
      const total = cupon ? Math.round((subtotal - cupon.descuento) * 100) / 100 : subtotal;
      return { numero: venta.numero, items, total, cupon };
    });

    return { ok: true, numero: resultado.numero, items: resultado.items, total: resultado.total, cupon: resultado.cupon };
  } catch (e) {
    if (e instanceof ErrorCliente) return { ok: false, error: e.message, corregir: true };
    console.error("crearPedido", e);
    return { ok: false, error: "No pudimos guardar el pedido.", corregir: false };
  }
}
