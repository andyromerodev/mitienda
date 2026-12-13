"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Check, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Campo de texto con sugerencias de categorías existentes (combobox accesible),
 * en lugar del <datalist> nativo. Se puede escribir una categoría nueva.
 */
export function CampoCategoria({
  id,
  name,
  categorias,
  defaultValue = "",
}: {
  id?: string;
  name: string;
  categorias: string[];
  defaultValue?: string;
}) {
  const [texto, setTexto] = useState(defaultValue);
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(-1);
  const lista = useId();
  const cerrar = useRef<ReturnType<typeof setTimeout>>(undefined);

  const filtradas = useMemo(() => {
    const q = texto.trim().toLowerCase();
    return categorias.filter((c) => !q || c.toLowerCase().includes(q)).slice(0, 8);
  }, [texto, categorias]);
  const esNueva = texto.trim() !== "" && !categorias.some((c) => c.toLowerCase() === texto.trim().toLowerCase());
  const visible = abierto && (filtradas.length > 0 || esNueva);

  function elegir(valor: string) {
    setTexto(valor);
    setAbierto(false);
    setActivo(-1);
  }

  return (
    <div className="relative">
      <Input
        id={id}
        name={name}
        value={texto}
        autoComplete="off"
        role="combobox"
        aria-expanded={visible}
        aria-controls={lista}
        aria-autocomplete="list"
        aria-activedescendant={visible && activo >= 0 ? `${lista}-${activo}` : undefined}
        onChange={(e) => {
          setTexto(e.target.value);
          setAbierto(true);
          setActivo(-1);
        }}
        onFocus={() => setAbierto(true)}
        onClick={() => setAbierto(true)}
        onBlur={() => (cerrar.current = setTimeout(() => setAbierto(false), 120))}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setAbierto(true);
            setActivo((i) => Math.min(filtradas.length - 1, i + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActivo((i) => Math.max(-1, i - 1));
          } else if (e.key === "Enter" && visible && activo >= 0) {
            e.preventDefault();
            elegir(filtradas[activo]);
          } else if (e.key === "Escape" && visible) {
            e.preventDefault();
            setAbierto(false);
          }
        }}
      />
      {visible && (
        <ul
          id={lista}
          role="listbox"
          className="bg-popover text-popover-foreground animate-in fade-in-0 zoom-in-95 absolute z-30 mt-1.5 max-h-60 w-full overflow-auto rounded-lg border p-1 shadow-lg"
          onMouseDown={(e) => e.preventDefault()}
        >
          {filtradas.map((c, i) => (
            <li
              key={c}
              id={`${lista}-${i}`}
              role="option"
              aria-selected={i === activo}
              onClick={() => elegir(c)}
              onMouseEnter={() => setActivo(i)}
              className={cn("flex cursor-pointer items-center justify-between rounded-md px-2.5 py-2 text-sm", i === activo && "bg-muted")}
            >
              {c}
              {c === texto && <Check className="text-primary size-4" />}
            </li>
          ))}
          {esNueva && (
            <li role="presentation" className="text-muted-foreground flex items-center gap-1.5 px-2.5 py-2 text-xs">
              <Plus className="size-3.5" /> Se creará la categoría «{texto.trim()}»
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
