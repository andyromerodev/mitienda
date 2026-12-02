/** Perú no tiene horario de verano: Lima es siempre UTC-5. */
const DESFASE_LIMA_MS = 5 * 60 * 60 * 1000;

/** Fecha de hoy en Lima como "AAAA-MM-DD". */
export function hoyLima(ahora = new Date()): string {
  return new Date(ahora.getTime() - DESFASE_LIMA_MS).toISOString().slice(0, 10);
}

/** ¿Es "AAAA-MM-DD" una fecha válida? */
export function esFechaValida(fecha: string | undefined | null): fecha is string {
  return !!fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && !Number.isNaN(Date.parse(`${fecha}T00:00:00Z`));
}

/** Instante en que empieza el día `fecha` (por defecto hoy) en Lima. */
export function inicioDelDiaLima(fecha: string = hoyLima()): Date {
  return new Date(Date.parse(`${fecha}T00:00:00Z`) + DESFASE_LIMA_MS);
}

/** Suma días a "AAAA-MM-DD". */
export function sumarDias(fecha: string, dias: number): string {
  return new Date(Date.parse(`${fecha}T00:00:00Z`) + dias * 86_400_000).toISOString().slice(0, 10);
}
