import { Skeleton } from "@/components/ui/skeleton";
import { Cargando, EsqTarjeta } from "@/components/esqueletos";

export default function CargandoEquipo() {
  return (
    <div className="space-y-6">
      <Cargando />
      <Skeleton className="h-8 w-28" />
      <EsqTarjeta lineas={3} />
      <EsqTarjeta alto="h-24" />
    </div>
  );
}
