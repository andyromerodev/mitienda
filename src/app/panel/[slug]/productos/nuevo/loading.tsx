import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Cargando, EsqFormulario } from "@/components/esqueletos";

export default function CargandoNuevoProducto() {
  return (
    <Card>
      <Cargando />
      <CardHeader>
        <Skeleton className="h-5 w-40" />
      </CardHeader>
      <CardContent>
        <EsqFormulario campos={7} />
      </CardContent>
    </Card>
  );
}
