"use client";

import { createContext, useCallback, useContext, useMemo, useReducer, useSyncExternalStore } from "react";
import { addLine, changeQuantity as changeLineQuantity, removeLine } from "../domain/cart";
import { linesTotal, type CartLine } from "../domain/order";
import { cartKey, readCart, subscribeCart, writeCart } from "../infrastructure/cart-storage";
import { INITIAL_STATE, orderReducer, type OrderIntent, type OrderState } from "./order-reducer";

type Cart = {
  slug: string;
  currency: string;
  lines: CartLine[];
  units: number;
  total: number;
  add: (line: CartLine) => void;
  changeQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  /** Path of the order screen. */
  orderHref: string;
  /** Kept here so what the buyer typed survives leaving the order screen. */
  order: OrderState;
  dispatch: (intent: OrderIntent) => void;
};

const Context = createContext<Cart | null>(null);
const EMPTY: CartLine[] = [];

export function CartProvider({ slug, base, currency, children }: { slug: string; base: string; currency: string; children: React.ReactNode }) {
  const key = cartKey(slug);
  const lines = useSyncExternalStore(
    subscribeCart,
    () => readCart(key),
    () => EMPTY,
  );
  const [order, dispatch] = useReducer(orderReducer, INITIAL_STATE);
  const orderHref = `${base}/pedido`;

  const add = useCallback(
    (line: CartLine) => {
      const current = readCart(key);
      const next = addLine(current, line);
      if (next !== current) writeCart(key, next);
    },
    [key],
  );
  const changeQuantity = useCallback(
    (variantId: string, quantity: number) => writeCart(key, changeLineQuantity(readCart(key), variantId, quantity)),
    [key],
  );
  const remove = useCallback((variantId: string) => writeCart(key, removeLine(readCart(key), variantId)), [key]);
  const clear = useCallback(() => writeCart(key, []), [key]);

  const value = useMemo<Cart>(
    () => ({
      slug,
      currency,
      lines,
      units: lines.reduce((n, l) => n + l.quantity, 0),
      total: linesTotal(lines),
      add,
      changeQuantity,
      remove,
      clear,
      orderHref,
      order,
      dispatch,
    }),
    [slug, currency, lines, add, changeQuantity, remove, clear, orderHref, order],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

const noSubscription = () => () => {};

/** Cart of the current shop, or null when the shop does not take orders. */
export function useCart() {
  const cart = useContext(Context);
  // Parts under Suspense hydrate after the provider has read the saved cart:
  // each consumer must still render the empty server version first.
  const hydrated = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
  return cart && !hydrated ? { ...cart, lines: EMPTY, units: 0, total: 0 } : cart;
}
