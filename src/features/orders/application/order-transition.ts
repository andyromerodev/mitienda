import { DomainError } from "@/lib/errores";
import { canAccessOrders, type StoreRole } from "@/lib/rbac";
import { checkPendingOrder, isOrderId } from "../domain/order";
import type { IOrderTransitionRepository, OrderTransaction } from "./ports";

export type OrderActionFailure = {
  ok: false;
  status: 400 | 403 | 404 | 409;
  error: string;
};

export type OrderActionResult = { ok: true; numero: number } | OrderActionFailure;

export type OrderActionInput = {
  tiendaId: string;
  rol: StoreRole;
  orderId: string;
  usuarioId: string | null;
  planActive: boolean;
};

/** Shared role and plan checks for order mutations. */
export function checkOrderActionAccess(input: Pick<OrderActionInput, "rol" | "planActive">): OrderActionFailure | null {
  if (!canAccessOrders(input.rol)) {
    return { ok: false, status: 403, error: "No tienes permiso para esta acción." };
  }
  if (!input.planActive) {
    return { ok: false, status: 403, error: "Tu plan venció. Renuévalo para confirmar o anular pedidos." };
  }
  return null;
}

/**
 * Runs confirm/cancel inside one transaction: locks the sale row, checks it is
 * a pending online order, then delegates to the sale transition.
 */
export async function runPendingOrderAction(
  repo: IOrderTransitionRepository,
  input: OrderActionInput,
  action: (tx: OrderTransaction, orderId: string) => Promise<{ numero: number }>,
): Promise<OrderActionResult> {
  const denied = checkOrderActionAccess(input);
  if (denied) return denied;
  if (!isOrderId(input.orderId)) {
    return { ok: false, status: 404, error: "Pedido no encontrado." };
  }
  const orderId = input.orderId;
  try {
    return await repo.transaction(input.tiendaId, async (tx) => {
      const sale = await tx.lockOrder(orderId);
      const check = checkPendingOrder(sale);
      if (!check.ok) {
        const status = check.reason === "not_found" ? (404 as const) : (409 as const);
        return { ok: false as const, status, error: check.error };
      }
      const { numero } = await action(tx, orderId);
      return { ok: true as const, numero };
    });
  } catch (error) {
    if (error instanceof DomainError) {
      return { ok: false, status: 409, error: error.message };
    }
    throw error;
  }
}
