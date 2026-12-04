import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { misTiendas, requireUsuario } from "@/lib/acceso";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default async function Panel() {
  const usuario = await requireUsuario();
  const tiendas = await misTiendas(usuario.id);
  if (tiendas.length === 0) redirect("/panel/nueva");
  if (tiendas.length === 1) redirect(`/panel/${tiendas[0].tienda.slug}`);

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Tus tiendas</h1>
        <Button asChild>
          <Link href="/panel/nueva">
            <Plus /> Nueva tienda
          </Link>
        </Button>
      </div>
      <ul className="divide-y rounded-xl border">
        {tiendas.map(({ tienda, rol }) => (
          <li key={tienda.id}>
            <Link href={`/panel/${tienda.slug}`} className="hover:bg-muted/50 flex items-center justify-between p-4">
              <span className="font-medium">{tienda.nombre}</span>
              <Badge variant="secondary">{rol === "dueno" ? "Dueño" : "Empleado"}</Badge>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
