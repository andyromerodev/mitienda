import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { Trash2 } from "lucide-react";
import { conTienda, schema } from "@/db";
import { PRICE_LIST_TYPE_LABELS } from "@/features/pricing/domain/price-list";
import { requireMiembro } from "@/lib/acceso";
import { Campo } from "@/components/campo";
import { Formulario } from "@/components/formulario";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { crearListaPrecio, eliminarListaPrecio, toggleListaPrecio } from "./acciones";

export const metadata: Metadata = { title: "Listas de precios" };

export default async function PaginaPrecios({ params }: PageProps<"/panel/[slug]/precios">) {
  const { slug } = await params;
  const { tienda } = await requireMiembro(slug, ["dueno"]);

  const listas = await conTienda(tienda.id, (tx) =>
    tx
      .select()
      .from(schema.listasPrecios)
      .where(eq(schema.listasPrecios.tiendaId, tienda.id))
      .orderBy(asc(schema.listasPrecios.createdAt)),
  );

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
              {listas.map((lista) => (
                <li key={lista.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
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
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
