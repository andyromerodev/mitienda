"use client";

import Link from "next/link";
import { Check, Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { quickAddState } from "../domain/quick-add";
import type { SingleVariant } from "../infrastructure/single-variants";
import { useCart } from "./cart-context";

const STEP_BUTTON = "hover:bg-muted flex size-11 items-center justify-center disabled:opacity-40 md:size-9";

/**
 * Catalog card control. It must be a sibling of the card link, inside a
 * `relative` container whose top is the product photo.
 */
export function QuickAdd({
  productId,
  product,
  photo,
  stock,
  single,
  href,
}: {
  productId: string;
  product: string;
  photo: string | null;
  stock: number;
  single: SingleVariant | null;
  href: string;
}) {
  const cart = useCart();
  if (!cart) return null;
  const state = quickAddState({ productId, stock: single?.stock ?? stock, variantId: single?.variantId ?? null }, cart.lines);
  const quantity = state.kind === "added" || state.kind === "choose" ? state.quantity : 0;

  return (
    <>
      {quantity > 0 && (
        <span className="bg-primary text-primary-foreground pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs leading-snug font-medium">
          <Check className="size-3" aria-hidden /> En tu pedido: {quantity}
        </span>
      )}
      <div className="mt-auto px-3 pt-2 pb-3">
        {state.kind === "choose" ? (
          <Button asChild variant="outline" className="h-12 w-full rounded-full md:h-11">
            <Link href={href}>Elegir opciones</Link>
          </Button>
        ) : state.kind === "added" && single ? (
          <div role="group" aria-label={`Cantidad de ${product}`} className="bg-background flex items-center justify-between overflow-hidden rounded-full">
            <button
              type="button"
              aria-label={state.quantity === 1 ? `Quitar ${product} del pedido` : "Quitar uno"}
              onClick={() => (state.quantity === 1 ? cart.remove(single.variantId) : cart.changeQuantity(single.variantId, state.quantity - 1))}
              className={STEP_BUTTON}
            >
              {state.quantity === 1 ? <Trash2 className="size-4" aria-hidden /> : <Minus className="size-4" aria-hidden />}
            </button>
            <span className="text-sm font-medium tabular-nums" aria-live="polite">
              {state.quantity}
            </span>
            <button
              type="button"
              aria-label="Agregar uno"
              disabled={!state.canIncrease}
              onClick={() => cart.changeQuantity(single.variantId, state.quantity + 1)}
              className={STEP_BUTTON}
            >
              <Plus className="size-4" aria-hidden />
            </button>
          </div>
        ) : (
          <Button
            type="button"
            className="h-12 w-full rounded-full md:h-11"
            disabled={state.kind === "soldOut" || !single}
            aria-label={state.kind === "soldOut" ? undefined : `Agregar ${product} al pedido`}
            onClick={() => single && cart.add({ ...single, productId, product, photo, quantity: 1 })}
          >
            {state.kind === "soldOut" ? (
              "Agotado"
            ) : (
              <>
                <Plus className="size-4" aria-hidden /> Agregar
              </>
            )}
          </Button>
        )}
      </div>
    </>
  );
}
