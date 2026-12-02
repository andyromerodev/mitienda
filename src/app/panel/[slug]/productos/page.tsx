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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default async function Productos({ params, searchParams }: PageProps<"/panel/[slug]/productos">) {
  const { slug } = await params;
  const { q } = (await searchParams) as { q?: string };
  const { tienda } = await requireMiembro(slug);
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
      <Form action={`/panel/${slug}/productos`} className="max-w-sm">
        <Input name="q" type="search" defaultValue={q} placeholder="Buscar por nombre, marca, SKU o atributo…" />
      </Form>
      {productos.length === 0 ? (
        <p className="text-muted-foreground py-10 text-center text-sm">
          {q ? "Ningún producto coincide con la búsqueda." : "Todavía no tienes productos."}
        </p>
      ) : (
        <div className="rounded-xl border">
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
      )}
    </div>
  );
}
