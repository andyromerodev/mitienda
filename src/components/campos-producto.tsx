import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Campo } from "@/components/campo";
import { CampoCategoria } from "@/components/campo-categoria";
import { Interruptor } from "@/components/ui/interruptor";
import { RUBROS, type Rubro, atributosATexto } from "@/lib/utils";

type Props = {
  rubro: string;
  categorias: { id: string; nombre: string }[];
  valores?: {
    nombre?: string;
    descripcion?: string | null;
    marca?: string | null;
    categoria?: string | null;
    atributos?: Record<string, string>;
    publicado?: boolean;
  };
};

export function CamposProducto({ rubro, categorias, valores = {} }: Props) {
  const ejemplo = RUBROS[(rubro as Rubro) in RUBROS ? (rubro as Rubro) : "otro"].atributos;
  return (
    <>
      <Campo label="Nombre" htmlFor="nombre">
        <Input id="nombre" name="nombre" required defaultValue={valores.nombre} />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo label="Marca" htmlFor="marca">
          <Input id="marca" name="marca" defaultValue={valores.marca ?? ""} />
        </Campo>
        <Campo label="Categoría" htmlFor="categoria" ayuda="Escribe una nueva o elige una existente.">
          <CampoCategoria id="categoria" name="categoria" categorias={categorias.map((c) => c.nombre)} defaultValue={valores.categoria ?? ""} />
        </Campo>
      </div>
      <Campo label="Descripción" htmlFor="descripcion">
        <Textarea id="descripcion" name="descripcion" rows={4} defaultValue={valores.descripcion ?? ""} />
      </Campo>
      <Campo label="Atributos" htmlFor="atributos" ayuda="Uno por línea, en formato clave: valor. Se muestran en la vitrina y se pueden buscar.">
        <Textarea
          id="atributos"
          name="atributos"
          rows={3}
          placeholder={ejemplo}
          defaultValue={atributosATexto(valores.atributos)}
          className="font-mono text-base md:text-xs"
        />
      </Campo>
      <Interruptor name="publicado" defaultChecked={valores.publicado ?? true} descripcion="Apágalo para ocultarlo mientras lo preparas.">
        Mostrar en la vitrina
      </Interruptor>
    </>
  );
}

export function CamposVariante({
  valores = {},
  conNombre = true,
}: {
  conNombre?: boolean;
  valores?: {
    nombre?: string;
    sku?: string | null;
    codigoBarras?: string | null;
    precio?: string;
    costo?: string | null;
    stockMinimo?: number;
    atributos?: Record<string, string>;
  };
}) {
  return (
    <>
      {conNombre && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Nombre de la variante" ayuda="Ej. Talla M, 1 L, Delantera">
            <Input name="nombreVariante" defaultValue={valores.nombre ?? ""} placeholder="Única" />
          </Campo>
          <Campo label="Atributos de la variante" ayuda="talla: M">
            <Textarea name="atributosVariante" rows={1} defaultValue={atributosATexto(valores.atributos)} className="font-mono text-base md:text-xs" />
          </Campo>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-4">
        <Campo label="Precio de venta">
          <Input name="precio" type="number" inputMode="decimal" step="0.01" min="0" required defaultValue={valores.precio} />
        </Campo>
        <Campo label="Costo">
          <Input name="costo" type="number" inputMode="decimal" step="0.01" min="0" defaultValue={valores.costo ?? ""} />
        </Campo>
        <Campo label="SKU / código">
          <Input name="sku" defaultValue={valores.sku ?? ""} />
        </Campo>
        <Campo label="Stock mínimo" ayuda="Te avisamos al llegar aquí">
          <Input name="stockMinimo" type="number" inputMode="numeric" min="0" step="1" defaultValue={valores.stockMinimo ?? 0} />
        </Campo>
      </div>
      <Campo label="Código de barras">
        <Input name="codigoBarras" defaultValue={valores.codigoBarras ?? ""} inputMode="numeric" />
      </Campo>
    </>
  );
}
