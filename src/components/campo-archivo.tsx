"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileImage, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Selector de un archivo (imagen) con vista previa, en lugar del input file nativo.
 * El <input type="file"> real sigue ahí (oculto) y es el que viaja con el formulario.
 */
export function CampoArchivo({
  id,
  name,
  accept,
  required,
  texto = "Elegir imagen",
  ayuda = "JPG, PNG o WebP",
}: {
  id?: string;
  name: string;
  accept?: string;
  required?: boolean;
  texto?: string;
  ayuda?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vista, setVista] = useState<string | null>(null);

  // Crea la URL de vista previa al elegir (no en un efecto) y libera la anterior.
  const elegir = useCallback((nuevo: File | null) => {
    setArchivo(nuevo);
    setVista((previa) => {
      if (previa) URL.revokeObjectURL(previa);
      return nuevo && nuevo.type.startsWith("image/") ? URL.createObjectURL(nuevo) : null;
    });
  }, []);

  // Libera la última URL al desmontar.
  const vistaActual = useRef<string | null>(null);
  useEffect(() => {
    vistaActual.current = vista;
  }, [vista]);
  useEffect(() => () => {
    if (vistaActual.current) URL.revokeObjectURL(vistaActual.current);
  }, []);

  // Cuando el formulario se reinicia (tras enviarse), limpia la vista previa.
  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    const limpiar = () => elegir(null);
    form.addEventListener("reset", limpiar);
    return () => form.removeEventListener("reset", limpiar);
  }, [elegir]);

  function quitar() {
    if (input.current) input.current.value = "";
    elegir(null);
    input.current?.focus();
  }

  return (
    <div>
      <label
        className={cn(
          "group hover:bg-muted/50 has-[:focus-visible]:ring-ring/50 has-[:focus-visible]:border-ring flex cursor-pointer items-center gap-3 rounded-lg border border-dashed p-3 text-sm transition-colors has-[:focus-visible]:ring-[3px]",
          archivo && "border-solid",
        )}
      >
        {vista ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={vista} alt="" className="size-14 shrink-0 rounded-md border object-cover" />
        ) : (
          <span className="bg-muted text-muted-foreground flex size-14 shrink-0 items-center justify-center rounded-md">
            {archivo ? <FileImage className="size-5" /> : <Upload className="size-5" />}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{archivo ? archivo.name : texto}</span>
          <span className="text-muted-foreground block text-xs">
            {archivo ? `${(archivo.size / 1024).toFixed(0)} KB · toca para cambiarla` : ayuda}
          </span>
        </span>
        <input
          ref={input}
          id={id}
          name={name}
          type="file"
          accept={accept}
          required={required}
          onChange={(e) => elegir(e.target.files?.[0] ?? null)}
          className="sr-only"
        />
      </label>
      {archivo && (
        <button type="button" onClick={quitar} className="text-muted-foreground hover:text-foreground mt-1.5 inline-flex items-center gap-1 text-xs">
          <X className="size-3.5" /> Quitar
        </button>
      )}
    </div>
  );
}
