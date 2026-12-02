"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Interruptor (switch) accesible que reemplaza al checkbox nativo.
 * Envía `name=on` cuando está encendido, igual que un checkbox.
 */
export function Interruptor({
  name,
  defaultChecked = false,
  children,
  descripcion,
  className,
}: {
  name: string;
  defaultChecked?: boolean;
  children: React.ReactNode;
  descripcion?: string;
  className?: string;
}) {
  const [activo, setActivo] = React.useState(defaultChecked);
  const id = React.useId();
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <button
        type="button"
        role="switch"
        id={id}
        aria-checked={activo}
        onClick={() => setActivo((v) => !v)}
        className={cn(
          "relative mt-0.5 inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors outline-none",
          "focus-visible:ring-ring/50 focus-visible:ring-[3px]",
          // Área táctil de 44px alrededor del interruptor (se ve de 36×20).
          "before:absolute before:-inset-x-1 before:-inset-y-3 before:content-['']",
          activo ? "bg-primary" : "bg-input",
        )}
      >
        <span
          className={cn(
            "bg-background pointer-events-none block size-4 rounded-full shadow-sm ring-0 transition-transform duration-200",
            activo ? "translate-x-4" : "translate-x-0",
          )}
        />
      </button>
      <label htmlFor={id} className="cursor-pointer text-sm leading-6 select-none">
        {children}
        {descripcion && <span className="text-muted-foreground block text-xs leading-4">{descripcion}</span>}
      </label>
      {activo && <input type="hidden" name={name} value="on" />}
    </div>
  );
}
