import { formatoMoneda } from "@/lib/utils";
import type { DatosCliente } from "@/features/carrito/domain/pedido";

/** Pedidos por WhatsApp desde la vitrina. Sin "server-only": lo usan cliente y servidor. */

export * from "@/features/carrito/domain/pedido";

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
