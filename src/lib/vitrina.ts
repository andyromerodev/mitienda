import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getTiendaPorSlug, suscripcionVigente } from "@/lib/acceso";
import { isStorePending } from "@/features/store-approval/domain/store-approval";
import { slugDesdeHost } from "@/lib/dominio";
import { conTienda } from "@/db";
import { listarCategorias } from "@/lib/consultas";

/** Ruta base de los enlaces: "" en el subdominio, "/tienda/<slug>" en el dominio raíz. */
export async function baseVitrina(slug: string): Promise<string> {
  const host = (await headers()).get("host");
  return slugDesdeHost(host) === slug ? "" : `/tienda/${slug}`;
}

/** Tienda visible al público o 404. */
export const tiendaPublica = cache(async (slug: string) => {
  const tienda = await getTiendaPorSlug(slug);
  if (!tienda || isStorePending(tienda.estado)) notFound();
  return { tienda, disponible: suscripcionVigente(tienda) };
});

/** Categorías de la vitrina; cacheada por request (la usan el layout y el catálogo). */
export const categoriasVitrina = cache((tiendaId: string) => conTienda(tiendaId, listarCategorias));

export { enlaceWhatsapp } from "@/lib/whatsapp";
