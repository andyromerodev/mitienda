import { Card, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Cargando, EsqTarjeta } from "@/components/esqueletos";

/** Visitas: título, pestañas, 4 cifras, gráfico y productos más vistos. */
export default function CargandoVisitas() {
  return (
    <div className="space-y-6">
      <Cargando />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-56" />
        </div>
        <Skeleton className="h-11 w-52 rounded-lg" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Card key={i} className="py-4">
            <CardHeader className="gap-3 px-4">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-7 w-24" />
            </CardHeader>
          </Card>
        ))}
      </div>
      <EsqTarjeta alto="h-56 w-full" />
      <EsqTarjeta lineas={5} />
    </div>
  );
}
