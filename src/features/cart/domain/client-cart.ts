import { MAX_LINE_QUANTITY } from "./order";

export type CartSyncLine = {
  productId: string;
  quantity: number;
  updatedAt: number;
};

/** Next stored quantity after adding `delta` units. Always between 1 and the cap. */
export function nextQuantity(current: number, delta: number): number {
  const base = Number.isFinite(current) && current > 0 ? current : 0;
  const step = Number.isFinite(delta) ? Math.trunc(delta) : 1;
  return Math.min(MAX_LINE_QUANTITY, Math.max(1, base + step));
}

function normalizeLine(line: CartSyncLine): CartSyncLine {
  return {
    productId: line.productId,
    quantity: nextQuantity(0, line.quantity),
    updatedAt: Number.isFinite(line.updatedAt) && line.updatedAt > 0 ? Math.trunc(line.updatedAt) : 0,
  };
}

/**
 * Merges local and server cart lines.
 * When the same product exists on both sides, keeps the local copy if it is
 * more recent (or equal), otherwise keeps the server copy.
 */
export function mergeCartLines(local: CartSyncLine[], server: CartSyncLine[]): CartSyncLine[] {
  const byProduct = new Map<string, CartSyncLine>();

  for (const raw of server) {
    if (!raw.productId) continue;
    const line = normalizeLine(raw);
    const existing = byProduct.get(line.productId);
    if (!existing || line.updatedAt > existing.updatedAt) {
      byProduct.set(line.productId, line);
    }
  }

  for (const raw of local) {
    if (!raw.productId) continue;
    const line = normalizeLine(raw);
    const existing = byProduct.get(line.productId);
    if (!existing || line.updatedAt >= existing.updatedAt) {
      byProduct.set(line.productId, line);
    }
  }

  return [...byProduct.values()].sort((a, b) => b.updatedAt - a.updatedAt);
}
