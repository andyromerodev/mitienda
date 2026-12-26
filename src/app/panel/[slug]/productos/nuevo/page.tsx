import { getCountryConfig } from "@/lib/countries";
import type { Metadata } from "next";
import { conTienda } from "@/db";
import { rolesForCatalogWrites } from "@/features/store-membership/domain/write-permissions";
import { requireMiembro } from "@/lib/acceso";
import { listarCategorias } from "@/lib/consultas";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Campo } from "@/components/campo";
import { CampoFotos } from "@/components/campo-fotos";
import { CamposProducto, CamposVariante } from "@/components/campos-producto";
import { Formulario } from "@/components/formulario";
import { crearProducto } from "../acciones";

export const metadata: Metadata = { title: "Nuevo producto" };

export default async function NuevoProducto({ params }: PageProps<"/panel/[slug]/productos/nuevo">) {
  const { slug } = await params;
  const { tienda } = await requireMiembro(slug, rolesForCatalogWrites());
  const categorias = await conTienda(tienda.id, listarCategorias);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Nuevo producto</CardTitle>
      </CardHeader>
      <CardContent>
        <Formulario action={crearProducto.bind(null, slug)} boton="Crear producto" enviando="Creando producto…">
          <CamposProducto timeZone={getCountryConfig(tienda.pais).timeZone} rubro={tienda.rubro} categorias={categorias} />
          <hr />
          <p className="text-muted-foreground text-sm">
            Precio y stock. Si el producto tiene tallas, colores o medidas, después de crearlo agregas más variantes.
          </p>
          <CamposVariante conNombre={false} />
          <Campo label="Stock inicial" ayuda="Se registra como una entrada de inventario.">
            <Input name="stockInicial" type="number" min="0" step="1" defaultValue={0} className="max-w-40" />
          </Campo>
          <Campo label="Fotos" ayuda="JPG, PNG o WEBP, hasta 5 MB cada una.">
            <CampoFotos />
          </Campo>
        </Formulario>
      </CardContent>
    </Card>
  );
}
