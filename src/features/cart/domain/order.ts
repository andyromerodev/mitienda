/** Pure order rules: no React, Drizzle or formatting. */

export const MAX_ORDER_LINES = 50;
export const MAX_LINE_QUANTITY = 999;

export type CartLine = {
  variantId: string;
  productId: string;
  product: string;
  /** null when the variant is the default one */
  variant: string | null;
  /** Current unit price (with the offer, if any) */
  price: string;
  /** Regular price, only while there is an offer (shown struck through) */
  compareAtPrice: string | null;
  photo: string | null;
  quantity: number;
  /** Stock known when added; null if unknown */
  stock: number | null;
};

/** Values are stored in the database. */
export type Fulfillment = "delivery" | "recojo";

export type Customer = {
  name: string;
  phone: string;
  fulfillment: Fulfillment;
  address: string;
  note: string;
};

/** Visible variant name: the default "Única" is hidden. */
export function variantName(name: string | null | undefined): string | null {
  return name && name.trim() && name !== "Única" ? name : null;
}

export function lineDescription(product: string, variant: string | null) {
  return variant ? `${product} (${variant})` : product;
}

/** Charged price: the offer, if it is lower than the regular price and has not expired. */
export function currentPrice(
  price: string,
  offer?: string | null,
  until?: Date | string | null,
  now: Date = new Date(),
): { price: string; compareAtPrice: string | null } {
  const active = !until || new Date(until).getTime() > now.getTime();
  if (active && offer != null && offer !== "" && Number(offer) > 0 && Number(offer) < Number(price)) {
    return { price: offer, compareAtPrice: price };
  }
  return { price, compareAtPrice: null };
}

/** Sums in cents to avoid floating point errors. */
export function linesTotal(lines: { price: string; quantity: number }[]): number {
  return lines.reduce((total, l) => total + Math.round(Number(l.price) * 100) * l.quantity, 0) / 100;
}

export function subtractDiscount(subtotal: number, discount: number): number {
  return Math.round((subtotal - discount) * 100) / 100;
}
