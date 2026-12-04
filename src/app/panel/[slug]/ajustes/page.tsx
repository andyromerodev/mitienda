import { requireMiembro } from "@/lib/acceso";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SelectorRubro } from "@/components/selector-rubro";
import { SelectorRegion } from "@/components/selector-region";
import { Interruptor } from "@/components/ui/interruptor";
import { Textarea } from "@/components/ui/textarea";
import { Campo } from "@/components/campo";
import { Formulario } from "@/components/formulario";
import { ColorPicker } from "@/features/theme/ui/color-picker";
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
            <SelectorRubro id="rubro" name="rubro" defaultValue={tienda.rubro} />
          </Campo>
          <Campo label="Color de tu vitrina" ayuda="Se usa en los botones, las etiquetas y la barra de tu tienda.">
            <ColorPicker name="color" value={tienda.color} />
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
          <Campo label="Ubicación" ayuda="Así te encuentran en Clasificados y Ofertas por departamento, provincia y distrito.">
            <SelectorRegion
              valor={{ dep: tienda.departamento ?? undefined, prov: tienda.provincia ?? undefined, dist: tienda.distrito ?? undefined }}
              nombres={{ dep: "departamento", prov: "provincia", dist: "distrito" }}
            />
          </Campo>
          <Interruptor
            name="enDirectorio"
            defaultChecked={tienda.enDirectorio}
            descripcion="Tu tienda y tus productos publicados se muestran en el directorio público de MiTienda."
          >
            Aparecer en Clasificados y Ofertas
          </Interruptor>
          <p className="text-muted-foreground text-xs">La dirección web ({tienda.slug}) no se puede cambiar por ahora.</p>
        </Formulario>
      </CardContent>
    </Card>
  );
}
