import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { conTienda, schema } from "@/db";
import { getTiendaPorSlug, suscripcionVigente } from "@/lib/acceso";
import { aplicarCuponAVenta, evaluarCupon } from "@/lib/cupones";
import { permitirPedidoVitrina } from "@/lib/limites";
import { crearVenta } from "@/lib/ventas";
import type { OrderPorts } from "../application/place-order";

/** Drizzle implementation of the order ports. */
export const orderPorts: OrderPorts = {
  async findOpenShop(slug) {
    const shop = await getTiendaPorSlug(slug);
    return shop && suscripcionVigente(shop) && shop.whatsapp ? { id: shop.id, currency: shop.moneda } : null;
  },

  allowOrder: permitirPedidoVitrina,

  transaction: (shopId, work) =>
    conTienda(shopId, (tx) =>
      work({
        findVariants(ids) {
          const { variantes: v, productos: p, stockVariantes: s } = schema;
          // RLS limits rows to this shop: another shop's variant simply does not show up.
          return tx
            .select({
              id: v.id,
              name: v.nombre,
              price: v.precio,
              offerPrice: v.precioOferta,
              offerUntil: p.ofertaHasta,
              product: p.nombre,
              stock: sql<number>`coalesce(${s.stock}, 0)::int`,
            })
            .from(v)
            .innerJoin(p, eq(p.id, v.productoId))
            .leftJoin(s, eq(s.varianteId, v.id))
            .where(and(inArray(v.id, ids), eq(v.activa, true), eq(p.publicado, true)));
        },

        // crearVenta (shared with the point of sale) recalculates prices and numbers the sale.
        async createSale(sale) {
          const created = await crearVenta(tx, {
            tiendaId: sale.shopId,
            usuarioId: null,
            canal: "whatsapp",
            estado: "pendiente",
            clienteNombre: sale.customerName,
            clienteTelefono: sale.phone,
            entrega: sale.fulfillment,
            direccion: sale.address,
            nota: sale.note,
            items: sale.items.map((i) => ({ varianteId: i.variantId, cantidad: i.quantity })),
          });
          return { id: created.id, number: created.numero, total: created.total, repeated: created.repetida };
        },

        // Locks the coupon row so two orders cannot exceed its maximum uses.
        async redeemCoupon({ saleId, code, subtotal, currency }) {
          const evaluated = await evaluarCupon(tx, { codigo: code, subtotal, moneda: currency, bloquear: true });
          if (!evaluated.ok) return { ok: false, error: evaluated.error };
          await aplicarCuponAVenta(tx, { ventaId: saleId, cupon: evaluated.cupon, descuento: evaluated.descuento });
          return { ok: true, code: evaluated.codigo, discount: evaluated.descuento };
        },
      }),
    ),
};
