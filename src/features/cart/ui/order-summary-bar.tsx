"use client";

import { usePathname } from "next/navigation";
import { useCart } from "./cart-context";
import { OrderSummaryView } from "./order-summary-view";

export function OrderSummaryBar() {
  const cart = useCart();
  const pathname = usePathname();
  if (!cart || pathname === cart.orderHref) return null;
  return <OrderSummaryView units={cart.units} total={cart.total} currency={cart.currency} href={cart.orderHref} />;
}
