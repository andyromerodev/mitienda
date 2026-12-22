import type { StoreRole } from "@/lib/rbac";
import type { IOrderTransitionRepository } from "./ports";
import { runPendingOrderAction, type OrderActionResult } from "./order-transition";

export type CancelOrderInput = {
  tiendaId: string;
  rol: StoreRole;
  orderId: string;
  usuarioId: string | null;
  planActive: boolean;
};

export class CancelOrderUseCase {
  constructor(private readonly repo: IOrderTransitionRepository) {}

  async execute(input: CancelOrderInput): Promise<OrderActionResult> {
    return runPendingOrderAction(this.repo, input, (tx, orderId) =>
      tx.cancelSale({
        tiendaId: input.tiendaId,
        orderId,
        usuarioId: input.usuarioId,
      }),
    );
  }
}
