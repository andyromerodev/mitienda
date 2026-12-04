import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Cargando, EsqFormulario } from "@/components/esqueletos";

/** Editar producto: datos, fotos y variantes. */
export default function CargandoProducto() {
  return (
    <div className="space-y-6">
      <Cargando />
      <Skeleton className="h-4 w-24" />
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-56" />
        </CardHeader>
        <CardContent>
          <EsqFormulario campos={5} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="gap-2">
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-4 w-60" />
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="aspect-square rounded-md" />
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-36" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3 rounded-lg border p-4">
            <div className="flex justify-between">
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-8 w-10" />
            </div>
            <Skeleton className="h-9 w-full" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
