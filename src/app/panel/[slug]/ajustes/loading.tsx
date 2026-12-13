import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Cargando, EsqFormulario } from "@/components/esqueletos";

export default function CargandoAjustes() {
  return (
    <Card>
      <Cargando />
      <CardHeader>
        <Skeleton className="h-5 w-44" />
      </CardHeader>
      <CardContent>
        <EsqFormulario campos={5} />
      </CardContent>
    </Card>
  );
}
