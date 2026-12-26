import { getCountryConfig } from "@/lib/countries";
import { asc, desc, eq } from "drizzle-orm";
import { conTienda, db, schema } from "@/db";
import { requireMiembro, suscripcionVigente } from "@/lib/acceso";
import { formatoFecha, formatoMoneda } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Selector } from "@/components/ui/selector";
import { CampoArchivo } from "@/components/campo-archivo";
import { Campo } from "@/components/campo";
import { Formulario } from "@/components/formulario";
import { enviarPagoYape } from "../acciones";

const etiquetaEstado = {
  pendiente: { texto: "En revisión", variante: "warning" },
  aprobado: { texto: "Aprobado", variante: "success" },
  rechazado: { texto: "Rechazado", variante: "destructive" },
} as const;

export default async function Suscripcion({ params }: PageProps<"/panel/[slug]/suscripcion">) {
  const { slug } = await params;
  const { tienda } = await requireMiembro(slug, ["dueno"]);
  // Planes (plataforma) y pagos (por tienda) no dependen entre sí: en paralelo.
  const [planes, pagos] = await Promise.all([
    db().select().from(schema.planes).where(eq(schema.planes.activo, true)).orderBy(asc(schema.planes.orden)),
    conTienda(tienda.id, (tx) => tx.select().from(schema.pagosSuscripcion).orderBy(desc(schema.pagosSuscripcion.createdAt)).limit(20)),
  ]);
  const planActual = planes.find((p) => p.id === tienda.planId);
  const vigente = suscripcionVigente(tienda);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Suscripción</h1>

      <Card>
        <CardHeader>
          <CardDescription>Plan actual</CardDescription>
          <CardTitle className="flex items-center gap-2">
            {planActual?.nombre ?? "Sin plan"}
            {tienda.estado === "prueba" && <Badge variant="secondary">Prueba gratis</Badge>}
            {vigente ? <Badge variant="success">Vigente</Badge> : <Badge variant="destructive">Vencido</Badge>}
          </CardTitle>
          <CardDescription>
            {vigente ? "Vence" : "Venció"} el {formatoFecha(tienda.planVenceEn, getCountryConfig(tienda.pais).timeZone)}
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        {planes.map((p) => (
          <Card key={p.id} className={p.id === tienda.planId ? "border-primary" : undefined}>
            <CardHeader>
              <CardTitle>{p.nombre}</CardTitle>
              <CardDescription>
                <span className="text-foreground text-2xl font-semibold">{formatoMoneda(p.precioMensual)}</span> / mes
              </CardDescription>
            </CardHeader>
            <CardContent className="text-muted-foreground text-sm">
              <p>{p.maxProductos == null ? "Productos ilimitados" : `Hasta ${p.maxProductos} productos`}</p>
              <p>{p.maxEmpleados == null ? "Empleados ilimitados" : `${p.maxEmpleados} empleado(s)`}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pagar con Yape</CardTitle>
          <CardDescription>
            Yapea el monto al <strong className="text-foreground">{process.env.YAPE_NUMERO}</strong> ({process.env.YAPE_TITULAR}) y sube la
            captura aquí. Activamos tu plan apenas verifiquemos el pago.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Formulario action={enviarPagoYape.bind(null, slug)} boton="Enviar comprobante" enviando="Enviando comprobante…">
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo label="Plan" htmlFor="plan">
                <Selector
                  id="plan"
                  name="plan"
                  defaultValue={tienda.planId ?? "basico"}
                  opciones={planes.map((p) => ({
                    valor: p.id,
                    etiqueta: `${p.nombre} · ${formatoMoneda(p.precioMensual)}/mes`,
                    descripcion: p.maxProductos == null ? "Productos ilimitados" : `Hasta ${p.maxProductos} productos`,
                  }))}
                />
              </Campo>
              <Campo label="Meses" htmlFor="meses">
                <Selector
                  id="meses"
                  name="meses"
                  defaultValue="1"
                  opciones={[1, 3, 6, 12].map((m) => ({ valor: String(m), etiqueta: `${m} ${m === 1 ? "mes" : "meses"}` }))}
                />
              </Campo>
            </div>
            <Campo label="Número de operación" htmlFor="numeroOperacion" ayuda="Aparece en el detalle del Yape.">
              <Input id="numeroOperacion" name="numeroOperacion" inputMode="numeric" />
            </Campo>
            <Campo label="Captura del Yape" htmlFor="comprobante">
              <CampoArchivo id="comprobante" name="comprobante" accept="image/jpeg,image/png,image/webp" texto="Elegir captura del Yape" />
            </Campo>
          </Formulario>
        </CardContent>
      </Card>

      {pagos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Tus pagos</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y text-sm">
              {pagos.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>
                    {formatoFecha(p.createdAt, getCountryConfig(tienda.pais).timeZone)} · {planes.find((x) => x.id === p.planId)?.nombre} × {p.meses} ·{" "}
                    {formatoMoneda(p.monto)}
                  </span>
                  <span className="flex items-center gap-2">
                    {p.notaAdmin && <span className="text-muted-foreground text-xs">{p.notaAdmin}</span>}
                    <Badge variant={etiquetaEstado[p.estado].variante}>{etiquetaEstado[p.estado].texto}</Badge>
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
