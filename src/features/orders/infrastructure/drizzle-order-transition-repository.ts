import "server-only";
import { eq } from "drizzle-orm";
import { conTienda, schema, type Tx } from "@/db";
import { anularVenta, confirmarVenta } from "@/lib/ventas";
import type { IOrderTransitionRepository, OrderTransaction } from "../application/ports";

/**
 * Runs order transitions inside the store transaction. The sale row is locked
 * before the guard, then confirmarVenta/anularVenta reuse the existing sale rules.
 */
export class DrizzleOrderTransitionRepositoryImpl implements IOrderTransitionRepository {
  transaction<T>(tiendaId: string, work: (tx: OrderTransaction) => Promise<T>): Promise<T> {
    return conTienda(tiendaId, (tx) => work(this.forTransaction(tx)));
  }

  private forTransaction(tx: Tx): OrderTransaction {
    return {
      lockOrder: async (orderId) => {
        const [fila] = await tx
          .select({ id: schema.ventas.id, canal: schema.ventas.canal, estado: schema.ventas.estado })
          .from(schema.ventas)
          .where(eq(schema.ventas.id, orderId))
          .for("update");
        return fila ?? null;
      },
      confirmSale: ({ tiendaId, orderId, metodoPago, usuarioId }) =>
        confirmarVenta(tx, { tiendaId, ventaId: orderId, metodoPago, usuarioId }),
      cancelSale: ({ tiendaId, orderId, usuarioId }) =>
        anularVenta(tx, { tiendaId, ventaId: orderId, usuarioId }),
    };
  }
}
