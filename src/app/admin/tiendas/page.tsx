import Link from "next/link";
import { and, count, desc, eq } from "drizzle-orm";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { db, schema } from "@/db";
import { requireAdmin, suscripcionVigente } from "@/lib/acceso";
import { getCountryConfig } from "@/lib/countries";
import { urlTienda } from "@/lib/dominio";
import { shortLocationForCountry } from "@/lib/locations";
import { formatoFecha, nombreRubro } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Formulario } from "@/components/formulario";
import { aprobarTienda, cambiarEstadoTienda, rechazarTienda } from "../acciones";

export default async function TiendasAdmin({ searchParams }: PageProps<"/admin/tiendas">) {
  await requireAdmin();
  const { estado = "pendiente", aviso, tipo } = (await searchParams) as {
    estado?: "pendiente" | "todas";
    aviso?: string;
    tipo?: "aviso" | "exito";
  };
  const filtro = estado === "todas" ? "todas" : "pendiente";

  const [{ pendientesCount }] = await db()
    .select({ pendientesCount: count() })
    .from(schema.tiendas)
    .where(eq(schema.tiendas.estado, "pendiente"));

  if (filtro === "pendiente") {
    const pendientes = await db()
      .select({
        tienda: schema.tiendas,
        ownerEmail: schema.user.email,
      })
      .from(schema.tiendas)
      .leftJoin(
        schema.miembros,
        and(eq(schema.miembros.tiendaId, schema.tiendas.id), eq(schema.miembros.rol, "dueno")),
      )
      .leftJoin(schema.user, eq(schema.user.id, schema.miembros.usuarioId))
      .where(eq(schema.tiendas.estado, "pendiente"))
      .orderBy(desc(schema.tiendas.createdAt))
      .limit(200);

    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-semibold">Tiendas</h1>
          <nav className="flex gap-3 text-sm">
            <Link href="/admin/tiendas?estado=pendiente" className="font-semibold underline">
              Pendientes ({pendientesCount})
            </Link>
            <Link href="/admin/tiendas?estado=todas" className="text-muted-foreground hover:text-foreground">
              Todas
            </Link>
          </nav>
        </div>
        {aviso && (
          <p
            role="status"
            className={
              tipo === "aviso"
                ? "flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100"
                : "text-success flex items-center gap-1.5 rounded-lg border border-current/20 bg-emerald-50/50 px-3 py-2 text-sm dark:bg-emerald-950/30"
            }
          >
            {tipo === "aviso" ? (
              <AlertTriangle className="size-4 shrink-0" aria-hidden />
            ) : (
              <CheckCircle2 className="size-4 shrink-0" aria-hidden />
            )}{" "}
            {aviso}
          </p>
        )}
        {pendientes.length === 0 && <p className="text-muted-foreground text-sm">No hay solicitudes pendientes.</p>}
        <div className="grid gap-4 md:grid-cols-2">
          {pendientes.map(({ tienda, ownerEmail }) => {
            const country = getCountryConfig(tienda.pais);
            const region = shortLocationForCountry(tienda.pais, tienda);
            const ubicacion = region ? `${country.name} · ${region}` : country.name;

            return (
              <Card key={tienda.id}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between gap-2">
                    <span className="truncate">{tienda.nombre}</span>
                    <Badge variant="secondary">{tienda.slug}</Badge>
                  </CardTitle>
                  <CardDescription>
                    {nombreRubro(tienda.rubro)} · {ubicacion} · {formatoFecha(tienda.createdAt, getCountryConfig(tienda.pais).timeZone)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <p>
                    Correo: <strong>{ownerEmail ?? "—"}</strong>
                    <br />
                    WhatsApp: <strong>{tienda.whatsapp ?? "—"}</strong>
                  </p>
                  <div className="flex flex-wrap items-end gap-2">
                    <Formulario
                      action={aprobarTienda.bind(null, tienda.id)}
                      boton="Aprobar"
                      enviando="Aprobando…"
                      className="space-y-1"
                    >
                      {null}
                    </Formulario>
                    <Formulario
                      action={rechazarTienda.bind(null, tienda.id)}
                      boton="Rechazar"
                      enviando="Rechazando…"
                      variante="outline"
                      className="flex-1 space-y-1"
                    >
                      <Input name="motivo" required placeholder="Motivo del rechazo (requerido)" />
                    </Formulario>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  const tiendas = await db()
    .select({ tienda: schema.tiendas, plan: schema.planes.nombre })
    .from(schema.tiendas)
    .leftJoin(schema.planes, eq(schema.planes.id, schema.tiendas.planId))
    .orderBy(desc(schema.tiendas.createdAt))
    .limit(500);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <h1 className="text-2xl font-semibold">Tiendas</h1>
        <nav className="flex gap-3 text-sm">
          <Link href="/admin/tiendas?estado=pendiente" className="text-muted-foreground hover:text-foreground">
            Pendientes ({pendientesCount})
          </Link>
          <Link href="/admin/tiendas?estado=todas" className="font-semibold underline">
            Todas
          </Link>
        </nav>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tienda</TableHead>
            <TableHead>Rubro</TableHead>
            <TableHead>Plan</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>Vence</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {tiendas.map(({ tienda, plan }) => (
            <TableRow key={tienda.id}>
              <TableCell>
                {tienda.estado === "pendiente" ? (
                  <>
                    <span className="font-medium">{tienda.nombre}</span>
                    <p className="text-muted-foreground text-xs">{tienda.slug}</p>
                  </>
                ) : (
                  <>
                    <a href={urlTienda(tienda.slug)} target="_blank" rel="noreferrer" className="font-medium hover:underline">
                      {tienda.nombre}
                    </a>
                    <p className="text-muted-foreground text-xs">{tienda.slug}</p>
                  </>
                )}
              </TableCell>
              <TableCell>{nombreRubro(tienda.rubro)}</TableCell>
              <TableCell>{plan ?? "—"}</TableCell>
              <TableCell>
                <Badge variant={suscripcionVigente(tienda) ? "success" : tienda.estado === "pendiente" ? "secondary" : "destructive"}>
                  {tienda.estado}
                </Badge>
              </TableCell>
              <TableCell>{formatoFecha(tienda.planVenceEn, getCountryConfig(tienda.pais).timeZone)}</TableCell>
              <TableCell>
                {tienda.estado === "pendiente" ? (
                  <Link href="/admin/tiendas?estado=pendiente" className="text-muted-foreground hover:text-foreground text-xs underline">
                    Revisar
                  </Link>
                ) : (
                  <Formulario
                    action={cambiarEstadoTienda.bind(null, tienda.id, tienda.estado === "suspendida" ? "activa" : "suspendida")}
                    boton={tienda.estado === "suspendida" ? "Reactivar" : "Suspender"}
                    variante="ghost"
                    className="space-y-0 [&_button]:h-8"
                  >
                    {null}
                  </Formulario>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
