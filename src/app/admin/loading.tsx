import { Skeleton } from "@/components/ui/skeleton";
import { Cargando, EsqTabla } from "@/components/esqueletos";

export default function CargandoAdmin() {
  return (
    <div className="space-y-4">
      <Cargando />
      <Skeleton className="h-8 w-48" />
      <EsqTabla filas={6} columnas={5} />
    </div>
  );
}
