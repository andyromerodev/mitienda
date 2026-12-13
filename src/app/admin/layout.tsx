import Link from "next/link";
import { requireAdmin } from "@/lib/acceso";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4 text-sm">
          <span className="font-semibold">MiTienda · Admin</span>
          <Link href="/admin/pagos" className="text-muted-foreground hover:text-foreground">
            Pagos Yape
          </Link>
          <Link href="/admin/tiendas" className="text-muted-foreground hover:text-foreground">
            Tiendas
          </Link>
          <Link href="/panel" className="text-muted-foreground hover:text-foreground ml-auto">
            Volver al panel
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 p-4">{children}</main>
    </div>
  );
}

// Todo depende de la sesión o de la tienda: nunca prerenderizar.
export const dynamic = "force-dynamic";
