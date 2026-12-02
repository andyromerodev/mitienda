"use client";

import { useState } from "react";
import { MessageCircle, Minus, Plus } from "lucide-react";
import { cn, formatoMoneda } from "@/lib/utils";

type Variante = { id: string; nombre: string; precio: string; stock: number; atributos: Record<string, string>; sku: string | null };

export function SelectorVariante({
  variantes,
  moneda,
  whatsapp,
  nombreProducto,
  nombreTienda,
}: {
  variantes: Variante[];
  moneda: string;
  whatsapp: string | null;
  nombreProducto: string;
  nombreTienda: string;
}) {
  const [elegida, setElegida] = useState(variantes.find((v) => v.stock > 0) ?? variantes[0]);
  const [cantidad, setCantidad] = useState(1);
  if (!elegida) return <p className="text-muted-foreground">No disponible.</p>;

  const agotado = elegida.stock <= 0;
  const detalle = variantes.length > 1 ? ` (${elegida.nombre})` : "";
  const mensaje = `Hola ${nombreTienda}, quiero pedir: ${cantidad} × ${nombreProducto}${detalle}${elegida.sku ? ` [${elegida.sku}]` : ""}. ¿Está disponible?`;

  return (
    <div className="space-y-4">
      <p className="text-3xl font-semibold">{formatoMoneda(elegida.precio, moneda)}</p>
      {variantes.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {variantes.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => {
                setElegida(v);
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
              onChange={(e) => setCantidad(Math.max(1, Math.min(elegida.stock, Number(e.target.value.replace(/\D/g, "")) || 1)))}
              className="w-10 bg-transparent text-center text-base font-medium tabular-nums outline-none"
              aria-label="Cantidad"
            />
            <button
              type="button"
              aria-label="Agregar uno"
              disabled={cantidad >= elegida.stock}
              onClick={() => setCantidad((c) => Math.min(elegida.stock, c + 1))}
              className="hover:bg-muted flex size-11 items-center justify-center rounded-r-md disabled:opacity-40"
            >
              <Plus className="size-4" />
            </button>
          </div>
          <a
            href={`https://wa.me/${whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(mensaje)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-2 min-h-11 rounded-md bg-green-700 px-4 py-2.5 font-medium text-white hover:bg-green-800"
          >
            <MessageCircle className="size-5" aria-hidden /> Pedir por WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}
