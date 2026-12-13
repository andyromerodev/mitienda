import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { conTienda } from "@/db";
import { listarProductos } from "@/lib/consultas";
import { baseVitrina, categoriasVitrina, tiendaPublica } from "@/lib/vitrina";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { urlTienda } from "@/lib/dominio";
import { JsonLd, datosTienda } from "@/lib/seo";
import { findSingleVariants } from "@/features/cart/infrastructure/single-variants";
import { ProductCard } from "@/features/catalog/ui/product-card";

/** Búsquedas fuera del índice; cada categoría es su propia página para Google. */
export async function generateMetadata({ params, searchParams }: PageProps<"/tienda/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { q, c, oferta } = (await searchParams) as { q?: string; c?: string; oferta?: string };
  const url = urlTienda(slug);
  // Offers come and go: keep that view, like searches, out of the index.
  if (q || oferta) return { robots: { index: false, follow: true }, alternates: { canonical: url } };
  if (!c) return {};
  const { tienda, disponible } = await tiendaPublica(slug);
  const categoria = disponible ? (await categoriasVitrina(tienda.id)).find((cat) => cat.slug === c) : undefined;
  if (!categoria) return { robots: { index: false, follow: true }, alternates: { canonical: url } };
  return { title: categoria.nombre, alternates: { canonical: `${url}/?c=${encodeURIComponent(c)}` } };
}

export default async function Catalogo({ params, searchParams }: PageProps<"/tienda/[slug]">) {
  const { slug } = await params;
  const { q, c, oferta } = (await searchParams) as { q?: string; c?: string; oferta?: string };
  const onlyOffers = oferta === "1";
  const { tienda, disponible } = await tiendaPublica(slug);
  if (!disponible) return null;
  const base = await baseVitrina(slug);

  const [{ productos, singles, hasOffers }, categorias] = await Promise.all([
    conTienda(tienda.id, async (tx) => {
      const productos = await listarProductos(tx, { q, soloPublicados: true, categoriaSlug: c, soloOferta: onlyOffers, limite: 120 });
      // The chip only shows when the shop has something on offer.
      const hasOffers = onlyOffers || (await listarProductos(tx, { soloPublicados: true, soloOferta: true, limite: 1 })).length > 0;
      return { productos, hasOffers, singles: await findSingleVariants(tx, productos.map((p) => p.id)) };
    }),
    categoriasVitrina(tienda.id),
  ]);

  return (
    <div className="space-y-6">
      <JsonLd datos={datosTienda(tienda)} />
      {tienda.descripcion && <p className="text-muted-foreground max-w-2xl">{tienda.descripcion}</p>}
      <Form action={`${base}/`} className="max-w-md" role="search">
        {c && <input type="hidden" name="c" value={c} />}
        {onlyOffers && <input type="hidden" name="oferta" value="1" />}
        <Input
          name="q"
          type="search"
          enterKeyHint="search"
          aria-label="Buscar productos"
          defaultValue={q}
          placeholder="Buscar productos, marcas, modelos…"
          className="bg-card h-12 rounded-full px-4"
        />
      </Form>
      {(categorias.length > 0 || hasOffers) && (
        // En móvil, una fila que se desliza de lado (sin agrandar la página); desde md, en varias líneas.
        <nav
          aria-label="Categorías"
          className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden"
        >
          <Chip href={`${base}/`} activo={!c && !onlyOffers}>
            Todo
          </Chip>
          {hasOffers && (
            <Chip href={`${base}/?oferta=1`} activo={onlyOffers}>
              Ofertas
            </Chip>
          )}
          {categorias.map((cat) => (
            <Chip key={cat.id} href={`${base}/?c=${cat.slug}`} activo={c === cat.slug}>
              {cat.nombre}
            </Chip>
          ))}
        </nav>
      )}
      {productos.length === 0 ? (
        <p className="text-muted-foreground py-16 text-center">No encontramos productos.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {productos.map((p) => (
            <ProductCard key={p.id} product={p} single={singles.get(p.id) ?? null} shopSlug={slug} base={base} currency={tienda.moneda} />
          ))}
        </div>
      )}
    </div>
  );
}

function Chip({ href, activo, children }: { href: string; activo: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={activo ? "page" : undefined}
      className={cn(
        "inline-flex min-h-12 shrink-0 snap-start items-center rounded-full px-4 text-sm leading-snug whitespace-nowrap",
        activo ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted",
      )}
    >
      {children}
    </Link>
  );
}
