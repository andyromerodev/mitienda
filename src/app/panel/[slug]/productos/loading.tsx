import { Skeleton } from "@/components/ui/skeleton";
import { Cargando, EsqTabla, EsqTitulo } from "@/components/esqueletos";

export default function CargandoProductos() {
  return (
    <div className="space-y-4">
      <Cargando />
      <EsqTitulo conBoton />
      <Skeleton className="h-9 max-w-sm" />
      <EsqTabla filas={8} columnas={4} conImagen />
    </div>
  );
}
