import type { Tienda } from "@/db/schema";

/** ¿La suscripción de la tienda está vigente? */
export function suscripcionVigente(tienda: Tienda): boolean {
  if (tienda.estado === "suspendida") return false;
  if (!tienda.planVenceEn) return false;
  return tienda.planVenceEn.getTime() > Date.now();
}

/** Días que faltan para que venza el plan (negativo si ya venció). */
export function diasParaVencer(tienda: Tienda): number {
  if (!tienda.planVenceEn) return 0;
  return Math.ceil((tienda.planVenceEn.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
}
