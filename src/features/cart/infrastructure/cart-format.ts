import { MAX_ORDER_LINES, type CartLine } from "../domain/order";

/**
 * Saved cart format. The keys stay in Spanish on purpose: carts already stored
 * in buyers' browsers must keep loading.
 */
type StoredLine = {
  varianteId: string;
  productoId: string;
  producto: string;
  variante: string | null;
  precio: string;
  precioAntes: string | null;
  foto: string | null;
  cantidad: number;
  stock: number | null;
};

const EMPTY: CartLine[] = [];

/** Drops anything that is not a valid line. Returns a stable empty list. */
export function parseLines(raw: string | null): CartLine[] {
  if (!raw) return EMPTY;
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return EMPTY;
    return data
      .filter(
        (l): l is StoredLine =>
          l && typeof l.varianteId === "string" && typeof l.producto === "string" && typeof l.precio === "string" && Number.isInteger(l.cantidad) && l.cantidad > 0,
      )
      .slice(0, MAX_ORDER_LINES)
      .map((l) => ({
        variantId: l.varianteId,
        productId: l.productoId,
        product: l.producto,
        variant: l.variante,
        price: l.precio,
        compareAtPrice: l.precioAntes,
        photo: l.foto,
        quantity: l.cantidad,
        stock: l.stock,
      }));
  } catch {
    return EMPTY;
  }
}

export function serializeLines(lines: CartLine[]): string {
  return JSON.stringify(
    lines.map(
      (l): StoredLine => ({
        varianteId: l.variantId,
        productoId: l.productId,
        producto: l.product,
        variante: l.variant,
        precio: l.price,
        precioAntes: l.compareAtPrice,
        foto: l.photo,
        cantidad: l.quantity,
        stock: l.stock,
      }),
    ),
  );
}
