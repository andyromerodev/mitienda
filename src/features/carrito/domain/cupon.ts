/** Reglas puras de cupones: sin base de datos ni formato. */

type ValorCupon = { tipo: "porcentaje" | "monto"; valor: string };
type VigenciaCupon = { activo: boolean; desde: Date | null; hasta: Date | null; maxUsos: number | null };

/** "verano 10" -> "VERANO10". Solo letras, números y guiones. */
export function normalizarCodigo(codigo: string): string {
  return codigo
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "");
}

/** Descuento en moneda (redondeado a céntimos), nunca mayor que el subtotal. */
export function calcularDescuento(cupon: ValorCupon, subtotal: number): number {
  const cent = Math.round(subtotal * 100);
  const desc =
    cupon.tipo === "porcentaje"
      ? Math.round((cent * Math.min(100, Number(cupon.valor))) / 100)
      : Math.round(Number(cupon.valor) * 100);
  return Math.max(0, Math.min(cent, desc)) / 100;
}

export type EstadoCupon = "activo" | "pausado" | "programado" | "vencido" | "agotado";

export function estadoCupon(c: VigenciaCupon, usos: number, ahora = new Date()): EstadoCupon {
  if (!c.activo) return "pausado";
  if (c.hasta && c.hasta.getTime() <= ahora.getTime()) return "vencido";
  if (c.maxUsos != null && usos >= c.maxUsos) return "agotado";
  if (c.desde && c.desde.getTime() > ahora.getTime()) return "programado";
  return "activo";
}
