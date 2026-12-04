"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SingleVariant } from "@/features/cart/infrastructure/single-variants";
import { favoritesView, type FavoritesResult } from "@/features/favorites/domain/favorites-view";
import { useFavorites } from "@/features/favorites/ui/use-favorites";
import { ProductCard, type CardProduct } from "./product-card";

export type FavoriteItem = { id: string; product: CardProduct; single: SingleVariant | null };

export function FavoritesScreen({
  slug,
  base,
  currency,
  loadFavorites,
}: {
  slug: string;
  base: string;
  currency: string;
  loadFavorites: (ids: string[]) => Promise<FavoritesResult<FavoriteItem>>;
}) {
  const { ids, ready } = useFavorites(slug);
  const [result, setResult] = useState<FavoritesResult<FavoriteItem> | null>(null);
  const view = favoritesView(ready, ids, result);
  const pending = view.status === "loading" && ready;

  useEffect(() => {
    if (!pending) return;
    let stale = false;
    loadFavorites(ids)
      .catch((): FavoritesResult<FavoriteItem> => ({ ok: false }))
      .then((next) => {
        if (!stale) setResult(next);
      });
    return () => {
      stale = true;
    };
  }, [pending, ids, loadFavorites]);

  if (view.status === "loading") {
    return <p role="status" className="text-muted-foreground py-16 text-center">Cargando tus favoritos…</p>;
  }
  if (view.status === "error") {
    return (
      <div className="space-y-3 py-16 text-center">
        <p role="alert" className="text-muted-foreground">No pudimos cargar tus favoritos.</p>
        <Button variant="outline" onClick={() => setResult(null)}>
          Reintentar
        </Button>
      </div>
    );
  }
  if (view.status === "empty") {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <Heart className="text-muted-foreground size-10" aria-hidden />
        <p className="font-medium">Aún no tienes favoritos</p>
        <p className="text-muted-foreground max-w-xs text-sm">Toca el corazón de un producto para guardarlo aquí.</p>
        <Button asChild>
          <Link href={base || "/"}>Ver productos</Link>
        </Button>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {view.items.map(({ id, product, single }) => (
        <ProductCard key={id} product={product} single={single} shopSlug={slug} base={base} currency={currency} />
      ))}
    </div>
  );
}
