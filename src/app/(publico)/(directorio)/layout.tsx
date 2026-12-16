import { ViewTransition } from "react";
import Link from "next/link";
import { LayoutGrid, Percent } from "lucide-react";
import { cookies } from "next/headers";
import { BarraDirectorio } from "@/components/directorio/barra-directorio";
import { NavDirectorio } from "@/components/directorio/nav-directorio";

/** Cabecera y pie compartidos por Clasificados y Ofertas. */
export default async function DirectorioLayout({ children }: { children: React.ReactNode }) {
  // Solo miramos si hay cookie de sesión (sin consultar la base): basta para elegir el botón.
  const sesion = (await cookies()).getAll().some((c) => c.name.endsWith("better-auth.session_token"));
  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-background/85 sticky top-0 z-20 border-b backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" className="font-semibold tracking-tight">
            MiTienda
          </Link>
          <NavDirectorio
            enlaces={[
              { href: "/clasificados", texto: "Clasificados", icono: <LayoutGrid className="size-4" /> },
              { href: "/ofertas", texto: "Ofertas", icono: <Percent className="size-4" /> },
            ]}
          />
          <Link
            href={sesion ? "/panel" : "/registro"}
            className="bg-primary text-primary-foreground hidden h-9 items-center rounded-md px-3 text-sm font-medium sm:inline-flex"
          >
            {sesion ? "Mi panel" : "Crea tu tienda"}
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-16">
        <ViewTransition enter="fade-in" exit="fade-out" default="none">
          {children}
        </ViewTransition>
      </main>
      <footer className="text-muted-foreground border-t px-4 py-6 text-center text-xs">
        <p>
          ¿Tienes un negocio?{" "}
          <Link href="/registro" className="text-foreground font-medium underline underline-offset-4">
            Crea tu tienda en MiTienda
          </Link>{" "}
          y aparece aquí.
        </p>
      </footer>
      <BarraDirectorio sesion={sesion} />
    </div>
  );
}
