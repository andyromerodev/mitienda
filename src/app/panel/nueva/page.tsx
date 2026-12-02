import type { Metadata } from "next";
import { requireUsuario } from "@/lib/acceso";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Campo } from "@/components/campo";
import { Formulario } from "@/components/formulario";
import { RUBROS } from "@/lib/utils";
import { crearTienda } from "../acciones";

export const metadata: Metadata = { title: "Nueva tienda" };

export default async function NuevaTienda() {
  await requireUsuario();
  const raiz = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "mitienda.pe";
  return (
    <main className="mx-auto w-full max-w-lg p-4">
      <Card>
        <CardHeader>
          <CardTitle>Crea tu tienda</CardTitle>
          <CardDescription>Tienes 14 días de prueba con el plan Básico. Luego pagas por Yape.</CardDescription>
        </CardHeader>
        <CardContent>
          <Formulario action={crearTienda} boton="Crear tienda" enviando="Creando tienda…">
            <Campo label="Nombre del negocio" htmlFor="nombre">
              <Input id="nombre" name="nombre" required placeholder="Repuestos El Rápido" />
            </Campo>
            <Campo label="Dirección web" htmlFor="slug" ayuda={`Tu tienda quedará en <dirección>.${raiz}. Si lo dejas vacío usamos el nombre.`}>
              <Input id="slug" name="slug" placeholder="repuestos-el-rapido" pattern="[a-z0-9\-]+" />
            </Campo>
            <Campo label="Rubro" htmlFor="rubro">
              <NativeSelect id="rubro" name="rubro" defaultValue="otro">
                {Object.entries(RUBROS).map(([id, r]) => (
                  <option key={id} value={id}>
                    {r.nombre}
                  </option>
                ))}
              </NativeSelect>
            </Campo>
            <Campo label="WhatsApp para pedidos" htmlFor="whatsapp" ayuda="Con código de país, ej. 51987654321">
              <Input id="whatsapp" name="whatsapp" inputMode="tel" />
            </Campo>
          </Formulario>
        </CardContent>
      </Card>
    </main>
  );
}
