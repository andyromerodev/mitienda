import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { ImageOff } from "lucide-react";
import { conTienda } from "@/db";
import { listarProductos } from "@/lib/consultas";
import { baseVitrina, categoriasVitrina, tiendaPublica } from "@/lib/vitrina";
import { cn, formatoMoneda } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { urlTienda } from "@/lib/dominio";
import { JsonLd, datosTienda } from "@/lib/seo";
import { findSingleVariants } from "@/features/cart/infrastructure/single-variants";
import { QuickAdd } from "@/features/cart/ui/quick-add";

/** Búsquedas fuera del índice; cada categoría es su propia página para Google. */
export async function generateMetadata({ params, searchParams }: PageProps<"/tienda/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { q, c } = (await searchParams) as { q?: string; c?: string };
  const url = urlTienda(slug);
  if (q) return { robots: { index: false, follow: true }, alternates: { canonical: url } };
  if (!c) return {};
  const { tienda, disponible } = await tiendaPublica(slug);
  const categoria = disponible ? (await categoriasVitrina(tienda.id)).find((cat) => cat.slug === c) : undefined;
  if (!categoria) return { robots: { index: false, follow: true }, alternates: { canonical: url } };
  return { title: categoria.nombre, alternates: { canonical: `${url}/?c=${encodeURIComponent(c)}` } };
}

export default async function Catalogo({ params, searchParams }: PageProps<"/tienda/[slug]">) {
  const { slug } = await params;
  const { q, c } = (await searchParams) as { q?: string; c?: string };
  const { tienda, disponible } = await tiendaPublica(slug);
  if (!disponible) return null;
  const base = await baseVitrina(slug);

  const [{ productos, singles }, categorias] = await Promise.all([
    conTienda(tienda.id, async (tx) => {
      const productos = await listarProductos(tx, { q, soloPublicados: true, categoriaSlug: c, limite: 120 });
      return { productos, singles: await findSingleVariants(tx, productos.map((p) => p.id)) };
    }),
    categoriasVitrina(tienda.id),
  ]);

  return (
    <div className="space-y-6">
      <JsonLd datos={datosTienda(tienda)} />
      {tienda.descripcion && <p className="text-muted-foreground max-w-2xl">{tienda.descripcion}</p>}
      <Form action={`${base}/`} className="max-w-md" role="search">
        {c && <input type="hidden" name="c" value={c} />}
        <Input
          name="q"
          type="search"
          enterKeyHint="search"
          aria-label="Buscar productos"
          defaultValue={q}
          placeholder="Buscar productos, marcas, modelos…"
        />
      </Form>
      {categorias.length > 0 && (
        // En móvil, una fila que se desliza de lado (sin agrandar la página); desde md, en varias líneas.
        <nav
          aria-label="Categorías"
          className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden"
        >
          <Chip href={`${base}/`} activo={!c}>
            Todo
          </Chip>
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
            <div key={p.id} className="relative flex flex-col">
            <Link href={`${base}/p/${p.slug}`} className="group space-y-2">
              <div className="bg-muted aspect-square overflow-hidden rounded-xl">
                {p.imagen ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imagen} alt={p.nombre} loading="lazy" className="size-full object-cover transition-transform group-hover:scale-105" />
                ) : (
                  <div className="flex size-full items-center justify-center">
                    <ImageOff className="text-muted-foreground size-8" />
                  </div>
                )}
              </div>
              <div>
                <p className="line-clamp-2 text-sm font-medium">{p.nombre}</p>
                {p.marca && <p className="text-muted-foreground text-xs">{p.marca}</p>}
                {p.oferta != null ? (
                  <p className="text-sm">
                    <span className="font-semibold text-red-600">{formatoMoneda(p.oferta, tienda.moneda)}</span>{" "}
                    <span className="text-muted-foreground text-xs line-through">{formatoMoneda(p.precioMin, tienda.moneda)}</span>
                  </p>
                ) : (
                  <p className="text-sm font-semibold">
                    {p.precioMin == null ? "" : p.precioMin !== p.precioMax ? "desde " : ""}
                    {p.precioMin != null && formatoMoneda(p.precioMin, tienda.moneda)}
                  </p>
                )}
                {p.stock <= 0 && <p className="text-destructive text-xs">Agotado</p>}
              </div>
            </Link>
            <QuickAdd
              productId={p.id}
              product={p.nombre}
              photo={p.imagen}
              stock={p.stock}
              single={singles.get(p.id) ?? null}
              href={`${base}/p/${p.slug}`}
            />
            </div>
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
        "inline-flex min-h-11 shrink-0 snap-start items-center rounded-full border px-4 text-sm whitespace-nowrap md:min-h-9 md:px-3",
        activo ? "bg-primary text-primary-foreground" : "hover:bg-muted",
      )}
    >
      {children}
    </Link>
  );
}
