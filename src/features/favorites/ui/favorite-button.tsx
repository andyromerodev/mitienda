"use client";

import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFavorites } from "./use-favorites";

export function FavoriteButton({ slug, productId, product, className }: { slug: string; productId: string; product: string; className?: string }) {
  const { ids, toggle } = useFavorites(slug);
  const saved = ids.includes(productId);
  return (
    <button
      type="button"
      onClick={() => toggle(productId)}
      aria-pressed={saved}
      aria-label={`Favorito: ${product}`}
      className={cn(
        "bg-background/90 focus-visible:ring-ring/50 inline-flex size-11 items-center justify-center rounded-full border outline-none focus-visible:ring-[3px] md:size-9",
        className,
      )}
    >
      <Heart className={cn("size-5", saved && "fill-red-600 text-red-600")} aria-hidden />
    </button>
  );
}
