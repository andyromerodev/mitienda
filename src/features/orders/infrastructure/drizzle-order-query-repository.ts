import "server-only";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { conTienda, schema } from "@/db";
import type { OrderChannel, OrderStatus } from "../domain/order";
import { ONLINE_ORDER_CHANNELS } from "../domain/order";
import type { IOrderQueryRepository, OrderItemRecord, OrderListPage, OrderListQuery, OrderRecord } from "../application/ports";

const { ventas: v, ventaItems: vi } = schema;

export class DrizzleOrderQueryRepositoryImpl implements IOrderQueryRepository {
  async listOrders(query: OrderListQuery): Promise<OrderListPage> {
    return conTienda(query.tiendaId, async (tx) => {
      const filas = await tx
        .select({
          id: v.id,
          numero: v.numero,
          canal: v.canal,
          estado: v.estado,
          metodoPago: v.metodoPago,
          clienteNombre: v.clienteNombre,
          clienteTelefono: v.clienteTelefono,
          entrega: v.entrega,
          direccion: v.direccion,
          nota: v.nota,
          total: v.total,
          descuento: v.descuento,
          cuponCodigo: v.cuponCodigo,
          fecha: v.createdAt,
        })
        .from(v)
        .where(and(inArray(v.canal, [...ONLINE_ORDER_CHANNELS]), eq(v.estado, query.estado)))
        .orderBy(desc(v.createdAt), desc(v.numero))
        .limit(query.limit + 1)
        .offset(query.offset);

      const hayMas = filas.length > query.limit;
      const page = filas.slice(0, query.limit);
      const items = page.length
        ? await tx
            .select({
              ventaId: vi.ventaId,
              descripcion: vi.descripcion,
              cantidad: vi.cantidad,
              precio: vi.precioUnitario,
            })
            .from(vi)
            .where(inArray(vi.ventaId, page.map((fila) => fila.id)))
        : [];
      const itemsBySale = new Map<string, OrderItemRecord[]>();
      for (const item of items) {
        const list = itemsBySale.get(item.ventaId) ?? [];
        list.push({ descripcion: item.descripcion, cantidad: item.cantidad, precio: item.precio });
        itemsBySale.set(item.ventaId, list);
      }

      const pedidos: OrderRecord[] = page.map((fila) => ({
        ...fila,
        canal: fila.canal as OrderChannel,
        estado: fila.estado as OrderStatus,
        items: itemsBySale.get(fila.id) ?? [],
      }));
      return { pedidos, hayMas };
    });
  }

  async countPending(tiendaId: string): Promise<number> {
    return conTienda(tiendaId, async (tx) => {
      const [{ n }] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(v)
        .where(and(inArray(v.canal, [...ONLINE_ORDER_CHANNELS]), eq(v.estado, "pendiente")));
      return n;
    });
  }
}
