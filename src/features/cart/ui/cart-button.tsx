"use client";

import { ShoppingBag } from "lucide-react";
import { ItemBoton } from "@/components/barra-inferior";
import { useCart } from "./cart-context";

/** Order button in the header (desktop). */
export function HeaderCartButton() {
  const cart = useCart();
  if (!cart) return null;
  const { units, open, setOpen } = cart;
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-haspopup="dialog"
      aria-expanded={open}
      className="hover:bg-muted focus-visible:ring-ring/50 relative hidden size-10 shrink-0 items-center justify-center rounded-full border outline-none focus-visible:ring-[3px] md:inline-flex"
    >
      <ShoppingBag className="size-5" aria-hidden />
      <span className="sr-only">Ver pedido{units ? ` (${units} ${units === 1 ? "producto" : "productos"})` : ""}</span>
      {units > 0 && (
        <span
          aria-hidden
          className="bg-primary text-primary-foreground absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[0.7rem] leading-none font-semibold tabular-nums"
        >
          {units > 99 ? "99+" : units}
        </span>
      )}
    </button>
  );
}

/** "Pedido" item of the bottom bar (mobile). */
export function CartBarItem() {
  const cart = useCart();
  if (!cart) return null;
  return (
    <ItemBoton
      onClick={() => cart.setOpen(true)}
      icono={ShoppingBag}
      etiqueta="Pedido"
      activo={cart.units > 0}
      expandido={cart.open}
      insignia={cart.units}
    />
  );
}
