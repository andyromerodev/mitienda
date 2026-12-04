import { formatoMoneda } from "@/lib/utils";

/** Pedidos por WhatsApp desde la vitrina. Sin "server-only": lo usan cliente y servidor. */

export const MAX_LINEAS_PEDIDO = 50;
export const MAX_CANTIDAD_LINEA = 999;

export type LineaCarrito = {
  varianteId: string;
  productoId: string;
  producto: string;
  /** null si la variante es "Única" */
  variante: string | null;
  /** Precio unitario vigente (con oferta si la hay) */
  precio: string;
  /** Precio sin oferta, solo si hay oferta (para mostrarlo tachado) */
  precioAntes: string | null;
  foto: string | null;
  cantidad: number;
  /** Stock conocido al agregar; null si no se conoce */
  stock: number | null;
};

export type Entrega = "delivery" | "recojo";

export type DatosCliente = {
  nombre: string;
  telefono: string;
  entrega: Entrega;
  direccion: string;
  nota: string;
};

/** Nombre visible de la variante: "Única" no se muestra. */
export function nombreVariante(nombre: string | null | undefined): string | null {
  return nombre && nombre.trim() && nombre !== "Única" ? nombre : null;
}

export function descripcionLinea(producto: string, variante: string | null) {
  return variante ? `${producto} (${variante})` : producto;
}

/**
 * Precio que se cobra: `variantes.precio_oferta` si es menor que el precio normal
 * y la oferta del producto (`productos.oferta_hasta`) no venció.
 */
export function precioVigente(
  precio: string,
  oferta?: string | null,
  hasta?: Date | string | null,
  ahora: Date = new Date(),
): { precio: string; antes: string | null } {
  const vigente = !hasta || new Date(hasta).getTime() > ahora.getTime();
  if (vigente && oferta != null && oferta !== "" && Number(oferta) > 0 && Number(oferta) < Number(precio)) {
    return { precio: oferta, antes: precio };
  }
  return { precio, antes: null };
}

/** Suma en céntimos para evitar errores de coma flotante. */
export function totalLineas(lineas: { precio: string; cantidad: number }[]): number {
  return lineas.reduce((t, l) => t + Math.round(Number(l.precio) * 100) * l.cantidad, 0) / 100;
}

/** Texto del pedido que se abre en WhatsApp. */
export function mensajePedido({
  numero,
  lineas,
  total,
  datos,
  moneda,
  extras = [],
}: {
  numero: number | null;
  lineas: { descripcion: string; cantidad: number; precio: string }[];
  total: number;
  datos: DatosCliente;
  moneda: string;
  /** Líneas adicionales antes del total (ej. "Cupón VERANO: −S/ 5.00"). */
  extras?: string[];
}): string {
  const items = lineas.map(
    (l) => `• ${l.cantidad} × ${l.descripcion} — ${formatoMoneda((Math.round(Number(l.precio) * 100) * l.cantidad) / 100, moneda)}`,
  );
  const extra = [`Nombre: ${datos.nombre.trim()}`];
  if (datos.telefono.trim()) extra.push(`Teléfono: ${datos.telefono.trim()}`);
  if (datos.nota.trim()) extra.push(`Nota: ${datos.nota.trim()}`);
  return [
    `Hola, quiero hacer este pedido${numero ? ` (#${numero})` : ""}:`,
    ...items,
    ...extras,
    `Total: ${formatoMoneda(total, moneda)}`,
    `Entrega: ${datos.entrega === "delivery" ? `Delivery a ${datos.direccion.trim()}` : "Recojo en tienda"}`,
    extra.join(" / "),
  ].join("\n");
}
