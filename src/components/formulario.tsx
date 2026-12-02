"use client";

import { useActionState, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogoConfirmar } from "@/components/ui/dialogo-confirmar";
import { useAvisoValidacion } from "@/components/aviso-validacion";
import type { EstadoAccion } from "@/lib/acciones";
import { cn } from "@/lib/utils";

type Props = {
  action: (estado: EstadoAccion, datos: FormData) => Promise<EstadoAccion>;
  children: React.ReactNode;
  boton?: string;
  variante?: React.ComponentProps<typeof Button>["variant"];
  className?: string;
  /** Pide confirmación antes de enviar (acciones destructivas). Es el título del diálogo. */
  confirmar?: string;
  /** Texto extra del diálogo de confirmación. */
  detalleConfirmar?: string;
  /** Texto del botón mientras se envía (por defecto "Guardando…"). */
  enviando?: string;
};

/** Formulario con Server Action que muestra errores y mensajes de éxito. */
export function Formulario({ action, children, boton = "Guardar", variante, className, confirmar, detalleConfirmar, enviando }: Props) {
  const [estado, accion] = useActionState(action, undefined);
  const form = useRef<HTMLFormElement>(null);
  const confirmado = useRef(false);
  const [preguntando, setPreguntando] = useState(false);
  const { burbuja, ...validacion } = useAvisoValidacion();
  return (
    <form
      ref={form}
      action={accion}
      className={cn("relative space-y-4", className)}
      {...validacion}
      onSubmit={(e) => {
        if (confirmar && !confirmado.current) {
          e.preventDefault();
          setPreguntando(true);
        }
        confirmado.current = false;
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
      {burbuja}
      {confirmar && (
        <DialogoConfirmar
          abierto={preguntando}
          onAbiertoChange={setPreguntando}
          titulo={confirmar}
          descripcion={detalleConfirmar}
          confirmar={boton}
          onConfirmar={() => {
            confirmado.current = true;
            form.current?.requestSubmit();
          }}
        />
      )}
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
