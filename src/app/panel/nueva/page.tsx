import type { Metadata } from "next";
import { requireUsuario } from "@/lib/acceso";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SelectorRubro } from "@/components/selector-rubro";
import { ConfiguracionRegional } from "@/components/configuracion-regional";
import { Campo } from "@/components/campo";
import { Formulario } from "@/components/formulario";
import { TurnstileWidget } from "@/components/turnstile";
import { direccionTienda } from "@/lib/dominio";
import { DIAS_PRUEBA, LIMITES_PRUEBA } from "@/lib/limites";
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
          <CardDescription>
            Revisaremos tu solicitud y te avisaremos por correo. Al aprobarla tendrás {DIAS_PRUEBA} días de prueba gratis, con hasta {LIMITES_PRUEBA.productos} productos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Formulario action={crearTienda} boton="Enviar solicitud" enviando="Enviando solicitud…">
            <Campo label="Nombre del negocio" htmlFor="nombre">
              <Input id="nombre" name="nombre" required placeholder="Repuestos El Rápido" />
            </Campo>
            <Campo label="Dirección web" htmlFor="slug" ayuda={`Tu tienda quedará en ${direccionTienda("<dirección>", raiz)}. Si lo dejas vacío usamos el nombre.`}>
              <Input id="slug" name="slug" placeholder="repuestos-el-rapido" pattern="[a-z0-9\-]+" title="Usa solo minúsculas, números y guiones" />
            </Campo>
            <Campo label="Rubro" htmlFor="rubro">
              <SelectorRubro id="rubro" name="rubro" defaultValue="otro" />
            </Campo>
            <ConfiguracionRegional />
            <Campo label="WhatsApp para pedidos" htmlFor="whatsapp" ayuda="Con código de país, ej. 51987654321 o 5351234567">
              <Input id="whatsapp" name="whatsapp" inputMode="tel" />
            </Campo>
            <TurnstileWidget />
          </Formulario>
        </CardContent>
      </Card>
    </main>
  );
}
