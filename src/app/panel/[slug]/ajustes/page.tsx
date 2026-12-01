import { requireMiembro } from "@/lib/acceso";
import { RUBROS } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Campo } from "@/components/campo";
import { Formulario } from "@/components/formulario";
import { guardarAjustes } from "../acciones";

export default async function Ajustes({ params }: PageProps<"/panel/[slug]/ajustes">) {
  const { slug } = await params;
  const { tienda } = await requireMiembro(slug, ["dueno"]);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Ajustes de la tienda</CardTitle>
      </CardHeader>
      <CardContent>
        <Formulario action={guardarAjustes.bind(null, slug)}>
          <Campo label="Nombre" htmlFor="nombre">
            <Input id="nombre" name="nombre" required defaultValue={tienda.nombre} />
          </Campo>
          <Campo label="Rubro" htmlFor="rubro">
            <NativeSelect id="rubro" name="rubro" defaultValue={tienda.rubro}>
              {Object.entries(RUBROS).map(([id, r]) => (
                <option key={id} value={id}>
                  {r.nombre}
                </option>
              ))}
            </NativeSelect>
          </Campo>
          <Campo label="Descripción" htmlFor="descripcion" ayuda="Aparece en la portada de tu vitrina.">
            <Textarea id="descripcion" name="descripcion" defaultValue={tienda.descripcion ?? ""} />
          </Campo>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo label="WhatsApp" htmlFor="whatsapp" ayuda="Con código de país: 51987654321">
              <Input id="whatsapp" name="whatsapp" inputMode="tel" defaultValue={tienda.whatsapp ?? ""} />
            </Campo>
            <Campo label="Dirección del local" htmlFor="direccion">
              <Input id="direccion" name="direccion" defaultValue={tienda.direccion ?? ""} />
            </Campo>
          </div>
          <p className="text-muted-foreground text-xs">La dirección web ({tienda.slug}) no se puede cambiar por ahora.</p>
        </Formulario>
      </CardContent>
    </Card>
  );
}
