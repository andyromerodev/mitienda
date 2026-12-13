import { MAX_LINE_QUANTITY, MAX_ORDER_LINES, type CartLine } from "./order";

/** Pure operations on cart lines. */

/** Cap for a line: the known stock and the allowed maximum. */
export function lineCap(line: { stock: number | null }) {
  return Math.min(MAX_LINE_QUANTITY, line.stock ?? MAX_LINE_QUANTITY);
}

/** Returns the same list when the cart is full. */
export function addLine(lines: CartLine[], added: CartLine): CartLine[] {
  const existing = lines.find((l) => l.variantId === added.variantId);
  if (existing) {
    const cap = lineCap(added);
    return lines.map((l) => (l === existing ? { ...added, quantity: Math.min(cap, existing.quantity + added.quantity) } : l));
  }
  if (lines.length >= MAX_ORDER_LINES) return lines;
  return [...lines, { ...added, quantity: Math.min(lineCap(added), added.quantity) }];
}

export function changeQuantity(lines: CartLine[], variantId: string, quantity: number): CartLine[] {
  return lines.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.max(1, Math.min(lineCap(l), quantity)) } : l));
}

export function removeLine(lines: CartLine[], variantId: string): CartLine[] {
  return lines.filter((l) => l.variantId !== variantId);
}
