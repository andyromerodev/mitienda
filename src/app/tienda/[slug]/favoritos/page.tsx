import type { Metadata } from "next";
import { FavoritesScreen } from "@/features/catalog/ui/favorites-screen";
import { baseVitrina, tiendaPublica } from "@/lib/vitrina";
import { loadFavorites } from "../favorites-actions";

/** Personal to each browser: nothing for search engines to index. */
export const metadata: Metadata = { title: "Favoritos", robots: { index: false, follow: true } };

export default async function Favorites({ params }: PageProps<"/tienda/[slug]/favoritos">) {
  const { slug } = await params;
  const { tienda, disponible } = await tiendaPublica(slug);
  if (!disponible) return null;
  const base = await baseVitrina(slug);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Favoritos</h1>
      <FavoritesScreen slug={slug} base={base} currency={tienda.moneda} loadFavorites={loadFavorites.bind(null, tienda.slug)} />
    </div>
  );
}
