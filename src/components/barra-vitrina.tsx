"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Heart, Home, LayoutGrid, MessageCircle } from "lucide-react";
import { BarraInferior, ItemBoton, ItemEnlace, ItemExterno, claseFilaHoja } from "@/components/barra-inferior";
import { CartBarItem } from "@/features/cart/ui/cart-button";
import { HojaInferior } from "@/components/ui/hoja-inferior";
import { cn } from "@/lib/utils";

type Categoria = { slug: string; nombre: string };

/** Navegación de la vitrina en móvil: Inicio, Favoritos, Categorías, Pedido (si hay carrito) y WhatsApp. */
export function BarraVitrina({
  base,
  categorias,
  whatsapp,
}: {
  base: string;
  categorias: Categoria[];
  /** Enlace wa.me ya armado, o null si la tienda no tiene WhatsApp. */
  whatsapp: string | null;
}) {
  const pathname = usePathname();
  const params = useSearchParams();
  const [hoja, setHoja] = useState<"categorias" | null>(null);
  const inicio = base || "/";
  const enInicio = pathname === inicio || pathname === `${base}/`;
  const c = params.get("c");
  const q = params.get("q");
  const oferta = params.get("oferta");

  return (
    <>
      <BarraInferior etiqueta="Navegación de la tienda">
        <ItemEnlace href={inicio} icono={Home} etiqueta="Inicio" activo={enInicio && !c && !q && !oferta} />
        <ItemEnlace href={`${base}/favoritos`} icono={Heart} etiqueta="Favoritos" activo={pathname === `${base}/favoritos`} />
        {categorias.length > 0 && (
          <ItemBoton
            onClick={() => setHoja("categorias")}
            icono={LayoutGrid}
            etiqueta="Categorías"
            activo={Boolean(c)}
            expandido={hoja === "categorias"}
          />
        )}
        <CartBarItem />
        {whatsapp && (
          <ItemExterno href={whatsapp} icono={MessageCircle} etiqueta="WhatsApp" className="text-green-700 dark:text-green-500" />
        )}
      </BarraInferior>

      <HojaInferior
        abierta={hoja === "categorias"}
        onAbiertaChange={(v) => setHoja(v ? "categorias" : null)}
        titulo="Categorías"
      >
        <ul className="space-y-1 pb-2">
          <li>
            <Link href={`${base}/`} onClick={() => setHoja(null)} aria-current={!c ? "page" : undefined} className={cn(claseFilaHoja, !c && "bg-secondary font-medium")}>
              Todo
            </Link>
          </li>
          {categorias.map((cat) => (
            <li key={cat.slug}>
              <Link
                href={`${base}/?c=${cat.slug}`}
                onClick={() => setHoja(null)}
                aria-current={c === cat.slug ? "page" : undefined}
                className={cn(claseFilaHoja, c === cat.slug && "bg-secondary font-medium")}
              >
                {cat.nombre}
              </Link>
            </li>
          ))}
        </ul>
      </HojaInferior>
    </>
  );
}
