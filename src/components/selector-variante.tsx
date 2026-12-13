"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, MessageCircle, Minus, Plus, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MAX_LINE_QUANTITY, variantName } from "@/features/cart/domain/order";
import { useCart } from "@/features/cart/ui/cart-context";
import { cn, formatoMoneda } from "@/lib/utils";

type Variante = {
  id: string;
  nombre: string;
  /** Precio vigente (con oferta si la hay) */
  precio: string;
  /** Precio normal, solo cuando hay oferta */
  precioAntes?: string | null;
  stock: number;
  atributos: Record<string, string>;
  sku: string | null;
};

export function SelectorVariante({
  variantes,
  moneda,
  whatsapp,
  nombreProducto,
  nombreTienda,
  productoId,
  foto,
}: {
  variantes: Variante[];
  moneda: string;
  whatsapp: string | null;
  nombreProducto: string;
  nombreTienda: string;
  productoId: string;
  foto: string | null;
}) {
  const [elegida, setElegida] = useState(variantes.find((v) => v.stock > 0) ?? variantes[0]);
  const [cantidad, setCantidad] = useState(1);
  const [agregado, setAgregado] = useState(false);
  const carrito = useCart();
  if (!elegida) return <p className="text-muted-foreground">No disponible.</p>;

  // Lo que ya está en el pedido cuenta contra el stock disponible.
  const enPedido = carrito?.lines.find((l) => l.variantId === elegida.id)?.quantity ?? 0;
  const disponibleParaAgregar = Math.max(0, Math.min(MAX_LINE_QUANTITY, elegida.stock) - enPedido);
  // Con carrito, la cantidad no puede pasar de lo que aún se puede agregar.
  const topeCantidad = carrito ? Math.max(1, disponibleParaAgregar) : elegida.stock;
  const enlace = whatsapp ? `https://wa.me/${whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(mensajeDe())}` : "";

  function mensajeDe() {
    const detalle = variantes.length > 1 ? ` (${elegida!.nombre})` : "";
    return `Hola ${nombreTienda}, quiero pedir: ${cantidad} × ${nombreProducto}${detalle}${elegida!.sku ? ` [${elegida!.sku}]` : ""}. ¿Está disponible?`;
  }

  function agregar() {
    if (!carrito || !elegida || disponibleParaAgregar <= 0) return;
    carrito.add({
      variantId: elegida.id,
      productId: productoId,
      product: nombreProducto,
      variant: variantName(elegida.nombre),
      price: elegida.precio,
      compareAtPrice: elegida.precioAntes ?? null,
      photo: foto,
      quantity: Math.min(cantidad, disponibleParaAgregar),
      stock: elegida.stock,
    });
    setCantidad(1);
    setAgregado(true);
  }

  const agotado = elegida.stock <= 0;

  return (
    <div className="space-y-4">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-3xl font-semibold">{formatoMoneda(elegida.precio, moneda)}</span>
        {elegida.precioAntes && (
          <s className="text-muted-foreground text-lg">
            <span className="sr-only">Antes </span>
            {formatoMoneda(elegida.precioAntes, moneda)}
          </s>
        )}
        {elegida.precioAntes && Number(elegida.precioAntes) > 0 && (
          <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-semibold text-white">
            −{Math.round((1 - Number(elegida.precio) / Number(elegida.precioAntes)) * 100)}%
          </span>
        )}
      </p>
      {variantes.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {variantes.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => {
                setElegida(v);
                setAgregado(false);
                setCantidad((c) => Math.max(1, Math.min(c, v.stock)));
              }}
              className={cn(
                "min-h-11 rounded-md border px-4 text-sm md:min-h-9 md:px-3",
                v.id === elegida.id ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
                v.stock <= 0 && "opacity-50 line-through",
              )}
              aria-pressed={v.id === elegida.id}
            >
              {v.nombre}
            </button>
          ))}
        </div>
      )}
      <p className={cn("text-sm", agotado ? "text-destructive" : "text-muted-foreground")}>
        {agotado ? "Agotado" : elegida.stock <= 5 ? `¡Quedan ${elegida.stock}!` : "Disponible"}
      </p>
      {whatsapp && !agotado && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <div role="group" aria-label="Cantidad" className="flex items-center rounded-md border">
              <button
                type="button"
                aria-label="Quitar uno"
                disabled={cantidad <= 1}
                onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                className="hover:bg-muted flex size-11 items-center justify-center rounded-l-md disabled:opacity-40"
              >
                <Minus className="size-4" />
              </button>
              <input
                type="text"
                inputMode="numeric"
                value={cantidad}
                onChange={(e) => setCantidad(Math.max(1, Math.min(topeCantidad, Number(e.target.value.replace(/\D/g, "")) || 1)))}
                className="w-10 bg-transparent text-center text-base font-medium tabular-nums outline-none"
                aria-label="Cantidad"
              />
              <button
                type="button"
                aria-label="Agregar uno"
                disabled={cantidad >= topeCantidad}
                onClick={() => setCantidad((c) => Math.min(topeCantidad, c + 1))}
                className="hover:bg-muted flex size-11 items-center justify-center rounded-r-md disabled:opacity-40"
              >
                <Plus className="size-4" />
              </button>
            </div>
            {carrito ? (
              <Button type="button" size="lg" className="h-11 flex-1 md:h-11" disabled={disponibleParaAgregar <= 0} onClick={agregar}>
                <ShoppingBag className="size-5" aria-hidden />
                {disponibleParaAgregar <= 0 ? "Ya está todo en tu pedido" : "Agregar al pedido"}
              </Button>
            ) : (
              <BotonWhatsapp href={enlace} />
            )}
          </div>
          {carrito && (
            <>
              {agregado && (
                <p role="status" className="text-success flex flex-wrap items-center gap-x-2 text-sm">
                  <Check className="size-4" aria-hidden /> Agregado al pedido.
                  <Link
                                        href={carrito.orderHref}
                    className="inline-flex items-center text-foreground min-h-11 font-medium underline underline-offset-4 md:min-h-0"
                  >
                    Ver pedido ({carrito.units})
                  </Link>
                </p>
              )}
              <BotonWhatsapp href={enlace} secundario />
            </>
          )}
        </div>
      )}
    </div>
  );
}

function BotonWhatsapp({ href, secundario }: { href: string; secundario?: boolean }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md px-4 py-2.5 font-medium",
        secundario
          ? "w-full border border-green-700 text-green-800 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-950"
          : "bg-green-700 text-white hover:bg-green-800",
      )}
    >
      <MessageCircle className="size-5" aria-hidden /> {secundario ? "Preguntar por WhatsApp" : "Pedir por WhatsApp"}
    </a>
  );
}
