import type { Metadata } from "next";
import { Suspense, ViewTransition } from "react";
import Link from "next/link";
import { Heart, MessageCircle } from "lucide-react";
import { baseVitrina, categoriasVitrina, enlaceWhatsapp, tiendaPublica } from "@/lib/vitrina";
import { BarraVitrina } from "@/components/barra-vitrina";
import { urlTienda } from "@/lib/dominio";
import { IMAGEN_COMPARTIR, fotoPortada, resumen } from "@/lib/seo";
import { CartProvider } from "@/features/cart/ui/cart-context";
import { HeaderCartButton } from "@/features/cart/ui/cart-button";
import { OrderSummaryBar } from "@/features/cart/ui/order-summary-bar";
import { shopColorVariables } from "@/features/theme/domain/shop-color";
import { ThemeToggle } from "@/features/theme/ui/theme-toggle";
import { STOREFRONT_ID, THEME_SCRIPT } from "@/features/theme/ui/theme-script";
import { AnaliticaVitrina } from "@/components/analitica-vitrina";

export async function generateMetadata({ params }: LayoutProps<"/tienda/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { tienda, disponible } = await tiendaPublica(slug);
  const url = urlTienda(slug);
  const descripcion =
    resumen(tienda.descripcion) ??
    `Mira el catálogo de ${tienda.nombre}${tienda.direccion ? ` en ${tienda.direccion}` : ""}: precios, stock y pedidos por WhatsApp.`;
  // Vista previa en WhatsApp/Facebook: logo, si no la foto de un producto, si no la imagen de MiTienda.
  const foto = tienda.logoUrl ?? (disponible ? await fotoPortada(tienda.id) : null);
  const imagen = foto ? { url: foto, alt: tienda.nombre } : IMAGEN_COMPARTIR;
  return {
    title: { default: tienda.nombre, template: `%s · ${tienda.nombre}` },
    description: descripcion,
    alternates: { canonical: url },
    robots: disponible ? undefined : { index: false, follow: false },
    openGraph: { type: "website", url, siteName: tienda.nombre, locale: "es_PE", title: tienda.nombre, description: descripcion, images: [imagen] },
    twitter: { card: "summary_large_image", title: tienda.nombre, description: descripcion, images: [imagen.url] },
  };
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

  const categorias = await categoriasVitrina(tienda.id);
  const whatsapp = tienda.whatsapp ? enlaceWhatsapp(tienda.whatsapp, `Hola ${tienda.nombre}, tengo una consulta.`) : null;

  const contenido = (
    <div className="flex flex-1 flex-col">
      <header className="bg-background/90 sticky top-0 z-10 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href={base || "/"} className="flex min-h-11 min-w-0 items-center gap-2 font-semibold">
            {tienda.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={tienda.logoUrl} alt="" className="size-8 shrink-0 rounded-full object-cover" />
            )}
            <span className="truncate">{tienda.nombre}</span>
          </Link>
          {/* En móvil el WhatsApp y el pedido van en la barra inferior. */}
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href={`${base}/favoritos`}
              aria-label="Favoritos"
              className="hover:bg-accent focus-visible:ring-ring/50 hidden size-9 items-center justify-center rounded-full outline-none focus-visible:ring-[3px] md:inline-flex"
            >
              <Heart className="size-5" aria-hidden />
            </Link>
            <ThemeToggle />
            {whatsapp && <HeaderCartButton />}
            {whatsapp && (
              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                className="hidden h-12 shrink-0 items-center gap-1 rounded-full bg-green-700 px-5 text-sm font-medium text-white hover:bg-green-800 md:inline-flex"
              >
                <MessageCircle className="size-4" aria-hidden /> WhatsApp
              </a>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 p-4">
        <ViewTransition enter="fade-in" exit="fade-out" default="none">
          {children}
        </ViewTransition>
      </main>
      <footer className="text-muted-foreground px-4 py-6 text-center text-sm leading-normal">
        {tienda.direccion && <p>{tienda.direccion}</p>}
        <p>Tienda creada con MiTienda</p>
      </footer>
      <AnaliticaVitrina tiendaId={tienda.id} />
      <Suspense>
        <BarraVitrina base={base} categorias={categorias.map(({ slug, nombre }) => ({ slug, nombre }))} whatsapp={whatsapp} />
      </Suspense>
    </div>
  );

  // El pedido por WhatsApp solo existe si la tienda tiene número (y está disponible, ver arriba).
  // Theme and shop color live on one wrapper, so they also reach the summary bar.
  const themed = (children: React.ReactNode) => (
    <div
      id={STOREFRONT_ID}
      data-shop-color={shopColorVariables(tienda.color) ? "" : undefined}
      style={shopColorVariables(tienda.color)}
      suppressHydrationWarning
      className="bg-background text-foreground flex flex-1 flex-col"
    >
      {children}
      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
    </div>
  );
  if (!tienda.whatsapp) return themed(contenido);
  return themed(
    <CartProvider slug={tienda.slug} base={base} currency={tienda.moneda}>
      {contenido}
      <OrderSummaryBar />
    </CartProvider>,
  );
}

// Todo depende de la sesión o de la tienda: nunca prerenderizar.
export const dynamic = "force-dynamic";
