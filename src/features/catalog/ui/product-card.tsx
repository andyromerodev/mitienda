import Link from "next/link";
import { ImageOff } from "lucide-react";
import { QuickAdd } from "@/features/cart/ui/quick-add";
import type { SingleVariant } from "@/features/cart/infrastructure/single-variants";
import { FavoriteButton } from "@/features/favorites/ui/favorite-button";
import { formatoMoneda } from "@/lib/utils";

/** Row returned by the product list query. */
export type CardProduct = {
  id: string;
  nombre: string;
  slug: string;
  marca: string | null;
  precioMin: string | null;
  precioMax: string | null;
  oferta: string | null;
  stock: number;
  imagen: string | null;
};

export function ProductCard({
  product: p,
  single,
  shopSlug,
  base,
  currency,
}: {
  product: CardProduct;
  single: SingleVariant | null;
  shopSlug: string;
  base: string;
  currency: string;
}) {
  const href = `${base}/p/${p.slug}`;
  return (
    <div className="bg-card relative flex flex-col overflow-hidden rounded-[28px]">
      <Link href={href} className="group">
        <div className="bg-muted aspect-square overflow-hidden">
          {p.imagen ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.imagen} alt={p.nombre} loading="lazy" className="size-full object-cover transition-transform group-hover:scale-105" />
          ) : (
            <div className="flex size-full items-center justify-center">
              <ImageOff className="text-muted-foreground size-8" />
            </div>
          )}
        </div>
        <div className="space-y-1 px-3 pt-3">
          <p className="line-clamp-2 text-base leading-snug font-medium">{p.nombre}</p>
          {p.marca && <p className="text-muted-foreground text-xs">{p.marca}</p>}
          {p.oferta != null ? (
            <p className="text-sm">
              <span className="font-semibold text-red-600 dark:text-red-400">{formatoMoneda(p.oferta, currency)}</span>{" "}
              <span className="text-muted-foreground text-xs line-through">{formatoMoneda(p.precioMin, currency)}</span>
            </p>
          ) : (
            <p className="text-sm font-semibold">
              {p.precioMin == null ? "" : p.precioMin !== p.precioMax ? "desde " : ""}
              {p.precioMin != null && formatoMoneda(p.precioMin, currency)}
            </p>
          )}
          {p.stock <= 0 && <p className="text-destructive text-xs">Agotado</p>}
        </div>
      </Link>
      {/* Same box as the photo: the heart sits bottom-right, clear of the cart badge on narrow cards. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-square">
        <FavoriteButton slug={shopSlug} productId={p.id} product={p.nombre} className="pointer-events-auto absolute right-2 bottom-2" />
      </div>
      <QuickAdd productId={p.id} product={p.nombre} photo={p.imagen} stock={p.stock} single={single} href={href} />
    </div>
  );
}
