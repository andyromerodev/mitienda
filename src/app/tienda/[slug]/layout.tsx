import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { baseVitrina, enlaceWhatsapp, tiendaPublica } from "@/lib/vitrina";

export async function generateMetadata({ params }: LayoutProps<"/tienda/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { tienda } = await tiendaPublica(slug);
  return { title: { default: tienda.nombre, template: `%s · ${tienda.nombre}` }, description: tienda.descripcion ?? undefined };
}

export default async function VitrinaLayout({ children, params }: LayoutProps<"/tienda/[slug]">) {
  const { slug } = await params;
  const { tienda, disponible } = await tiendaPublica(slug);
  const base = await baseVitrina(slug);

  if (!disponible) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
        <h1 className="text-2xl font-semibold">{tienda.nombre}</h1>
        <p className="text-muted-foreground">Esta tienda no está disponible por el momento.</p>
      </main>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-background/80 sticky top-0 z-10 border-b backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href={base || "/"} className="flex items-center gap-2 font-semibold">
            {tienda.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={tienda.logoUrl} alt="" className="size-8 rounded-full object-cover" />
            )}
            {tienda.nombre}
          </Link>
          {tienda.whatsapp && (
            <a
              href={enlaceWhatsapp(tienda.whatsapp, `Hola ${tienda.nombre}, tengo una consulta.`)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-green-600 px-3 py-1.5 text-sm font-medium text-white"
            >
              <MessageCircle className="size-4" /> WhatsApp
            </a>
          )}
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 p-4">{children}</main>
      <footer className="text-muted-foreground border-t p-4 text-center text-xs">
        {tienda.direccion && <p>{tienda.direccion}</p>}
        <p>Tienda creada con MiTienda</p>
      </footer>
    </div>
  );
}

// Todo depende de la sesión o de la tienda: nunca prerenderizar.
export const dynamic = "force-dynamic";
