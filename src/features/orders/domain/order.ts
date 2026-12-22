import { METODOS_PAGO } from "@/lib/metodos-pago";
import { STORE_ROLES, canAccessOrders, type StoreRole } from "@/lib/rbac";

export const ONLINE_ORDER_CHANNELS = ["web", "whatsapp"] as const;
export type OrderChannel = (typeof ONLINE_ORDER_CHANNELS)[number];

export const ORDER_STATUSES = ["pendiente", "pagada", "anulada"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_PAGE_SIZE = 30;

export function isOnlineOrderChannel(canal: string): canal is OrderChannel {
  return (ONLINE_ORDER_CHANNELS as readonly string[]).includes(canal);
}

/** Roles that can list, confirm and cancel online orders. */
export function rolesForOrders(): StoreRole[] {
  return STORE_ROLES.filter(canAccessOrders);
}

export type OrderListQuery = { estado: OrderStatus; page: number };

export type ParseOrderListParamsResult =
  | ({ ok: true } & OrderListQuery)
  | { ok: false; error: string };

/** Parses `estado` (default pendiente) and `pag` (default 1, positive integer). */
export function parseOrderListParams(params: URLSearchParams): ParseOrderListParamsResult {
  const rawEstado = params.get("estado");
  const estado = (rawEstado === null ? "pendiente" : rawEstado) as OrderStatus;
  if (!(ORDER_STATUSES as readonly string[]).includes(estado)) {
    return { ok: false, error: "Parámetro estado inválido." };
  }

  const rawPag = params.get("pag");
  let page = 1;
  if (rawPag !== null) {
    if (!/^\d+$/.test(rawPag)) return { ok: false, error: "Parámetro pag inválido." };
    page = Number(rawPag);
    if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(orderPageOffset(page))) {
      return { ok: false, error: "Parámetro pag inválido." };
    }
  }

  return { ok: true, estado, page };
}

export function orderPageOffset(page: number): number {
  return (page - 1) * ORDER_PAGE_SIZE;
}

export type OrderSaleSnapshot = { canal: string; estado: string };

export type PendingOrderCheck =
  | { ok: true }
  | { ok: false; reason: "not_found" | "confirmed" | "cancelled"; error: string };

/**
 * Guard for confirming or cancelling an order: only pending online orders
 * (web or whatsapp) can change. Counter sales are not orders.
 */
export function checkPendingOrder(order: OrderSaleSnapshot | null): PendingOrderCheck {
  if (!order || !isOnlineOrderChannel(order.canal)) {
    return { ok: false, reason: "not_found", error: "Pedido no encontrado." };
  }
  if (order.estado === "pendiente") return { ok: true };
  if (order.estado === "anulada") {
    return { ok: false, reason: "cancelled", error: "Ese pedido está anulado." };
  }
  return { ok: false, reason: "confirmed", error: "Ese pedido ya fue confirmado." };
}

const PAYMENT_METHODS: readonly string[] = METODOS_PAGO.map((metodo) => metodo.valor);

export function isPaymentMethod(value: string): boolean {
  return PAYMENT_METHODS.includes(value);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isOrderId(value: string): boolean {
  return UUID.test(value);
}

export function formatMoney(value: string | number): string {
  return Number(value).toFixed(2);
}
