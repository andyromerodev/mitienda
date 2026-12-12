import { desc, eq } from "drizzle-orm";
import { Trash2 } from "lucide-react";
import { conTienda, schema } from "@/db";
import { requireMiembro } from "@/lib/acceso";
import { getCountryConfig } from "@/lib/countries";
import { todayInTimeZone } from "@/lib/fechas";
import { formatoMoneda } from "@/lib/utils";
import { Campo } from "@/components/campo";
import { Formulario } from "@/components/formulario";
import { PestanasReportes } from "@/components/pestanas-reportes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { crearGasto, eliminarGasto } from "./acciones";

const EXPENSE_CATEGORIES = [
  { value: "alquiler", label: "Alquiler" },
  { value: "servicios", label: "Servicios / Combustible" },
  { value: "nomina", label: "Salarios / Nómina" },
  { value: "transporte", label: "Transporte / Envíos" },
  { value: "insumos", label: "Insumos / Empaques" },
  { value: "otro", label: "Otro" },
] as const;

const CATEGORY_LABELS = Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c.value, c.label]));

export default async function GastosOperativos({ params }: PageProps<"/panel/[slug]/reportes/gastos">) {
  const { slug } = await params;
  const { tienda } = await requireMiembro(slug, ["dueno"]);
  const config = getCountryConfig(tienda.pais);
  const hoy = todayInTimeZone(config.timeZone);

  const gastos = await conTienda(tienda.id, (tx) =>
    tx
      .select()
      .from(schema.gastosOperativos)
      .where(eq(schema.gastosOperativos.tiendaId, tienda.id))
      .orderBy(desc(schema.gastosOperativos.fecha), desc(schema.gastosOperativos.createdAt))
      .limit(100),
  );

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Reportes</h1>
        <PestanasReportes slug={slug} actual="gastos" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Registrar gasto operativo</CardTitle>
          <CardDescription>Se descuenta de tu ganancia bruta para calcular la ganancia neta (P&amp;L).</CardDescription>
        </CardHeader>
        <CardContent>
          <Formulario action={crearGasto.bind(null, slug)} boton="Registrar gasto">
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo label="Categoría" htmlFor="categoria">
                <select
                  id="categoria"
                  name="categoria"
                  defaultValue="alquiler"
                  className="border-input bg-background flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-xs"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo label="Fecha" htmlFor="fecha">
                <Input id="fecha" name="fecha" type="date" defaultValue={hoy} required />
              </Campo>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo label="Descripción" htmlFor="descripcion">
                <Input id="descripcion" name="descripcion" required placeholder="Alquiler del local, combustible..." />
              </Campo>
              <Campo label={`Monto (${tienda.moneda})`} htmlFor="monto">
                <Input id="monto" name="monto" type="number" inputMode="decimal" step="0.01" min="0.01" required />
              </Campo>
            </div>
          </Formulario>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Últimos gastos</CardTitle>
        </CardHeader>
        <CardContent>
          {gastos.length === 0 ? (
            <p className="text-muted-foreground text-sm">Aún no has registrado gastos operativos.</p>
          ) : (
            <ul className="divide-y">
              {gastos.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{g.descripcion}</span>
                      <Badge variant="secondary">{CATEGORY_LABELS[g.categoria] ?? g.categoria}</Badge>
                    </div>
                    <p className="text-muted-foreground text-xs">{g.fecha}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold tabular-nums">{formatoMoneda(g.monto, tienda.moneda, config.locale)}</span>
                    <form action={eliminarGasto.bind(null, slug, g.id)}>
                      <Button type="submit" variant="ghost" size="icon" aria-label={`Eliminar ${g.descripcion}`}>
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
