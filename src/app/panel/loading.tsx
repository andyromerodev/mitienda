import { Skeleton } from "@/components/ui/skeleton";
import { Cargando, EsqTitulo } from "@/components/esqueletos";

/** Mientras se resuelve la sesión y la tienda (entrar al panel o cambiar de tienda). */
export default function CargandoPanel() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 md:flex-row">
      <Cargando />
      <aside className="md:w-56 md:shrink-0">
        <div className="mb-4 space-y-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
        <div className="flex gap-1 overflow-hidden md:flex-col">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-9 w-28 shrink-0 md:w-full" />
          ))}
        </div>
      </aside>
      <div className="min-w-0 flex-1 space-y-6">
        <EsqTitulo />
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
