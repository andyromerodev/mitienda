import "server-only";
import { cache, createElement } from "react";
import { asc, desc, eq } from "drizzle-orm";
import { conTienda, schema } from "@/db";
import type { Tienda } from "@/db/schema";
import type { obtenerProducto } from "@/lib/consultas";
import { urlTienda } from "@/lib/dominio";
import { formatoMoneda } from "@/lib/utils";

type Producto = NonNullable<Awaited<ReturnType<typeof obtenerProducto>>>;
type Variante = Pick<Producto["variantes"][number], "precio" | "stock" | "activa" | "sku">;

/** Origen público de la app (landing, panel y, en workers.dev, las vitrinas). */
export { urlApp } from "@/lib/dominio";

/** Imagen para compartir cuando no hay logo ni fotos (archivo estático: no pesa en el Worker). */
export const IMAGEN_COMPARTIR = { url: "/og-mitienda.png", width: 1200, height: 630, alt: "MiTienda" };

/** Recorta un texto a `max` caracteres sin partir palabras, para buscadores y vistas previas. */
export function resumen(texto: string | null | undefined, max = 160): string | undefined {
  const limpio = texto?.replace(/\s+/g, " ").trim();
  if (!limpio) return undefined;
  if (limpio.length <= max) return limpio;
  const corte = limpio.slice(0, max - 1);
  const espacio = corte.lastIndexOf(" ");
  return `${espacio > max * 0.6 ? corte.slice(0, espacio) : corte}…`;
}

/** Teléfono en formato internacional (+51…) para datos estructurados. */
export function telefonoInternacional(numero: string | null | undefined): string | undefined {
  const digitos = numero?.replace(/\D/g, "");
  if (!digitos) return undefined;
  return digitos.length > 9 ? `+${digitos}` : digitos;
}

/** Precio mínimo y máximo de las variantes activas, y el texto "S/ 25.00" o "Desde S/ 25.00". */
export function resumenPrecios(variantes: Variante[], moneda: string) {
  const activas = variantes.filter((v) => v.activa);
  const precios = activas.map((v) => Number(v.precio)).filter((n) => Number.isFinite(n));
  if (!precios.length) return { precioTexto: null, minimo: null, maximo: null, hayStock: false, activas };
  const minimo = Math.min(...precios);
  const maximo = Math.max(...precios);
  const precioTexto = `${minimo !== maximo ? "Desde " : ""}${formatoMoneda(minimo, moneda)}`;
  return { precioTexto, minimo, maximo, hayStock: activas.some((v) => v.stock > 0), activas };
}

/**
 * Foto para la vista previa de una tienda sin logo: la del producto publicado más reciente.
 * Una sola consulta corta, y solo cuando no hay logo.
 */
export const fotoPortada = cache((tiendaId: string) =>
  conTienda(tiendaId, async (tx) => {
    const { productos, imagenesProducto } = schema;
    const [fila] = await tx
      .select({ url: imagenesProducto.url })
      .from(imagenesProducto)
      .innerJoin(productos, eq(productos.id, imagenesProducto.productoId))
      .where(eq(productos.publicado, true))
      .orderBy(desc(productos.updatedAt), asc(imagenesProducto.orden))
      .limit(1);
    return fila?.url ?? null;
  }),
);

/** schema.org/Store de la vitrina (Google: ficha del negocio). */
export function datosTienda(tienda: Tienda): Record<string, unknown> {
  const url = urlTienda(tienda.slug);
  return {
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": `${url}#tienda`,
    name: tienda.nombre,
    url,
    description: resumen(tienda.descripcion, 300),
    ...(tienda.logoUrl ? { logo: tienda.logoUrl, image: tienda.logoUrl } : {}),
    telephone: telefonoInternacional(tienda.whatsapp),
    currenciesAccepted: tienda.moneda,
    ...(tienda.direccion || tienda.distrito
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: tienda.direccion ?? undefined,
            addressLocality: tienda.distrito ?? tienda.provincia ?? undefined,
            addressRegion: tienda.departamento ?? undefined,
            addressCountry: "PE",
          },
        }
      : {}),
  };
}

/** schema.org/Product con su precio (Google: precio y stock en los resultados). */
export function datosProducto(tienda: Tienda, producto: Producto, url: string): Record<string, unknown> {
  const { minimo, maximo, hayStock, activas } = resumenPrecios(producto.variantes, tienda.moneda);
  const disponibilidad = hayStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";
  const vendedor = { "@type": "Store", "@id": `${urlTienda(tienda.slug)}#tienda`, name: tienda.nombre };
  const oferta =
    minimo == null
      ? undefined
      : minimo === maximo
        ? { "@type": "Offer", url, price: minimo.toFixed(2), priceCurrency: tienda.moneda, availability: disponibilidad, seller: vendedor }
        : {
            "@type": "AggregateOffer",
            url,
            lowPrice: minimo.toFixed(2),
            highPrice: maximo!.toFixed(2),
            offerCount: activas.length,
            priceCurrency: tienda.moneda,
            availability: disponibilidad,
            seller: vendedor,
          };
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: producto.nombre,
    url,
    description: resumen(producto.descripcion, 500),
    image: producto.imagenes.map((i) => i.url),
    sku: activas.length === 1 ? (activas[0].sku ?? undefined) : undefined,
    category: producto.categoria ?? undefined,
    ...(producto.marca ? { brand: { "@type": "Brand", name: producto.marca } } : {}),
    ...(oferta ? { offers: oferta } : {}),
  };
}

/**
 * <script type="application/ld+json">. Se escapa "<" para que ningún texto del dueño
 * (nombre, descripción) pueda cerrar la etiqueta.
 */
export function JsonLd({ datos }: { datos: Record<string, unknown> }) {
  return createElement("script", {
    type: "application/ld+json",
    dangerouslySetInnerHTML: { __html: JSON.stringify(datos).replace(/</g, "\\u003c") },
  });
}
