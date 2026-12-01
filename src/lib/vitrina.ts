import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getTiendaPorSlug, suscripcionVigente } from "@/lib/acceso";
import { slugDesdeHost } from "@/lib/dominio";

/** Ruta base de los enlaces: "" en el subdominio, "/tienda/<slug>" en el dominio raíz. */
export async function baseVitrina(slug: string): Promise<string> {
  const host = (await headers()).get("host");
  return slugDesdeHost(host) === slug ? "" : `/tienda/${slug}`;
}

/** Tienda visible al público o 404. */
export const tiendaPublica = cache(async (slug: string) => {
  const tienda = await getTiendaPorSlug(slug);
  if (!tienda) notFound();
  return { tienda, disponible: suscripcionVigente(tienda) };
});

export function enlaceWhatsapp(numero: string, texto: string) {
  return `https://wa.me/${numero.replace(/\D/g, "")}?text=${encodeURIComponent(texto)}`;
}
