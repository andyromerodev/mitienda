import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { FavoriteButton } from "@/features/favorites/ui/favorite-button";
import { conTienda } from "@/db";
import { obtenerProducto } from "@/lib/consultas";
import { baseVitrina, tiendaPublica } from "@/lib/vitrina";
import { SelectorVariante } from "@/components/selector-variante";
import { currentPrice } from "@/features/cart/domain/order";
import { urlTienda } from "@/lib/dominio";
import { IMAGEN_COMPARTIR, JsonLd, datosProducto, resumen, resumenPrecios } from "@/lib/seo";

// cache(): generateMetadata y la página comparten la misma consulta en vez de repetirla.
const cargar = cache(async (slug: string, productoSlug: string) => {
  const { tienda, disponible } = await tiendaPublica(slug);
  if (!disponible) notFound();
  const producto = await conTienda(tienda.id, (tx) => obtenerProducto(tx, { slug: productoSlug }));
  if (!producto || !producto.publicado) notFound();
  return { tienda, producto };
});

export async function generateMetadata({ params }: PageProps<"/tienda/[slug]/p/[producto]">): Promise<Metadata> {
  const { slug, producto: ps } = await params;
  const { tienda, producto } = await cargar(slug, ps);
  const url = `${urlTienda(slug)}/p/${producto.slug}`;
  const { precioTexto, minimo, hayStock } = resumenPrecios(producto.variantes, tienda.moneda);
  const descripcion = resumen(producto.descripcion) ?? `${producto.nombre}${producto.marca ? ` ${producto.marca}` : ""} en ${tienda.nombre}. Pide por WhatsApp.`;
  // En WhatsApp y Facebook el precio va primero: es lo que hace clic.
  const descripcionCompartir = [precioTexto, resumen(producto.descripcion, 120) ?? `${hayStock ? "Disponible" : "Agotado"} en ${tienda.nombre}`].filter(Boolean).join(" · ");
  const imagenes = producto.imagenes.length
    ? producto.imagenes.slice(0, 4).map((img) => ({ url: img.url, alt: producto.nombre }))
    : [tienda.logoUrl ? { url: tienda.logoUrl, alt: tienda.nombre } : IMAGEN_COMPARTIR];
  return {
    title: producto.nombre,
    description: descripcion,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: tienda.nombre,
      locale: "es_PE",
      title: `${producto.nombre} · ${tienda.nombre}`,
      description: descripcionCompartir,
      images: imagenes,
    },
    twitter: { card: "summary_large_image", title: `${producto.nombre} · ${tienda.nombre}`, description: descripcionCompartir, images: imagenes.map((i) => i.url) },
    other:
      minimo == null
        ? {}
        : {
            "product:price:amount": minimo.toFixed(2),
            "product:price:currency": tienda.moneda,
            "product:availability": hayStock ? "in stock" : "out of stock",
          },
  };
}

export default async function DetalleProducto({ params }: PageProps<"/tienda/[slug]/p/[producto]">) {
  const { slug, producto: productoSlug } = await params;
  const { tienda, producto } = await cargar(slug, productoSlug);
  const base = await baseVitrina(slug);
  const variantes = producto.variantes
    .filter((v) => v.activa)
    .map((v) => {
      // Current price: the offer if it is lower and has not expired.
      const { price, compareAtPrice } = currentPrice(v.precio, v.precioOferta, producto.ofertaHasta);
      return { id: v.id, nombre: v.nombre, precio: price, precioAntes: compareAtPrice,stock: v.stock, atributos: v.atributos, sku: v.sku };
    });

  return (
    <div className="space-y-6">
      <JsonLd datos={datosProducto(tienda, producto, `${urlTienda(slug)}/p/${producto.slug}`)} />
      <Link href={base || "/"} className="text-muted-foreground hover:text-foreground -my-2 inline-flex min-h-11 items-center gap-1 text-sm">
        <ArrowLeft className="size-4" aria-hidden /> Volver
      </Link>
      <div className="grid gap-8 md:grid-cols-2">
        <div className="space-y-3">
          {producto.imagenes.length > 0 ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={producto.imagenes[0].url} alt={producto.nombre} className="bg-muted aspect-square w-full rounded-xl object-cover" />
              {producto.imagenes.length > 1 && (
                <div className="grid grid-cols-5 gap-2">
                  {producto.imagenes.slice(1).map((img) => (
                    <a key={img.id} href={img.url} target="_blank" rel="noreferrer" aria-label="Ver foto en grande">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.url} alt="" className="aspect-square w-full rounded-md object-cover" />
                    </a>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="bg-muted aspect-square w-full rounded-xl" />
          )}
        </div>
        <div className="space-y-4">
          <div>
            {producto.categoria && <p className="text-muted-foreground text-sm">{producto.categoria}</p>}
            <div className="flex items-start justify-between gap-3">
              <h1 className="min-w-0 text-2xl font-semibold text-balance break-words">{producto.nombre}</h1>
              <FavoriteButton slug={slug} productId={producto.id} product={producto.nombre} className="shrink-0" />
            </div>
            {producto.marca && <p className="text-muted-foreground">{producto.marca}</p>}
            {producto.promo && variantes.some((v) => v.precioAntes) && (
              <span className="mt-2 inline-block rounded-md bg-amber-400 px-2 py-0.5 text-xs font-semibold text-black">{producto.promo}</span>
            )}
          </div>
          <SelectorVariante
            variantes={variantes}
            moneda={tienda.moneda}
            whatsapp={tienda.whatsapp}
            nombreProducto={producto.nombre}
            nombreTienda={tienda.nombre}
            productoId={producto.id}
            foto={producto.imagenes[0]?.url ?? null}
          />
          {producto.descripcion && <p className="text-sm whitespace-pre-line">{producto.descripcion}</p>}
          {Object.keys(producto.atributos).length > 0 && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg border p-4 text-sm">
              {Object.entries(producto.atributos).map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted-foreground capitalize">{k}</dt>
                  <dd className="min-w-0 break-words">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </div>
  );
}
