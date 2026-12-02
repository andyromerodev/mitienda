"use client";

import { useSyncExternalStore } from "react";
import * as m from "motion/react-m";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Tema claro / oscuro / sistema SOLO para la landing.
 * La clase `dark` se pone en el contenedor #landing (no en <html>), así el
 * panel y las vitrinas no cambian de tema al navegar desde aquí.
 */

export type Tema = "claro" | "oscuro" | "sistema";
const CLAVE = "mitienda-tema";
export const ID_CONTENEDOR = "landing";

/**
 * Script en línea que corre antes de pintar la página: lee la preferencia
 * guardada y pone la clase `dark` en el contenedor, así no hay parpadeo.
 */
export const SCRIPT_TEMA = `(function(){try{var e=document.getElementById("${ID_CONTENEDOR}");if(!e)return;var t=localStorage.getItem("${CLAVE}");if(t!=="claro"&&t!=="oscuro")t="sistema";var d=t==="oscuro"||(t==="sistema"&&matchMedia("(prefers-color-scheme: dark)").matches);e.classList.toggle("dark",d);e.style.colorScheme=d?"dark":"light";e.dataset.tema=t}catch(_){}})()`;

function leer(): Tema {
  try {
    const t = localStorage.getItem(CLAVE);
    return t === "claro" || t === "oscuro" ? t : "sistema";
  } catch {
    return "sistema";
  }
}

function aplicar(t: Tema) {
  const el = document.getElementById(ID_CONTENEDOR);
  if (!el) return;
  const oscuro = t === "oscuro" || (t === "sistema" && matchMedia("(prefers-color-scheme: dark)").matches);
  el.classList.toggle("dark", oscuro);
  el.style.colorScheme = oscuro ? "dark" : "light";
  el.dataset.tema = t;
}

const oyentes = new Set<() => void>();

function suscribir(avisar: () => void) {
  oyentes.add(avisar);
  // Al llegar con navegación del cliente el script en línea no corre: aplicamos aquí.
  aplicar(leer());
  const mq = matchMedia("(prefers-color-scheme: dark)");
  const alCambiar = () => {
    aplicar(leer());
    avisar();
  };
  mq.addEventListener("change", alCambiar);
  window.addEventListener("storage", alCambiar);
  return () => {
    oyentes.delete(avisar);
    mq.removeEventListener("change", alCambiar);
    window.removeEventListener("storage", alCambiar);
  };
}

function cambiar(t: Tema) {
  try {
    localStorage.setItem(CLAVE, t);
  } catch {}
  aplicar(t);
  oyentes.forEach((f) => f());
}

const OPCIONES = [
  { valor: "claro", icono: Sun, etiqueta: "Tema claro" },
  { valor: "sistema", icono: Monitor, etiqueta: "Tema del sistema" },
  { valor: "oscuro", icono: Moon, etiqueta: "Tema oscuro" },
] as const;

/** Selector de tema con una pastilla que se desliza a la opción elegida. */
export function SelectorTema({ className }: { className?: string }) {
  const tema = useSyncExternalStore<Tema | null>(suscribir, leer, () => null);
  const indice = OPCIONES.findIndex((o) => o.valor === tema);

  return (
    <div
      role="radiogroup"
      aria-label="Tema de la página"
      className={cn("bg-muted/70 relative flex rounded-full border p-0.5", className)}
    >
      {indice >= 0 && (
        <m.span
          aria-hidden
          className="bg-background absolute top-0.5 left-0.5 size-7 rounded-full shadow-sm ring-1 ring-black/5 dark:ring-white/10"
          initial={false}
          animate={{ x: indice * 28 }}
          transition={{ type: "spring", stiffness: 500, damping: 35 }}
        />
      )}
      {OPCIONES.map(({ valor, icono: Icono, etiqueta }) => {
        const activo = tema === valor;
        return (
          <button
            key={valor}
            type="button"
            role="radio"
            aria-checked={activo}
            aria-label={etiqueta}
            title={etiqueta}
            onClick={() => cambiar(valor)}
            className={cn(
              "focus-visible:ring-ring relative z-10 flex size-7 items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none",
              activo ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <m.span
              className="flex"
              initial={false}
              animate={{ rotate: activo ? 0 : -25, scale: activo ? 1 : 0.85 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
            >
              <Icono className="size-3.5" />
            </m.span>
          </button>
        );
      })}
    </div>
  );
}
