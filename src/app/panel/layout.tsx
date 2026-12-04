import Link from "next/link";
import { Suspense } from "react";
import { MenuUsuario } from "@/components/menu-usuario";
import { BotonSoporte } from "@/components/boton-soporte";

export default function PanelLayout({ children }: LayoutProps<"/panel">) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/panel" className="-my-2 inline-flex min-h-11 items-center font-semibold">
            MiTienda
          </Link>
          <Suspense>
            <MenuUsuario />
          </Suspense>
        </div>
      </header>
      {children}
      <BotonSoporte />
    </div>
  );
}

// Todo depende de la sesión o de la tienda: nunca prerenderizar.
export const dynamic = "force-dynamic";
