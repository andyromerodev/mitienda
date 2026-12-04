"use client";

import { useCart } from "./cart-context";
import { OrderSummaryView } from "./order-summary-view";

export function OrderSummaryBar() {
  const cart = useCart();
  if (!cart) return null;
  return <OrderSummaryView units={cart.units} total={cart.total} currency={cart.currency} onOpen={() => cart.setOpen(true)} />;
}
