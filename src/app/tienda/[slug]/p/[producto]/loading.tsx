import { Skeleton } from "@/components/ui/skeleton";
import { Cargando } from "@/components/esqueletos";

/** Detalle de producto en la vitrina: foto grande a la izquierda, datos a la derecha. */
export default function CargandoDetalle() {
  return (
    <div className="space-y-6">
      <Cargando />
      <Skeleton className="h-4 w-16" />
      <div className="grid gap-8 md:grid-cols-2">
        <Skeleton className="aspect-square w-full rounded-xl" />
        <div className="space-y-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-28" />
          </div>
          <Skeleton className="h-8 w-32" />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-20" />
            <Skeleton className="h-9 w-20" />
          </div>
          <Skeleton className="h-11 w-full rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      </div>
    </div>
  );
}
