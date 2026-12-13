import { requireMiembro } from "@/lib/acceso";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SelectorRubro } from "@/components/selector-rubro";
import { ConfiguracionRegional } from "@/components/configuracion-regional";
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
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo label="Latitud" htmlFor="lat" ayuda="Opcional. Junto con la longitud, permite el filtro por distancia.">
              <Input id="lat" name="lat" inputMode="decimal" defaultValue={tienda.lat ?? ""} placeholder="-12.046374" />
            </Campo>
            <Campo label="Longitud" htmlFor="lng">
              <Input id="lng" name="lng" inputMode="decimal" defaultValue={tienda.lng ?? ""} placeholder="-77.042793" />
            </Campo>
          </div>
          <ConfiguracionRegional
            paisInicial={tienda.pais}
            monedaInicial={tienda.moneda}
            departamento={tienda.departamento}
            provincia={tienda.provincia}
            distrito={tienda.distrito}
          />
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
