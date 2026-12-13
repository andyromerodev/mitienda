import { getCountryConfig } from "./countries";

/** Métodos de pago de la caja. Se guarda `valor` en ventas.metodo_pago. */
export const METODOS_PAGO = [
  { valor: "efectivo", etiqueta: "Efectivo" },
  { valor: "yape", etiqueta: "Yape" },
  { valor: "plin", etiqueta: "Plin" },
  { valor: "transfermovil", etiqueta: "Transfermóvil" },
  { valor: "enzona", etiqueta: "EnZona" },
  { valor: "zelle", etiqueta: "Zelle" },
  { valor: "tarjeta", etiqueta: "Tarjeta" },
] as const;

export type MetodoPago = (typeof METODOS_PAGO)[number]["valor"];

export const VALORES_METODO_PAGO = METODOS_PAGO.map((m) => m.valor) as [MetodoPago, ...MetodoPago[]];

export function paymentMethodsForCountry(countryCode?: string | null) {
  const allowed = new Set(getCountryConfig(countryCode).paymentMethods);
  return METODOS_PAGO.filter((m) => allowed.has(m.valor));
}

export function etiquetaMetodoPago(valor: string | null | undefined): string {
  return METODOS_PAGO.find((m) => m.valor === valor)?.etiqueta ?? valor ?? "—";
}
