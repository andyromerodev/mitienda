import { Skeleton } from "@/components/ui/skeleton";
import { Cargando, EsqGrillaProductos } from "@/components/esqueletos";

/** Catálogo de la vitrina: buscador, categorías y grilla de productos. */
export default function CargandoCatalogo() {
  return (
    <div className="space-y-6">
      <Cargando />
      <Skeleton className="h-9 max-w-md" />
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-7 w-20 rounded-full" />
        ))}
      </div>
      <EsqGrillaProductos />
    </div>
  );
}
