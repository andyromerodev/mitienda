"use client";

import { ShoppingBag } from "lucide-react";
import { ItemBoton } from "@/components/barra-inferior";
import { useCarrito } from "@/components/carrito/contexto";

/** Botón del pedido en la cabecera (escritorio). */
export function BotonCarritoCabecera() {
  const carrito = useCarrito();
  if (!carrito) return null;
  const { unidades, abierto, setAbierto } = carrito;
  return (
    <button
      type="button"
      onClick={() => setAbierto(true)}
      aria-haspopup="dialog"
      aria-expanded={abierto}
      className="hover:bg-muted focus-visible:ring-ring/50 relative hidden size-10 shrink-0 items-center justify-center rounded-full border outline-none focus-visible:ring-[3px] md:inline-flex"
    >
      <ShoppingBag className="size-5" aria-hidden />
      <span className="sr-only">Ver pedido{unidades ? ` (${unidades} ${unidades === 1 ? "producto" : "productos"})` : ""}</span>
      {unidades > 0 && (
        <span
          aria-hidden
          className="bg-primary text-primary-foreground absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[0.7rem] leading-none font-semibold tabular-nums"
        >
          {unidades > 99 ? "99+" : unidades}
        </span>
      )}
    </button>
  );
}

/** Ítem "Pedido" de la barra inferior (móvil). */
export function ItemCarrito() {
  const carrito = useCarrito();
  if (!carrito) return null;
  return (
    <ItemBoton
      onClick={() => carrito.setAbierto(true)}
      icono={ShoppingBag}
      etiqueta="Pedido"
      activo={carrito.unidades > 0}
      expandido={carrito.abierto}
      insignia={carrito.unidades}
    />
  );
}
