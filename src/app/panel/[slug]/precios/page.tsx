import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { Trash2 } from "lucide-react";
import { conTienda, schema } from "@/db";
import { PRICE_LIST_TYPE_LABELS } from "@/features/pricing/domain/price-list";
import { requireMiembro } from "@/lib/acceso";
import { formatoMoneda } from "@/lib/utils";
import { Campo } from "@/components/campo";
import { Formulario } from "@/components/formulario";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { crearListaPrecio, eliminarListaPrecio, eliminarPrecioVariante, guardarPrecioVariante, toggleListaPrecio } from "./acciones";

export const metadata: Metadata = { title: "Listas de precios" };

export default async function PaginaPrecios({ params }: PageProps<"/panel/[slug]/precios">) {
  const { slug } = await params;
  const { tienda } = await requireMiembro(slug, ["dueno"]);

  const { listas, variantes, precios } = await conTienda(tienda.id, async (tx) => {
    const listas = await tx
      .select()
      .from(schema.listasPrecios)
      .where(eq(schema.listasPrecios.tiendaId, tienda.id))
      .orderBy(asc(schema.listasPrecios.createdAt));
    const variantes = await tx
      .select({
        id: schema.variantes.id,
        nombre: schema.variantes.nombre,
        precio: schema.variantes.precio,
        producto: schema.productos.nombre,
      })
      .from(schema.variantes)
      .innerJoin(schema.productos, eq(schema.productos.id, schema.variantes.productoId))
      .where(eq(schema.variantes.tiendaId, tienda.id))
      .orderBy(asc(schema.productos.nombre), asc(schema.variantes.orden), asc(schema.variantes.nombre));
    const precios = await tx
      .select()
      .from(schema.preciosVariante)
      .where(eq(schema.preciosVariante.tiendaId, tienda.id));
    return { listas, variantes, precios };
  });
  const variantePorId = new Map(variantes.map((v) => [v.id, v]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Listas de precios diferenciadas</h1>
        <p className="text-muted-foreground text-sm">
          Define tarifas mayoristas o preferenciales para entidades estatales y aplícalas directamente desde Caja.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Nueva lista de precios</CardTitle>
          <CardDescription>
            Ejemplo: «Estatal / Institucional» con 15% de descuento desde 5 unidades.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Formulario action={crearListaPrecio.bind(null, slug)} boton="Crear lista">
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo label="Nombre" htmlFor="nombre">
                <Input id="nombre" name="nombre" required placeholder="Estatal al por mayor" />
              </Campo>
              <Campo label="Tipo de comprador" htmlFor="tipo">
                <select
                  id="tipo"
                  name="tipo"
                  defaultValue="estatal"
                  className="border-input bg-background flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-xs"
                >
                  <option value="estatal">Estatal / Institucional</option>
                  <option value="mayorista">Mayorista</option>
                  <option value="minorista">Minorista</option>
                </select>
              </Campo>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo label="Descuento general (%)" htmlFor="descuentoPorcentaje" ayuda="Opcional (0 a 100).">
                <Input
                  id="descuentoPorcentaje"
                  name="descuentoPorcentaje"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max="100"
                  step="0.01"
                  placeholder="15"
                />
              </Campo>
              <Campo label="Cantidad mínima por producto" htmlFor="cantidadMinima">
                <Input
                  id="cantidadMinima"
                  name="cantidadMinima"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  defaultValue="1"
                  required
                />
              </Campo>
            </div>
          </Formulario>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Listas configuradas</CardTitle>
        </CardHeader>
        <CardContent>
          {listas.length === 0 ? (
            <p className="text-muted-foreground text-sm">Aún no tienes listas diferenciadas. Todas las ventas usan el precio estándar.</p>
          ) : (
            <ul className="divide-y">
              {listas.map((lista) => {
                const deLaLista = precios.filter((p) => p.listaPrecioId === lista.id);
                return (
                  <li key={lista.id} className="space-y-4 py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{lista.nombre}</span>
                          <Badge variant="secondary">{PRICE_LIST_TYPE_LABELS[lista.tipo]}</Badge>
                          {!lista.activa && <Badge variant="outline">Inactiva</Badge>}
                        </div>
                        <p className="text-muted-foreground text-xs">
                          {lista.descuentoPorcentaje ? `${Number(lista.descuentoPorcentaje)}% de descuento` : "Sin descuento porcentual"}
                          {" · "}
                          Mínimo {lista.cantidadMinima} {lista.cantidadMinima === 1 ? "unidad" : "unidades"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <form action={toggleListaPrecio.bind(null, slug, lista.id, !lista.activa)}>
                          <Button type="submit" variant="outline" size="sm">
                            {lista.activa ? "Desactivar" : "Activar"}
                          </Button>
                        </form>
                        <form action={eliminarListaPrecio.bind(null, slug, lista.id)}>
                          <Button type="submit" variant="ghost" size="icon" aria-label={`Eliminar ${lista.nombre}`}>
                            <Trash2 className="size-4" />
                          </Button>
                        </form>
                      </div>
                    </div>

                    <div className="bg-muted/40 space-y-3 rounded-md p-3">
                      <p className="text-sm font-medium">Precios por variante</p>
                      <p className="text-muted-foreground text-xs leading-normal">
                        Un precio aquí reemplaza el descuento general de esta lista. Si dejas la cantidad vacía, se usa el mínimo de la lista.
                      </p>
                      {deLaLista.length === 0 ? (
                        <p className="text-muted-foreground text-sm">Ninguna variante tiene un precio propio.</p>
                      ) : (
                        <ul className="divide-y">
                          {deLaLista.map((precio) => {
                            const variante = variantePorId.get(precio.varianteId);
                            const etiqueta = variante ? `${variante.producto} — ${variante.nombre}` : "Variante eliminada";
                            return (
                              <li key={precio.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                                <div>
                                  <p className="text-sm">{etiqueta}</p>
                                  <p className="text-muted-foreground text-xs">
                                    {formatoMoneda(precio.precio, tienda.moneda)}
                                    {precio.cantidadMinima != null
                                      ? ` · desde ${precio.cantidadMinima} ${precio.cantidadMinima === 1 ? "unidad" : "unidades"}`
                                      : ""}
                                  </p>
                                </div>
                                <form action={eliminarPrecioVariante.bind(null, slug, precio.id)}>
                                  <Button type="submit" variant="ghost" size="icon" aria-label={`Quitar precio de ${etiqueta}`}>
                                    <Trash2 className="size-4" />
                                  </Button>
                                </form>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      {variantes.length === 0 ? (
                        <p className="text-muted-foreground text-sm">Crea productos con variantes para asignarles un precio.</p>
                      ) : (
                        <Formulario action={guardarPrecioVariante.bind(null, slug)} boton="Guardar precio" className="space-y-3">
                          <input type="hidden" name="listaPrecioId" value={lista.id} />
                          <Campo label="Variante" htmlFor={`variante-${lista.id}`}>
                            <select
                              id={`variante-${lista.id}`}
                              name="varianteId"
                              required
                              className="border-input bg-background flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-xs"
                            >
                              {variantes.map((v) => (
                                <option key={v.id} value={v.id}>
                                  {v.producto} — {v.nombre} ({formatoMoneda(v.precio, tienda.moneda)})
                                </option>
                              ))}
                            </select>
                          </Campo>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <Campo label="Precio en esta lista" htmlFor={`precio-${lista.id}`}>
                              <Input id={`precio-${lista.id}`} name="precio" type="number" inputMode="decimal" min="0.01" step="0.01" required />
                            </Campo>
                            <Campo label="Cantidad mínima" htmlFor={`minimo-${lista.id}`} ayuda="Opcional. Vacío usa el mínimo de la lista.">
                              <Input id={`minimo-${lista.id}`} name="cantidadMinima" type="number" inputMode="numeric" min="1" />
                            </Campo>
                          </div>
                        </Formulario>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
