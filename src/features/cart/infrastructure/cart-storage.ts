import type { CartLine } from "../domain/order";
import { parseLines, serializeLines } from "./cart-format";

/**
 * localStorage store, one key per shop. If localStorage fails (private mode,
 * quota exceeded) the cart lives in memory until reload.
 */

const listeners = new Set<() => void>();
const reads = new Map<string, { raw: string | null; lines: CartLine[] }>();
const memory = new Map<string, CartLine[]>();

export const cartKey = (slug: string) => `mitienda-carrito-${slug}`;

export function readCart(key: string): CartLine[] {
  if (memory.has(key)) return memory.get(key)!;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {}
  const previous = reads.get(key);
  if (previous && previous.raw === raw) return previous.lines;
  const lines = parseLines(raw);
  reads.set(key, { raw, lines });
  return lines;
}

export function writeCart(key: string, lines: CartLine[]) {
  try {
    if (lines.length) localStorage.setItem(key, serializeLines(lines));
    else localStorage.removeItem(key);
    memory.delete(key);
  } catch {
    memory.set(key, lines);
  }
  listeners.forEach((notify) => notify());
}

export function subscribeCart(listener: () => void) {
  listeners.add(listener);
  // Another tab of the same shop changed the cart.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
