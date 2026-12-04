"use server";

import { z } from "zod";
import { conTienda } from "@/db";
import { findSingleVariants } from "@/features/cart/infrastructure/single-variants";
import type { FavoriteItem } from "@/features/catalog/ui/favorites-screen";
import { MAX_FAVORITES } from "@/features/favorites/domain/favorites";
import type { FavoritesResult } from "@/features/favorites/domain/favorites-view";
import { getTiendaPorSlug, suscripcionVigente } from "@/lib/acceso";
import { listarProductos } from "@/lib/consultas";

const schema = z.array(z.string()).max(MAX_FAVORITES);

/** Published products for the ids a visitor saved in their browser. */
export async function loadFavorites(slug: string, input: string[]): Promise<FavoritesResult<FavoriteItem>> {
  try {
    const parsed = schema.safeParse(input);
    if (!parsed.success) return { ok: false };
    const shop = await getTiendaPorSlug(slug);
    if (!shop || !suscripcionVigente(shop)) return { ok: false };
    // Anything that is not a uuid cannot be a product: skip it instead of failing the whole list.
    const ids = parsed.data.filter((id) => z.uuid().safeParse(id).success);
    const items = await conTienda(shop.id, async (tx) => {
      const products = await listarProductos(tx, { ids, soloPublicados: true, limite: MAX_FAVORITES });
      const singles = await findSingleVariants(tx, products.map((p) => p.id));
      return products.map((p) => ({
        id: p.id,
        product: {
          id: p.id,
          nombre: p.nombre,
          slug: p.slug,
          marca: p.marca,
          precioMin: p.precioMin,
          precioMax: p.precioMax,
          oferta: p.oferta,
          stock: p.stock,
          imagen: p.imagen,
        },
        single: singles.get(p.id) ?? null,
      }));
    });
    return { ok: true, requested: parsed.data, items };
  } catch (error) {
    console.error("loadFavorites", error);
    return { ok: false };
  }
}
