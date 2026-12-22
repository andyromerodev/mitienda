import type { StoreRole } from "@/lib/rbac";
import { isPaymentMethod } from "../domain/order";
import type { IOrderTransitionRepository } from "./ports";
import {
  checkOrderActionAccess,
  runPendingOrderAction,
  type OrderActionResult,
} from "./order-transition";

export type ConfirmOrderInput = {
  tiendaId: string;
  rol: StoreRole;
  orderId: string;
  metodoPago: string | null;
  usuarioId: string | null;
  planActive: boolean;
};

export class ConfirmOrderUseCase {
  constructor(private readonly repo: IOrderTransitionRepository) {}

  async execute(input: ConfirmOrderInput): Promise<OrderActionResult> {
    const denied = checkOrderActionAccess(input);
    if (denied) return denied;
    if (!input.metodoPago || !isPaymentMethod(input.metodoPago)) {
      return { ok: false, status: 400, error: "Elige cómo te pagaron." };
    }
    const metodoPago = input.metodoPago;
    return runPendingOrderAction(this.repo, input, (tx, orderId) =>
      tx.confirmSale({
        tiendaId: input.tiendaId,
        orderId,
        metodoPago,
        usuarioId: input.usuarioId,
      }),
    );
  }
}
