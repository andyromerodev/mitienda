import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin, suscripcionVigente } from "@/lib/acceso";
import { urlTienda } from "@/lib/dominio";
import { formatoFecha, nombreRubro } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Formulario } from "@/components/formulario";
import { cambiarEstadoTienda } from "../acciones";

export default async function TiendasAdmin() {
  await requireAdmin();
  const tiendas = await db()
    .select({ tienda: schema.tiendas, plan: schema.planes.nombre })
    .from(schema.tiendas)
    .leftJoin(schema.planes, eq(schema.planes.id, schema.tiendas.planId))
    .orderBy(desc(schema.tiendas.createdAt))
    .limit(500);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Tiendas</h1>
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
                <a href={urlTienda(tienda.slug)} target="_blank" rel="noreferrer" className="font-medium hover:underline">
                  {tienda.nombre}
                </a>
                <p className="text-muted-foreground text-xs">{tienda.slug}</p>
              </TableCell>
              <TableCell>{nombreRubro(tienda.rubro)}</TableCell>
              <TableCell>{plan ?? "—"}</TableCell>
              <TableCell>
                <Badge variant={suscripcionVigente(tienda) ? "success" : "destructive"}>{tienda.estado}</Badge>
              </TableCell>
              <TableCell>{formatoFecha(tienda.planVenceEn)}</TableCell>
              <TableCell>
                <Formulario
                  action={cambiarEstadoTienda.bind(null, tienda.id, tienda.estado === "suspendida" ? "activa" : "suspendida")}
                  boton={tienda.estado === "suspendida" ? "Reactivar" : "Suspender"}
                  variante="ghost"
                  className="space-y-0 [&_button]:h-8"
                >
                  {null}
                </Formulario>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
