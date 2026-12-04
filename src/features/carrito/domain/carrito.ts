import { MAX_CANTIDAD_LINEA, MAX_LINEAS_PEDIDO, type LineaCarrito } from "./pedido";

/** Operaciones puras sobre las líneas del carrito. */

const VACIO: LineaCarrito[] = [];

/** Tope de una línea: stock conocido y el máximo permitido. */
export function topeLinea(l: { stock: number | null }) {
  return Math.min(MAX_CANTIDAD_LINEA, l.stock ?? MAX_CANTIDAD_LINEA);
}

/** Lee lo guardado; descarta lo que no sea una línea válida. */
export function parsearLineas(raw: string | null): LineaCarrito[] {
  if (!raw) return VACIO;
  try {
    const datos: unknown = JSON.parse(raw);
    if (!Array.isArray(datos)) return VACIO;
    return datos
      .filter(
        (l): l is LineaCarrito =>
          l && typeof l.varianteId === "string" && typeof l.producto === "string" && typeof l.precio === "string" && Number.isInteger(l.cantidad) && l.cantidad > 0,
      )
      .slice(0, MAX_LINEAS_PEDIDO);
  } catch {
    return VACIO;
  }
}

/** Devuelve la misma lista si el carrito está lleno. */
export function agregarLinea(lineas: LineaCarrito[], nueva: LineaCarrito): LineaCarrito[] {
  const existente = lineas.find((l) => l.varianteId === nueva.varianteId);
  if (existente) {
    const tope = topeLinea(nueva);
    return lineas.map((l) => (l === existente ? { ...nueva, cantidad: Math.min(tope, existente.cantidad + nueva.cantidad) } : l));
  }
  if (lineas.length >= MAX_LINEAS_PEDIDO) return lineas;
  return [...lineas, { ...nueva, cantidad: Math.min(topeLinea(nueva), nueva.cantidad) }];
}

export function cambiarCantidad(lineas: LineaCarrito[], varianteId: string, cantidad: number): LineaCarrito[] {
  return lineas.map((l) => (l.varianteId === varianteId ? { ...l, cantidad: Math.max(1, Math.min(topeLinea(l), cantidad)) } : l));
}

export function quitarLinea(lineas: LineaCarrito[], varianteId: string): LineaCarrito[] {
  return lineas.filter((l) => l.varianteId !== varianteId);
}
