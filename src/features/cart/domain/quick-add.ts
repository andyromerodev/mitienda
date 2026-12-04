import { lineCap } from "./cart";
import type { CartLine } from "./order";

/** What the catalog card offers for a product. */

export type QuickAddTarget = {
  productId: string;
  stock: number;
  /** null when the buyer has to choose a variant on the product page. */
  variantId: string | null;
};

export type QuickAddState =
  | { kind: "add" }
  | { kind: "added"; quantity: number; canIncrease: boolean }
  | { kind: "choose"; quantity: number }
  | { kind: "soldOut" };

export function quickAddState({ productId, stock, variantId }: QuickAddTarget, lines: CartLine[]): QuickAddState {
  const quantity = lines
    .filter((l) => (variantId ? l.variantId === variantId : l.productId === productId))
    .reduce((n, l) => n + l.quantity, 0);
  if (variantId && quantity > 0) return { kind: "added", quantity, canIncrease: quantity < lineCap({ stock }) };
  if (stock <= 0) return { kind: "soldOut" };
  return variantId ? { kind: "add" } : { kind: "choose", quantity };
}
