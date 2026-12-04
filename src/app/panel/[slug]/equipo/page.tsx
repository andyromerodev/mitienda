import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireMiembro } from "@/lib/acceso";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Selector } from "@/components/ui/selector";
import { Campo } from "@/components/campo";
import { Formulario } from "@/components/formulario";
import { agregarEmpleado, quitarMiembro } from "../acciones";

export default async function Equipo({ params }: PageProps<"/panel/[slug]/equipo">) {
  const { slug } = await params;
  const { tienda, usuario } = await requireMiembro(slug, ["dueno"]);
  const miembros = await db()
    .select({ id: schema.user.id, nombre: schema.user.name, email: schema.user.email, rol: schema.miembros.rol })
    .from(schema.miembros)
    .innerJoin(schema.user, eq(schema.user.id, schema.miembros.usuarioId))
    .where(eq(schema.miembros.tiendaId, tienda.id))
    .orderBy(schema.miembros.createdAt);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Equipo</h1>
      <Card>
        <CardHeader>
          <CardTitle>Miembros</CardTitle>
          <CardDescription>
            Los empleados pueden ver y editar productos y registrar movimientos de stock. Solo los dueños borran productos y
            manejan equipo, suscripción y ajustes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {miembros.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="font-medium">{m.nombre}</p>
                  <p className="text-muted-foreground text-xs">{m.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={m.rol === "dueno" ? "default" : "secondary"}>{m.rol === "dueno" ? "Dueño" : "Empleado"}</Badge>
                  {m.id !== usuario.id && (
                    <Formulario
                      action={quitarMiembro.bind(null, slug, m.id)}
                      boton="Quitar"
                      variante="ghost"
                      confirmar={`¿Quitar a ${m.nombre} de la tienda?`}
                      detalleConfirmar="Dejará de ver el panel de esta tienda. Puedes volver a agregarla cuando quieras."
                      className="space-y-0 md:[&_button]:h-8"
                    >
                      {null}
                    </Formulario>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Agregar persona</CardTitle>
          <CardDescription>La persona debe crear su cuenta primero en /registro con su correo.</CardDescription>
        </CardHeader>
        <CardContent>
          <Formulario action={agregarEmpleado.bind(null, slug)} boton="Agregar">
            <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
              <Campo label="Correo" htmlFor="email">
                <Input id="email" name="email" type="email" required />
              </Campo>
              <Campo label="Rol" htmlFor="rol">
                <Selector
                  id="rol"
                  name="rol"
                  defaultValue="empleado"
                  opciones={[
                    { valor: "empleado", etiqueta: "Empleado", descripcion: "Vende y registra stock" },
                    { valor: "dueno", etiqueta: "Dueño", descripcion: "Acceso total, incluye pagos y equipo" },
                  ]}
                />
              </Campo>
            </div>
          </Formulario>
        </CardContent>
      </Card>
    </div>
  );
}
