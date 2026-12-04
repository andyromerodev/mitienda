import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Piezas de skeleton que imitan las pantallas reales (mismos paddings y tamaños). */

export function EsqTitulo({ conBoton = false }: { conBoton?: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Skeleton className="h-8 w-40" />
      {conBoton && <Skeleton className="h-9 w-36" />}
    </div>
  );
}

/** Tarjeta con título y algunas líneas. */
export function EsqTarjeta({ lineas = 3, alto }: { lineas?: number; alto?: string }) {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-40" />
      </CardHeader>
      <CardContent className="space-y-3">
        {alto ? (
          <Skeleton className={alto} />
        ) : (
          Array.from({ length: lineas }, (_, i) => <Skeleton key={i} className="h-4" style={{ width: `${90 - ((i * 17) % 40)}%` }} />)
        )}
      </CardContent>
    </Card>
  );
}

/** Tabla con imagen opcional a la izquierda. */
export function EsqTabla({ filas = 8, columnas = 4, conImagen = false }: { filas?: number; columnas?: number; conImagen?: boolean }) {
  return (
    <div className="rounded-xl border">
      <div className="flex h-10 items-center gap-4 border-b px-2">
        {conImagen && <div className="w-10" />}
        {Array.from({ length: columnas }, (_, i) => (
          <Skeleton key={i} className="h-3 flex-1" style={{ maxWidth: i === 0 ? "10rem" : "5rem" }} />
        ))}
      </div>
      {Array.from({ length: filas }, (_, f) => (
        <div key={f} className="flex items-center gap-4 border-b p-2 last:border-0">
          {conImagen && <Skeleton className="size-10 shrink-0 rounded" />}
          <div className="flex-1 space-y-1.5" style={{ maxWidth: "16rem" }}>
            <Skeleton className="h-4" style={{ width: `${85 - ((f * 13) % 35)}%` }} />
            <Skeleton className="h-3 w-1/2" />
          </div>
          {Array.from({ length: columnas - 1 }, (_, c) => (
            <Skeleton key={c} className="ml-auto h-4 flex-1" style={{ maxWidth: "4.5rem" }} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Formulario: pares etiqueta + campo y un botón al final. */
export function EsqFormulario({ campos = 4 }: { campos?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: campos }, (_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-9 w-full" />
        </div>
      ))}
      <Skeleton className="h-9 w-28" />
    </div>
  );
}

/** Grilla de productos de la vitrina. */
export function EsqGrillaProductos({ cantidad = 8 }: { cantidad?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: cantidad }, (_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-4 w-1/4" />
        </div>
      ))}
    </div>
  );
}

/** Lector de pantalla: avisa que la página está cargando. */
export function Cargando() {
  return (
    <span role="status" className="sr-only">
      Cargando…
    </span>
  );
}
