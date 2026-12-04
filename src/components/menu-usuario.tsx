import Link from "next/link";
import { getSesion } from "@/lib/acceso";
import { BotonSalir } from "@/components/boton-salir";

export async function MenuUsuario() {
  const sesion = await getSesion();
  if (!sesion) return null;
  return (
    <div className="flex items-center gap-3 text-sm">
      {sesion.user.esAdmin && (
        <Link href="/admin/pagos" className="text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center px-1">
          Admin
        </Link>
      )}
      <span className="text-muted-foreground hidden sm:inline">{sesion.user.name}</span>
      <BotonSalir />
    </div>
  );
}
