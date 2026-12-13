import { formatoMoneda } from "@/lib/utils";
import { linesTotal, type Customer } from "../domain/order";

/** Order text opened in WhatsApp. */
export function orderMessage({
  number,
  lines,
  total,
  customer,
  currency,
  extras = [],
}: {
  number: number | null;
  lines: { description: string; quantity: number; price: string }[];
  total: number;
  customer: Customer;
  currency: string;
  /** Extra lines before the total, e.g. the coupon. */
  extras?: string[];
}): string {
  const items = lines.map((l) => `• ${l.quantity} × ${l.description} — ${formatoMoneda(linesTotal([l]), currency)}`);
  const contact = [`Nombre: ${customer.name.trim()}`];
  if (customer.phone.trim()) contact.push(`Teléfono: ${customer.phone.trim()}`);
  if (customer.note.trim()) contact.push(`Nota: ${customer.note.trim()}`);
  return [
    `Hola, quiero hacer este pedido${number ? ` (#${number})` : ""}:`,
    ...items,
    ...extras,
    `Total: ${formatoMoneda(total, currency)}`,
    `Entrega: ${customer.fulfillment === "delivery" ? `Delivery a ${customer.address.trim()}` : "Recojo en tienda"}`,
    contact.join(" / "),
  ].join("\n");
}
