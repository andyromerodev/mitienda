import type { Tienda } from "@/db/schema";
import { isStorePubliclyVisible } from "@/features/store-approval/domain/store-approval";

/** ¿La suscripción de la tienda está vigente? */
export function suscripcionVigente(tienda: Pick<Tienda, "estado" | "planVenceEn">): boolean {
  return isStorePubliclyVisible(tienda);
}

/** Días que faltan para que venza el plan (negativo si ya venció). */
export function diasParaVencer(tienda: Tienda): number {
  if (!tienda.planVenceEn) return 0;
  return Math.ceil((tienda.planVenceEn.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
}
