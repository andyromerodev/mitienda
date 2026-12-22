import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { RateLimitError } from "@/lib/errores";
import { suscripcionVigente } from "@/lib/suscripcion";
import type { Plan, Tienda } from "@/db/schema";

/**
 * Límites pensados para los planes gratuitos de Neon y Cloudflare.
 * Ajusta los números aquí; el resto del código los lee de este archivo.
 */
export const DIAS_PRUEBA = 7;

/** Tiendas en prueba que puede tener una misma cuenta. */
export const MAX_TIENDAS_EN_PRUEBA_POR_USUARIO = 1;

/** Freno de emergencia: tiendas nuevas en toda la plataforma en 24 horas. */
export const MAX_TIENDAS_NUEVAS_POR_DIA = 20;

type Limites = { productos: number | null; variantesPorProducto: number; imagenesPorProducto: number };

export const LIMITES_PRUEBA: Limites = { productos: 20, variantesPorProducto: 5, imagenesPorProducto: 3 };
const LIMITES_PAGADOS = { variantesPorProducto: 50, imagenesPorProducto: 8 };

/** Límites efectivos de una tienda: la prueba manda sobre el plan. */
export function limitesDe(tienda: Tienda, plan?: Plan | null): Limites {
  if (tienda.estado === "prueba") return LIMITES_PRUEBA;
  return { productos: plan?.maxProductos ?? null, ...LIMITES_PAGADOS };
}

/** Bloquea altas cuando la prueba o el plan vencieron (leer y borrar sigue permitido). */
export function exigirPlanVigente(tienda: Tienda) {
  if (!suscripcionVigente(tienda)) {
    throw new Error(
      tienda.estado === "prueba"
        ? "Tu prueba gratis terminó. Elige un plan para seguir agregando."
        : "Tu plan venció. Renuévalo para seguir agregando.",
    );
  }
}

type LimitadorCF = { limit(opciones: { key: string }): Promise<{ success: boolean }> };

/**
 * Límite de velocidad por usuario con el binding de Rate Limiting de Workers
 * (`LIMITE_ESCRITURAS` en wrangler.jsonc). Fuera de Cloudflare no hace nada.
 */
export async function frenarRafagas(usuarioId: string) {
  let limitador: LimitadorCF | undefined;
  try {
    limitador = (getCloudflareContext().env as unknown as { LIMITE_ESCRITURAS?: LimitadorCF }).LIMITE_ESCRITURAS;
  } catch {
    return;
  }
  if (!limitador) return;
  const { success } = await limitador.limit({ key: `escritura:${usuarioId}` });
  if (!success) throw new RateLimitError("Vas muy rápido. Espera un minuto e inténtalo de nuevo.");
}

/** Correos de "olvidé mi contraseña" que puede recibir una cuenta en 24 horas. */
export const MAX_CORREOS_RESTABLECER_POR_DIA = 5;

async function permitirPorClaves(
  binding: "LIMITE_CORREOS" | "LIMITE_INGRESOS" | "LIMITE_REGISTROS",
  claves: string[],
): Promise<boolean> {
  let limitador: LimitadorCF | undefined;
  try {
    limitador = (getCloudflareContext().env as unknown as Record<string, LimitadorCF | undefined>)[binding];
  } catch {
    return true;
  }
  if (!limitador) return true;
  for (const key of claves) {
    const { success } = await limitador.limit({ key });
    if (!success) return false;
  }
  return true;
}

/**
 * Freno para los pedidos de restablecer contraseña (binding `LIMITE_CORREOS`):
 * por IP y por correo, para que el formulario no sirva para mandar spam.
 * Devuelve false si hay que rechazar. Fuera de Cloudflare siempre deja pasar.
 */
export function permitirPedidoCorreo(claves: string[]): Promise<boolean> {
  return permitirPorClaves("LIMITE_CORREOS", claves);
}

/**
 * Freno para ingresos y eliminación de cuenta cliente (binding `LIMITE_INGRESOS`, 5 por minuto).
 * Fuera de Cloudflare siempre deja pasar.
 */
export function permitirIngresoCliente(claves: string[]): Promise<boolean> {
  return permitirPorClaves("LIMITE_INGRESOS", claves);
}

/**
 * Freno para registros de cuenta cliente (binding `LIMITE_REGISTROS`, 3 por minuto).
 * Fuera de Cloudflare siempre deja pasar.
 */
export function permitirRegistroCliente(claves: string[]): Promise<boolean> {
  return permitirPorClaves("LIMITE_REGISTROS", claves);
}

/**
 * Freno para los pedidos de la vitrina (binding `LIMITE_PEDIDOS`, 5 por minuto):
 * evita que alguien llene de pedidos falsos la lista de una tienda.
 * Fuera de Cloudflare siempre deja pasar.
 */
export async function permitirPedidoVitrina(clave: string): Promise<boolean> {
  let limitador: LimitadorCF | undefined;
  try {
    limitador = (getCloudflareContext().env as unknown as { LIMITE_PEDIDOS?: LimitadorCF }).LIMITE_PEDIDOS;
  } catch {
    return true;
  }
  if (!limitador) return true;
  return (await limitador.limit({ key: clave })).success;
}

/**
 * Freno para los eventos de analítica de la vitrina (binding `LIMITE_EVENTOS`):
 * por tienda e IP, para que nadie infle las visitas ni gaste escrituras de la base.
 * Devuelve false si hay que descartar el evento. Fuera de Cloudflare siempre deja pasar.
 */
export async function permitirEventoVitrina(clave: string): Promise<boolean> {
  let limitador: LimitadorCF | undefined;
  try {
    limitador = (getCloudflareContext().env as unknown as { LIMITE_EVENTOS?: LimitadorCF }).LIMITE_EVENTOS;
  } catch {
    return true;
  }
  if (!limitador) return true;
  return (await limitador.limit({ key: clave })).success;
}
