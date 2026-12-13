"use client";

import { Home, LayoutGrid, Percent, Store } from "lucide-react";
import { usePathname } from "next/navigation";
import { BarraInferior, ItemEnlace } from "@/components/barra-inferior";

/** Barra inferior móvil para las páginas públicas del directorio (/clasificados y /ofertas). */
export function BarraDirectorio({ sesion }: { sesion: boolean }) {
  const ruta = usePathname();
  return (
    <BarraInferior etiqueta="Navegación del directorio">
      <ItemEnlace href="/" icono={Home} etiqueta="Inicio" activo={ruta === "/"} />
      <ItemEnlace href="/clasificados" icono={LayoutGrid} etiqueta="Clasificados" activo={ruta.startsWith("/clasificados")} />
      <ItemEnlace href="/ofertas" icono={Percent} etiqueta="Ofertas" activo={ruta.startsWith("/ofertas")} />
      <ItemEnlace
        href={sesion ? "/panel" : "/registro"}
        icono={Store}
        etiqueta={sesion ? "Mi panel" : "Crea tu tienda"}
        activo={false}
      />
    </BarraInferior>
  );
}
