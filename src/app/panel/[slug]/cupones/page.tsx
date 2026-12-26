import { getCountryConfig } from "@/lib/countries";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import { TicketPercent } from "lucide-react";
import { conTienda, schema } from "@/db";
import { requireMiembro, suscripcionVigente } from "@/lib/acceso";
import { type EstadoCupon, MAX_CUPONES_POR_TIENDA, describirCupon, estadoCupon } from "@/lib/cupones";
import { formatoFecha, formatoMoneda } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Interruptor } from "@/components/ui/interruptor";
import { Selector } from "@/components/ui/selector";
import { Campo } from "@/components/campo";
import { Formulario } from "@/components/formulario";
import { cambiarEstadoCupon, crearCupon, eliminarCupon } from "./acciones";

const ETIQUETA: Record<EstadoCupon, { texto: string; variante: "success" | "secondary" | "warning" | "outline" | "destructive" }> = {
  activo: { texto: "Activo", variante: "success" },
  programado: { texto: "Programado", variante: "warning" },
  pausado: { texto: "Pausado", variante: "secondary" },
  vencido: { texto: "Vencido", variante: "outline" },
  agotado: { texto: "Agotado", variante: "outline" },
};

export default async function Cupones({ params }: PageProps<"/panel/[slug]/cupones">) {
  const { slug } = await params;
  const { tienda } = await requireMiembro(slug, ["dueno"]);
  const c = schema.cupones;
  const v = schema.ventas;
  const cupones = await conTienda(tienda.id, (tx) =>
    tx
      .select({
        cupon: c,
        usos: sql<number>`count(${v.id})::int`,
        descontado: sql<string>`coalesce(sum(${v.descuento}), 0)`,
      })
      .from(c)
      .leftJoin(v, and(eq(v.cuponId, c.id), ne(v.estado, "anulada")))
      .groupBy(c.id)
      .orderBy(desc(c.createdAt)),
  );
  const vigente = suscripcionVigente(tienda);
  const ahora = new Date();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Cupones</h1>

      <Card>
        <CardHeader>
          <CardTitle>Tus cupones</CardTitle>
          <CardDescription>
            Tus clientes escriben el código en el carrito de tu vitrina. El descuento se calcula sobre el precio que ya tiene la oferta,
            y un uso se libera si anulas el pedido.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {cupones.length === 0 ? (
            <div className="text-muted-foreground flex flex-col items-center gap-2 py-8 text-center text-sm">
              <TicketPercent className="size-8" aria-hidden />
              Aún no tienes cupones. Crea el primero abajo y compártelo con tus clientes.
            </div>
          ) : (
            <ul className="divide-y">
              {cupones.map(({ cupon, usos, descontado }) => {
                const estado = estadoCupon(cupon, usos, ahora);
                const vigencia = [
                  cupon.desde && `desde ${formatoFecha(cupon.desde, getCountryConfig(tienda.pais).timeZone)}`,
                  cupon.hasta && `hasta ${formatoFecha(cupon.hasta, getCountryConfig(tienda.pais).timeZone)}`,
                ].filter(Boolean);
                return (
                  <li key={cupon.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="bg-muted rounded px-2 py-0.5 font-mono text-sm font-semibold tracking-wide">{cupon.codigo}</span>
                        <Badge variant={ETIQUETA[estado].variante}>{ETIQUETA[estado].texto}</Badge>
                      </div>
                      <p className="text-sm">{describirCupon(cupon, tienda.moneda)}</p>
                      <p className="text-muted-foreground text-xs">
                        {vigencia.length ? vigencia.join(" ") : "Sin fecha de fin"} · {usos}
                        {cupon.maxUsos != null ? ` de ${cupon.maxUsos}` : ""} {usos === 1 ? "uso" : "usos"}
                        {Number(descontado) > 0 && ` · ${formatoMoneda(descontado, tienda.moneda)} descontados`}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Formulario
                        action={cambiarEstadoCupon.bind(null, slug, cupon.id, !cupon.activo)}
                        boton={cupon.activo ? "Pausar" : "Activar"}
                        variante="outline"
                        enviando={cupon.activo ? "Pausando…" : "Activando…"}
                        className="space-y-0 md:[&_button]:h-8"
                      >
                        {null}
                      </Formulario>
                      <Formulario
                        action={eliminarCupon.bind(null, slug, cupon.id)}
                        boton="Eliminar"
                        variante="ghost"
                        enviando="Eliminando…"
                        confirmar={`¿Eliminar el cupón ${cupon.codigo}?`}
                        detalleConfirmar="Tus clientes ya no podrán usarlo. Los pedidos que lo usaron conservan su descuento."
                        className="space-y-0 md:[&_button]:h-8"
                      >
                        {null}
                      </Formulario>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Nuevo cupón</CardTitle>
          <CardDescription>
            {vigente
              ? `Puedes tener hasta ${MAX_CUPONES_POR_TIENDA} cupones. El código se guarda en mayúsculas, sin espacios.`
              : "Tu plan venció: renuévalo para crear o activar cupones."}
          </CardDescription>
        </CardHeader>
        {vigente && (
          <CardContent>
            <Formulario action={crearCupon.bind(null, slug)} boton="Crear cupón" enviando="Creando…">
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo label="Código" htmlFor="codigo" ayuda="Ejemplo: VERANO10">
                  <Input
                    id="codigo"
                    name="codigo"
                    required
                    minLength={3}
                    maxLength={20}
                    autoComplete="off"
                    autoCapitalize="characters"
                    className="font-mono uppercase"
                  />
                </Campo>
                <Campo label="Tipo de descuento" htmlFor="tipo">
                  <Selector
                    id="tipo"
                    name="tipo"
                    defaultValue="porcentaje"
                    opciones={[
                      { valor: "porcentaje", etiqueta: "Porcentaje (%)", descripcion: "Ejemplo: 10% del total" },
                      { valor: "monto", etiqueta: "Monto fijo (S/)", descripcion: "Ejemplo: S/ 5 menos" },
                    ]}
                  />
                </Campo>
                <Campo label="Descuento" htmlFor="valor" ayuda="Porcentaje de 1 a 100, o monto en soles.">
                  <Input id="valor" name="valor" type="number" inputMode="decimal" min="0.01" step="0.01" required />
                </Campo>
                <Campo label="Compra mínima (opcional)" htmlFor="minimo" ayuda="Subtotal desde el que vale el cupón.">
                  <Input id="minimo" name="minimo" type="number" inputMode="decimal" min="0" step="0.01" />
                </Campo>
                <Campo label="Válido desde (opcional)" htmlFor="desde">
                  <Input id="desde" name="desde" type="date" />
                </Campo>
                <Campo label="Válido hasta (opcional)" htmlFor="hasta" ayuda="Vacío = sin fecha de fin.">
                  <Input id="hasta" name="hasta" type="date" />
                </Campo>
                <Campo label="Usos máximos (opcional)" htmlFor="maxUsos" ayuda="Pedidos que pueden usarlo en total. Vacío = sin límite.">
                  <Input id="maxUsos" name="maxUsos" type="number" inputMode="numeric" min="1" step="1" />
                </Campo>
              </div>
              <Interruptor name="activo" defaultChecked descripcion="Si lo apagas, el cupón se guarda pero nadie puede usarlo.">
                Activo
              </Interruptor>
            </Formulario>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
