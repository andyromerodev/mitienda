import type { MetadataRoute } from "next";
import { and, eq, gt, inArray, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import { urlTienda } from "@/lib/dominio";
import { urlApp } from "@/lib/dominio";

/** Google acepta hasta 50 000 direcciones por sitemap. */
const MAX_PRODUCTOS = 45_000;

/**
 * Landing, directorio (/clasificados, /ofertas), vitrinas con plan vigente + productos publicados de esas vitrinas.
 * Usa la conexión de plataforma (cruza tiendas) y solo lee datos que ya son públicos.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { tiendas, productos } = schema;
  const vigentes = await db()
    .select({ id: tiendas.id, slug: tiendas.slug, logoUrl: tiendas.logoUrl, createdAt: tiendas.createdAt })
    .from(tiendas)
    .where(and(ne(tiendas.estado, "pendiente"), ne(tiendas.estado, "suspendida"), gt(tiendas.planVenceEn, new Date())));

  const filas = vigentes.length
    ? await db()
        .select({ tiendaId: productos.tiendaId, slug: productos.slug, updatedAt: productos.updatedAt })
        .from(productos)
        .where(and(eq(productos.publicado, true), inArray(productos.tiendaId, vigentes.map((t) => t.id))))
        .limit(MAX_PRODUCTOS)
    : [];

  const slugPorTienda = new Map(vigentes.map((t) => [t.id, t.slug]));
  const ultimoCambio = new Map<string, Date>();
  for (const p of filas) {
    const previo = ultimoCambio.get(p.tiendaId);
    if (!previo || p.updatedAt > previo) ultimoCambio.set(p.tiendaId, p.updatedAt);
  }

  return [
    { url: urlApp("/"), changeFrequency: "weekly", priority: 1 },
    { url: urlApp("/clasificados"), changeFrequency: "daily", priority: 0.9 },
    { url: urlApp("/ofertas"), changeFrequency: "daily", priority: 0.9 },
    { url: urlApp("/privacidad"), changeFrequency: "monthly", priority: 0.4 },
    { url: urlApp("/eliminar-cuenta"), changeFrequency: "monthly", priority: 0.3 },
    ...vigentes.map((t) => ({
      url: urlTienda(t.slug),
      lastModified: ultimoCambio.get(t.id) ?? t.createdAt,
      changeFrequency: "daily" as const,
      priority: 0.8,
      ...(t.logoUrl ? { images: [t.logoUrl] } : {}),
    })),
    ...filas.map((p) => ({
      url: `${urlTienda(slugPorTienda.get(p.tiendaId)!)}/p/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}

// Siempre fresco: refleja tiendas y productos nuevos sin volver a desplegar.
export const dynamic = "force-dynamic";
