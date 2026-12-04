"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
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
  /** Texto del botón mientras se envía (por defecto "Guardando…"). */
  enviando?: string;
};

/** Formulario con Server Action que muestra errores y mensajes de éxito. */
export function Formulario({ action, children, boton = "Guardar", variante, className, confirmar, enviando }: Props) {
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
      {estado?.error && (
        <p role="alert" className="text-destructive flex items-center gap-1.5 text-sm">
          <XCircle className="size-4 shrink-0" /> {estado.error}
        </p>
      )}
      {estado?.ok && (
        <p role="status" className="text-success flex items-center gap-1.5 text-sm">
          <CheckCircle2 className="size-4 shrink-0" /> {estado.ok}
        </p>
      )}
      <BotonEnviar variante={variante} enviando={enviando}>
        {boton}
      </BotonEnviar>
    </form>
  );
}

export function BotonEnviar({
  children,
  variante,
  className,
  enviando = "Guardando…",
}: {
  children: React.ReactNode;
  variante?: React.ComponentProps<typeof Button>["variant"];
  className?: string;
  enviando?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variante} disabled={pending} aria-busy={pending} className={className}>
      {pending ? (
        <>
          <Loader2 className="animate-spin" /> {enviando}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
