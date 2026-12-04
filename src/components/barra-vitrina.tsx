"use client";

import { useEffect, useRef, useState } from "react";
import Form from "next/form";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Home, LayoutGrid, MessageCircle, Search } from "lucide-react";
import { BarraInferior, ItemBoton, ItemEnlace, ItemExterno, claseFilaHoja } from "@/components/barra-inferior";
import { ItemCarrito } from "@/components/carrito/boton-carrito";
import { HojaInferior } from "@/components/ui/hoja-inferior";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Categoria = { slug: string; nombre: string };

/** Navegación de la vitrina en móvil: Inicio, Buscar, Categorías, Pedido (si hay carrito) y WhatsApp. */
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
  const [hoja, setHoja] = useState<"buscar" | "categorias" | null>(null);
  const buscador = useRef<HTMLInputElement>(null);
  const inicio = base || "/";
  const enInicio = pathname === inicio || pathname === `${base}/`;
  const c = params.get("c");
  const q = params.get("q") ?? "";

  useEffect(() => {
    if (hoja === "buscar") requestAnimationFrame(() => buscador.current?.focus());
  }, [hoja]);

  return (
    <>
      <BarraInferior etiqueta="Navegación de la tienda">
        <ItemEnlace href={inicio} icono={Home} etiqueta="Inicio" activo={enInicio && !c && !q} />
        <ItemBoton
          onClick={() => setHoja("buscar")}
          icono={Search}
          etiqueta="Buscar"
          activo={Boolean(q)}
          expandido={hoja === "buscar"}
        />
        {categorias.length > 0 && (
          <ItemBoton
            onClick={() => setHoja("categorias")}
            icono={LayoutGrid}
            etiqueta="Categorías"
            activo={Boolean(c)}
            expandido={hoja === "categorias"}
          />
        )}
        <ItemCarrito />
        {whatsapp && (
          <ItemExterno href={whatsapp} icono={MessageCircle} etiqueta="WhatsApp" className="text-green-700 dark:text-green-500" />
        )}
      </BarraInferior>

      <HojaInferior abierta={hoja === "buscar"} onAbiertaChange={(v) => setHoja(v ? "buscar" : null)} titulo="Buscar productos">
        <Form action={`${base}/`} className="pb-2" role="search" onSubmit={() => setHoja(null)}>
          {c && <input type="hidden" name="c" value={c} />}
          <label htmlFor="buscar-movil" className="sr-only">
            Buscar productos
          </label>
          <Input
            ref={buscador}
            id="buscar-movil"
            name="q"
            type="search"
            enterKeyHint="search"
            defaultValue={q}
            placeholder="Productos, marcas, modelos…"
          />
        </Form>
      </HojaInferior>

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
