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

/**
 * workers.dev no admite un subdominio más por tienda, así que ahí las
 * vitrinas viven en una ruta: <raíz>/tienda/<slug>.
 */
export function tiendasEnSubdominio(raiz: string): boolean {
  return !raiz.split(":")[0].endsWith(".workers.dev");
}

/** Dirección de la vitrina sin protocolo, para mostrarla en textos. */
export function direccionTienda(slug: string, raiz = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "localhost:3000"): string {
  return tiendasEnSubdominio(raiz) ? `${slug}.${raiz}` : `${raiz}/tienda/${slug}`;
}

/** URL pública de la vitrina de una tienda. */
export function urlTienda(slug: string): string {
  const raiz = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "localhost:3000";
  const protocolo = raiz.startsWith("localhost") ? "http" : "https";
  return `${protocolo}://${direccionTienda(slug, raiz)}`;
}

/** URL absoluta de la app (dominio raíz). */
export function urlApp(ruta = ""): string {
  const raiz = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "localhost:3000";
  const protocolo = raiz.startsWith("localhost") ? "http" : "https";
  return `${protocolo}://${raiz}${ruta}`;
}
