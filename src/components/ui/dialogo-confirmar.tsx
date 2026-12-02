"use client";

import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Diálogo de confirmación (en lugar de window.confirm). Esc o "Cancelar" lo cierran. */
export function DialogoConfirmar({
  abierto,
  onAbiertoChange,
  titulo,
  descripcion,
  confirmar = "Sí, continuar",
  onConfirmar,
  destructivo = true,
}: {
  abierto: boolean;
  onAbiertoChange: (v: boolean) => void;
  titulo: string;
  descripcion?: string;
  confirmar?: string;
  onConfirmar: () => void;
  destructivo?: boolean;
}) {
  return (
    <AlertDialog.Root open={abierto} onOpenChange={onAbiertoChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px]" />
        {/* En móvil sube desde abajo (bottom sheet, al alcance del pulgar); desde sm es un diálogo centrado. */}
        <AlertDialog.Content className="bg-background data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 max-sm:data-[state=open]:slide-in-from-bottom max-sm:data-[state=closed]:slide-out-to-bottom sm:data-[state=open]:zoom-in-95 sm:data-[state=closed]:zoom-out-95 fixed inset-x-0 bottom-0 z-50 w-full rounded-t-2xl border-t p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-xl sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-[calc(100%-2rem)] sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl sm:border sm:pb-6">
          <div className="flex gap-4">
            {destructivo && (
              <span className="bg-destructive/10 text-destructive flex size-10 shrink-0 items-center justify-center rounded-full">
                <TriangleAlert className="size-5" aria-hidden />
              </span>
            )}
            <div className="space-y-1.5">
              <AlertDialog.Title className="text-base font-semibold">{titulo}</AlertDialog.Title>
              {descripcion ? (
                <AlertDialog.Description className="text-muted-foreground text-sm">{descripcion}</AlertDialog.Description>
              ) : (
                <AlertDialog.Description className="sr-only">{titulo}</AlertDialog.Description>
              )}
            </div>
          </div>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertDialog.Cancel asChild>
              <Button variant="outline">Cancelar</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button variant={destructivo ? "destructive" : "default"} onClick={onConfirmar}>
                {confirmar}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
