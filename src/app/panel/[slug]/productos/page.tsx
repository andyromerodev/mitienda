import Form from "next/form";
import Link from "next/link";
import { ImageOff, Plus } from "lucide-react";
import { conTienda } from "@/db";
import { requireMiembro } from "@/lib/acceso";
import { listarProductos } from "@/lib/consultas";
import { formatoMoneda } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default async function Productos({ params, searchParams }: PageProps<"/panel/[slug]/productos">) {
  const { slug } = await params;
  const { q } = (await searchParams) as { q?: string };
  const { tienda } = await requireMiembro(slug, ["dueno", "empleado", "almacen"]);
  const productos = await conTienda(tienda.id, (tx) => listarProductos(tx, { q }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Productos</h1>
        <Button asChild>
          <Link href={`/panel/${slug}/productos/nuevo`}>
            <Plus /> Nuevo producto
          </Link>
        </Button>
      </div>
      {/* next/form: buscar navega sin recargar toda la página y muestra el skeleton. */}
      <Form action={`/panel/${slug}/productos`} className="max-w-sm" role="search">
        <Input
          name="q"
          type="search"
          enterKeyHint="search"
          aria-label="Buscar productos"
          defaultValue={q}
          placeholder="Buscar por nombre, marca, SKU o atributo…"
        />
      </Form>
      {productos.length === 0 ? (
        <p className="text-muted-foreground py-10 text-center text-sm">
          {q ? "Ningún producto coincide con la búsqueda." : "Todavía no tienes productos."}
        </p>
      ) : (
        <>
        {/* Móvil: tarjetas tocables en lugar de tabla. */}
        <ul className="divide-y rounded-xl border md:hidden">
          {productos.map((p) => (
            <li key={p.id}>
              <Link
                href={`/panel/${slug}/productos/${p.id}`}
                className="active:bg-muted flex min-h-16 items-center gap-3 p-3 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {p.imagen ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imagen} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
                ) : (
                  <div className="bg-muted flex size-14 shrink-0 items-center justify-center rounded-lg">
                    <ImageOff className="text-muted-foreground size-5" aria-hidden />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{p.nombre}</p>
                  <p className="text-muted-foreground truncate text-xs">
                    {[p.marca, p.categoria, p.numVariantes > 1 ? `${p.numVariantes} variantes` : null].filter(Boolean).join(" · ")}
                  </p>
                  <div className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm">
                    <span className="font-medium whitespace-nowrap">
                      {p.precioMin == null
                        ? "-"
                        : p.precioMin === p.precioMax
                          ? formatoMoneda(p.precioMin, tienda.moneda)
                          : `desde ${formatoMoneda(p.precioMin, tienda.moneda)}`}
                    </span>
                    <span className={cn("text-muted-foreground text-xs whitespace-nowrap tabular-nums", p.stock <= 0 && "text-destructive")}>
                      Stock {p.stock}
                    </span>
                  </div>
                </div>
                {p.publicado ? <Badge variant="success">Publicado</Badge> : <Badge variant="secondary">Oculto</Badge>}
              </Link>
            </li>
          ))}
        </ul>
        <div className="hidden rounded-xl border md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-14" />
                <TableHead>Producto</TableHead>
                <TableHead>Precio</TableHead>
                <TableHead className="text-right">Stock</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {productos.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    {p.imagen ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.imagen} alt="" className="size-10 rounded object-cover" />
                    ) : (
                      <div className="bg-muted flex size-10 items-center justify-center rounded">
                        <ImageOff className="text-muted-foreground size-4" />
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Link href={`/panel/${slug}/productos/${p.id}`} className="font-medium hover:underline">
                      {p.nombre}
                    </Link>
                    <p className="text-muted-foreground text-xs">
                      {[p.marca, p.categoria, p.numVariantes > 1 ? `${p.numVariantes} variantes` : null].filter(Boolean).join(" · ")}
                    </p>
                  </TableCell>
                  <TableCell>
                    {p.precioMin == null
                      ? "-"
                      : p.precioMin === p.precioMax
                        ? formatoMoneda(p.precioMin, tienda.moneda)
                        : `desde ${formatoMoneda(p.precioMin, tienda.moneda)}`}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{p.stock}</TableCell>
                  <TableCell>
                    {p.publicado ? <Badge variant="success">Publicado</Badge> : <Badge variant="secondary">Oculto</Badge>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        </>
      )}
    </div>
  );
}
