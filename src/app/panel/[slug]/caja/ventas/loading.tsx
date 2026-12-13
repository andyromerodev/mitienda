import { Skeleton } from "@/components/ui/skeleton";
import { Cargando, EsqTitulo } from "@/components/esqueletos";

export default function CargandoVentas() {
  return (
    <div className="space-y-4">
      <Cargando />
      <EsqTitulo />
      <Skeleton className="h-10 max-w-sm" />
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-14" />
      ))}
    </div>
  );
}
