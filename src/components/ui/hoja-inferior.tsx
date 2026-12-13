"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Hoja que sube desde abajo (bottom sheet) sobre un <dialog> nativo:
 * el navegador ya atrapa el foco, cierra con Esc y lo devuelve al botón que la abrió.
 * Un toque fuera de la hoja también la cierra.
 */
export function HojaInferior({
  abierta,
  onAbiertaChange,
  titulo,
  children,
  className,
}: {
  abierta: boolean;
  onAbiertaChange: (v: boolean) => void;
  titulo: string;
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierta && !d.open) d.showModal();
    if (!abierta && d.open) d.close();
  }, [abierta]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      onClose={() => onAbiertaChange(false)}
      onClick={(e) => {
        // El clic en el fondo llega al propio <dialog>; dentro de la hoja llega a sus hijos.
        if (e.target === e.currentTarget) onAbiertaChange(false);
      }}
      className={cn(
        "hoja-inferior bg-background text-foreground fixed inset-x-0 top-auto bottom-0 m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl border-t p-0 shadow-2xl",
        "backdrop:bg-black/50 backdrop:backdrop-blur-[2px]",
        "md:inset-x-auto md:top-1/2 md:bottom-auto md:left-1/2 md:max-w-md md:rounded-2xl md:border",
        className,
      )}
    >
      <div className="bg-background sticky top-0 z-10 flex items-center justify-between gap-2 px-4 pt-2">
        <span aria-hidden className="bg-muted-foreground/30 absolute top-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full md:hidden" />
        <h2 id={idTitulo} className="pt-4 pb-2 text-base font-semibold">
          {titulo}
        </h2>
        <button
          type="button"
          onClick={() => onAbiertaChange(false)}
          aria-label="Cerrar"
          className="hover:bg-muted focus-visible:ring-ring/50 -mr-2 mt-2 flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-[3px]"
        >
          <X className="size-5" />
        </button>
      </div>
      <div className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</div>
    </dialog>
  );
}
