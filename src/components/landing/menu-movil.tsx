"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HojaInferior } from "@/components/ui/hoja-inferior";
import { SelectorTema } from "@/components/landing/tema";

const ENLACES = [
  { href: "#funciones", texto: "Funciones", interno: true },
  { href: "#como-funciona", texto: "Cómo funciona", interno: true },
  { href: "#preguntas", texto: "Preguntas", interno: true },
  { href: "/clasificados", texto: "Clasificados", interno: false },
  { href: "/ofertas", texto: "Ofertas", interno: false },
] as const;

/** Menú de navegación para pantallas pequeñas (< md) en la landing. */
export function MenuMovil() {
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Abrir menú de navegación"
        className="md:hidden"
        onClick={() => setAbierto(true)}
      >
        <Menu className="size-5" />
      </Button>

      <HojaInferior abierta={abierto} onAbiertaChange={setAbierto} titulo="Menú">
        <div className="space-y-4 px-4 pb-6">
          <nav aria-label="Navegación móvil" className="flex flex-col gap-1">
            {ENLACES.map((item) =>
              item.interno ? (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setAbierto(false)}
                  className="hover:bg-muted rounded-lg px-3 py-2.5 text-base font-medium transition-colors"
                >
                  {item.texto}
                </a>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setAbierto(false)}
                  className="hover:bg-muted rounded-lg px-3 py-2.5 text-base font-medium transition-colors"
                >
                  {item.texto}
                </Link>
              ),
            )}
          </nav>

          <div className="flex items-center justify-between border-t pt-4">
            <span className="text-muted-foreground text-sm font-medium">Tema</span>
            <SelectorTema />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <Button variant="outline" asChild className="w-full">
              <Link href="/ingresar" onClick={() => setAbierto(false)}>
                Ingresar
              </Link>
            </Button>
            <Button asChild className="w-full">
              <Link href="/registro" onClick={() => setAbierto(false)}>
                Crear mi tienda
              </Link>
            </Button>
          </div>
        </div>
      </HojaInferior>
    </>
  );
}
