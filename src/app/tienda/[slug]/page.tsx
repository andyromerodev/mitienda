import Form from "next/form";
import Link from "next/link";
import { ImageOff } from "lucide-react";
import { conTienda } from "@/db";
import { listarCategorias, listarProductos } from "@/lib/consultas";
import { baseVitrina, tiendaPublica } from "@/lib/vitrina";
import { cn, formatoMoneda } from "@/lib/utils";
import { Input } from "@/components/ui/input";

export default async function Catalogo({ params, searchParams }: PageProps<"/tienda/[slug]">) {
  const { slug } = await params;
  const { q, c } = (await searchParams) as { q?: string; c?: string };
  const { tienda, disponible } = await tiendaPublica(slug);
  if (!disponible) return null;
  const base = await baseVitrina(slug);

  const [productos, categorias] = await conTienda(tienda.id, (tx) =>
    Promise.all([listarProductos(tx, { q, soloPublicados: true, categoriaSlug: c, limite: 120 }), listarCategorias(tx)]),
  );

  return (
    <div className="space-y-6">
      {tienda.descripcion && <p className="text-muted-foreground max-w-2xl">{tienda.descripcion}</p>}
      <Form action={`${base}/`} className="max-w-md">
        {c && <input type="hidden" name="c" value={c} />}
        <Input name="q" type="search" defaultValue={q} placeholder="Buscar productos, marcas, modelos…" />
      </Form>
      {categorias.length > 0 && (
        <nav className="flex flex-wrap gap-2">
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
            <Link key={p.id} href={`${base}/p/${p.slug}`} className="group space-y-2">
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
                <p className="text-sm font-semibold">
                  {p.precioMin == null ? "" : p.precioMin !== p.precioMax ? "desde " : ""}
                  {p.precioMin != null && formatoMoneda(p.precioMin, tienda.moneda)}
                </p>
                {p.stock <= 0 && <p className="text-destructive text-xs">Agotado</p>}
              </div>
            </Link>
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
      className={cn("rounded-full border px-3 py-1 text-sm", activo ? "bg-primary text-primary-foreground" : "hover:bg-muted")}
    >
      {children}
    </Link>
  );
}
