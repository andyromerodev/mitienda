"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import type { EstadoAccion } from "@/lib/acciones";
import { cn } from "@/lib/utils";

type Props = {
  action: (estado: EstadoAccion, datos: FormData) => Promise<EstadoAccion>;
  children: React.ReactNode;
  boton?: string;
  variante?: React.ComponentProps<typeof Button>["variant"];
  className?: string;
  /** Pide confirmación antes de enviar (acciones destructivas). */
  confirmar?: string;
};

/** Formulario con Server Action que muestra errores y mensajes de éxito. */
export function Formulario({ action, children, boton = "Guardar", variante, className, confirmar }: Props) {
  const [estado, accion] = useActionState(action, undefined);
  return (
    <form
      action={accion}
      className={cn("space-y-4", className)}
      onSubmit={(e) => {
        if (confirmar && !window.confirm(confirmar)) e.preventDefault();
      }}
    >
      {children}
      {estado?.error && <p className="text-destructive text-sm">{estado.error}</p>}
      {estado?.ok && <p className="text-success text-sm">{estado.ok}</p>}
      <BotonEnviar variante={variante}>{boton}</BotonEnviar>
    </form>
  );
}

export function BotonEnviar({
  children,
  variante,
  className,
}: {
  children: React.ReactNode;
  variante?: React.ComponentProps<typeof Button>["variant"];
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variante} disabled={pending} className={className}>
      {pending ? "Guardando…" : children}
    </Button>
  );
}
