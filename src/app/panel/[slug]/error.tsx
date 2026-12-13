"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Si algo falla al cargar una sección, se muestra aquí sin tumbar el resto del panel. */
export default function ErrorPanel({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border p-10 text-center">
      <AlertTriangle className="text-destructive size-8" />
      <p className="font-medium">No pudimos cargar esta sección.</p>
      <p className="text-muted-foreground text-sm">Revisa tu conexión e inténtalo de nuevo.</p>
      <Button variant="outline" onClick={() => retry()}>
        Reintentar
      </Button>
    </div>
  );
}
