import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { conTienda } from "@/db";
import { obtenerProducto } from "@/lib/consultas";
import { baseVitrina, tiendaPublica } from "@/lib/vitrina";
import { SelectorVariante } from "@/components/selector-variante";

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
  const { producto } = await cargar(slug, ps);
  return {
    title: producto.nombre,
    description: producto.descripcion?.slice(0, 160),
    openGraph: { images: producto.imagenes[0]?.url ? [producto.imagenes[0].url] : [] },
  };
}

export default async function DetalleProducto({ params }: PageProps<"/tienda/[slug]/p/[producto]">) {
  const { slug, producto: productoSlug } = await params;
  const { tienda, producto } = await cargar(slug, productoSlug);
  const base = await baseVitrina(slug);
  const variantes = producto.variantes
    .filter((v) => v.activa)
    .map((v) => ({ id: v.id, nombre: v.nombre, precio: v.precio, stock: v.stock, atributos: v.atributos, sku: v.sku }));

  return (
    <div className="space-y-6">
      <Link href={base || "/"} className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm">
        <ArrowLeft className="size-4" /> Volver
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
                    <a key={img.id} href={img.url} target="_blank" rel="noreferrer">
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
            <h1 className="text-2xl font-semibold">{producto.nombre}</h1>
            {producto.marca && <p className="text-muted-foreground">{producto.marca}</p>}
          </div>
          <SelectorVariante
            variantes={variantes}
            moneda={tienda.moneda}
            whatsapp={tienda.whatsapp}
            nombreProducto={producto.nombre}
            nombreTienda={tienda.nombre}
          />
          {producto.descripcion && <p className="text-sm whitespace-pre-line">{producto.descripcion}</p>}
          {Object.keys(producto.atributos).length > 0 && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg border p-4 text-sm">
              {Object.entries(producto.atributos).map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted-foreground capitalize">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </div>
  );
}
