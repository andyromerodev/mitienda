/** Subdominios que nunca son tiendas. */
export const SUBDOMINIOS_RESERVADOS = new Set(["www", "app", "admin", "api", "panel", "static", "mail"]);

export function dominioRaiz(): string {
  return (process.env.ROOT_DOMAIN ?? process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "localhost:3000").toLowerCase();
}

/**
 * Devuelve el slug de tienda si el host es <slug>.<dominio raíz>.
 * "ferreteria-lucho.mitienda.pe" -> "ferreteria-lucho"
 * "ferreteria-lucho.localhost:3000" -> "ferreteria-lucho" (desarrollo)
 */
export function slugDesdeHost(host: string | null | undefined): string | null {
  if (!host) return null;
  const h = host.toLowerCase();
  const raiz = dominioRaiz();
  const raizSinPuerto = raiz.split(":")[0];
  const hostSinPuerto = h.split(":")[0];
  let sub: string | null = null;
  if (hostSinPuerto.endsWith(`.${raizSinPuerto}`)) {
    sub = hostSinPuerto.slice(0, -(raizSinPuerto.length + 1));
  }
  if (!sub || sub.includes(".") || SUBDOMINIOS_RESERVADOS.has(sub)) return null;
  return sub;
}

/** URL pública de la vitrina de una tienda. */
export function urlTienda(slug: string): string {
  const raiz = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "localhost:3000";
  const protocolo = raiz.startsWith("localhost") ? "http" : "https";
  return `${protocolo}://${slug}.${raiz}`;
}
