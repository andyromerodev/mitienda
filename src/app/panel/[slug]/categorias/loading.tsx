import { Skeleton } from "@/components/ui/skeleton";
import { Cargando, EsqTarjeta } from "@/components/esqueletos";

export default function LoadingCategories() {
  return (
    <div className="space-y-6">
      <Cargando />
      <Skeleton className="h-8 w-32" />
      <EsqTarjeta alto="h-64" />
      <EsqTarjeta lineas={4} />
    </div>
  );
}
