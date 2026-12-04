import { Skeleton } from "@/components/ui/skeleton";
import { Cargando, EsqTitulo } from "@/components/esqueletos";

export default function CargandoCaja() {
  return (
    <div className="space-y-4">
      <Cargando />
      <EsqTitulo />
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-3">
          <Skeleton className="h-10" />
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 9 }, (_, i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        </div>
        <Skeleton className="hidden h-80 md:block" />
      </div>
    </div>
  );
}
