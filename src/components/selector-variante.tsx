"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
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
              onClick={() => setElegida(v)}
              className={cn(
                "rounded-md border px-3 py-1.5 text-sm",
                v.id === elegida.id ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
                v.stock <= 0 && "opacity-50 line-through",
              )}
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
          <input
            type="number"
            min={1}
            max={elegida.stock}
            value={cantidad}
            onChange={(e) => setCantidad(Math.max(1, Math.min(elegida.stock, Number(e.target.value) || 1)))}
            className="w-20 rounded-md border px-3"
            aria-label="Cantidad"
          />
          <a
            href={`https://wa.me/${whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(mensaje)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-green-600 px-4 py-2.5 font-medium text-white hover:bg-green-700"
          >
            <MessageCircle className="size-5" /> Pedir por WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}
