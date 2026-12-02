"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

export type Opcion = {
  valor: string;
  etiqueta: string;
  /** Texto secundario dentro de la lista (no se muestra en el botón). */
  descripcion?: string;
  icono?: React.ReactNode;
};

type Props = {
  id?: string;
  /** Nombre del campo que se envía con el formulario. */
  name?: string;
  opciones: Opcion[];
  defaultValue?: string;
  value?: string;
  onValueChange?: (valor: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
};

/**
 * Selector desplegable visual (Radix Select) que reemplaza al <select> nativo.
 * Teclado: flechas, Enter, Escape y escribir para saltar a una opción.
 * El valor viaja en un <input type="hidden">, así funciona igual con Server Actions
 * y no se desincroniza cuando React reinicia el formulario tras enviarlo.
 */
export function Selector({
  id,
  name,
  opciones,
  defaultValue,
  value,
  onValueChange,
  placeholder = "Elige una opción",
  disabled,
  className,
  "aria-label": ariaLabel,
}: Props) {
  const [interno, setInterno] = React.useState(defaultValue ?? "");
  const valor = value ?? interno;
  const elegida = opciones.find((o) => o.valor === valor);

  return (
    <>
      <SelectPrimitive.Root
        value={valor || undefined}
        onValueChange={(v) => {
          setInterno(v);
          onValueChange?.(v);
        }}
        disabled={disabled}
      >
        <SelectPrimitive.Trigger
          id={id}
          aria-label={ariaLabel}
          className={cn(
            "border-input bg-background data-[placeholder]:text-muted-foreground flex h-11 w-full items-center justify-between md:h-9 gap-2 rounded-md border px-3 py-1 text-left text-base shadow-xs transition-[color,box-shadow] outline-none md:text-sm",
            "hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",
            "data-[state=open]:border-ring data-[state=open]:ring-ring/30 data-[state=open]:ring-[3px]",
            className,
          )}
        >
          <SelectPrimitive.Value placeholder={placeholder}>
            {elegida && (
              <span className="flex min-w-0 items-center gap-2">
                {elegida.icono && <span className="text-muted-foreground shrink-0 [&_svg]:size-4">{elegida.icono}</span>}
                <span className="truncate">{elegida.etiqueta}</span>
              </span>
            )}
          </SelectPrimitive.Value>
          <SelectPrimitive.Icon asChild>
            <ChevronDown className="text-muted-foreground size-4 shrink-0 transition-transform duration-200 [[data-state=open]_&]:rotate-180" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>

        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={6}
            collisionPadding={12}
            className={cn(
              "bg-popover text-popover-foreground relative z-50 w-[var(--radix-select-trigger-width)] min-w-[12rem] overflow-hidden rounded-lg border shadow-lg",
              "max-h-[min(var(--radix-select-content-available-height),22rem)]",
              "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2",
            )}
          >
            <SelectPrimitive.ScrollUpButton className="text-muted-foreground flex h-6 items-center justify-center">
              <ChevronUp className="size-4" />
            </SelectPrimitive.ScrollUpButton>
            <SelectPrimitive.Viewport className="p-1">
              {opciones.map((o) => (
                <SelectPrimitive.Item
                  key={o.valor}
                  value={o.valor}
                  className={cn(
                    "relative flex w-full cursor-pointer items-center gap-2.5 rounded-md py-3 pr-8 pl-2.5 text-base outline-none md:py-2 md:text-sm select-none",
                    "data-[highlighted]:bg-muted data-[state=checked]:font-medium data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
                  )}
                >
                  {o.icono && (
                    <span className="bg-muted text-muted-foreground flex size-7 shrink-0 items-center justify-center rounded-md [&_svg]:size-4">
                      {o.icono}
                    </span>
                  )}
                  <span className="min-w-0">
                    <SelectPrimitive.ItemText>{o.etiqueta}</SelectPrimitive.ItemText>
                    {o.descripcion && <span className="text-muted-foreground block text-xs font-normal">{o.descripcion}</span>}
                  </span>
                  <SelectPrimitive.ItemIndicator className="absolute right-2.5">
                    <Check className="text-primary size-4" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
            <SelectPrimitive.ScrollDownButton className="text-muted-foreground flex h-6 items-center justify-center">
              <ChevronDown className="size-4" />
            </SelectPrimitive.ScrollDownButton>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
      {name && <input type="hidden" name={name} value={valor} />}
    </>
  );
}
