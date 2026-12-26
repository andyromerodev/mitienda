import { todayInTimeZone } from "@/lib/fechas";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Campo } from "@/components/campo";
import { CampoCategoria } from "@/components/campo-categoria";
import { Interruptor } from "@/components/ui/interruptor";
import { RUBROS, type Rubro, atributosATexto } from "@/lib/utils";

type Props = {
  timeZone: string;
  rubro: string;
  categorias: { id: string; nombre: string }[];
  valores?: {
    nombre?: string;
    descripcion?: string | null;
    marca?: string | null;
    categoria?: string | null;
    atributos?: Record<string, string>;
    publicado?: boolean;
    visibleEnBuscador?: boolean;
    mostrarPrecioPublico?: boolean;
    mostrarStockPublico?: boolean;
    promo?: string | null;
    ofertaHasta?: Date | null;
  };
};

/** yyyy-mm-dd in the store's time zone, for <input type="date">. */
function fechaInput(timeZone: string, fecha?: Date | null): string {
  return fecha ? todayInTimeZone(timeZone, fecha) : "";
}

export function CamposProducto({ rubro, categorias, timeZone, valores = {} }: Props) {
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
      <details className="group rounded-lg border p-3" open={!!(valores.promo || valores.ofertaHasta)}>
        <summary className="cursor-pointer text-sm font-medium select-none">Oferta o promoción (opcional)</summary>
        <div className="space-y-4 pt-3">
          <p className="text-muted-foreground text-xs">
            Pon un precio de oferta en la variante para aparecer en la sección Ofertas de MiTienda con el precio tachado.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo label="Etiqueta" htmlFor="promo" ayuda="Ej. 2x1, Liquidación, Black Friday">
              <Input id="promo" name="promo" maxLength={30} defaultValue={valores.promo ?? ""} />
            </Campo>
            <Campo label="Oferta válida hasta" htmlFor="ofertaHasta" ayuda="Vacío = hasta que quites el precio de oferta.">
              <Input id="ofertaHasta" name="ofertaHasta" type="date" defaultValue={fechaInput(timeZone, valores.ofertaHasta)} />
            </Campo>
          </div>
        </div>
      </details>
      <Interruptor name="publicado" defaultChecked={valores.publicado ?? true} descripcion="Apágalo para ocultarlo mientras lo preparas.">
        Mostrar en la vitrina
      </Interruptor>
      <div className="space-y-3 rounded-lg border p-3">
        <p className="text-sm font-medium">Visibilidad en el buscador público (Clasificados)</p>
        <Interruptor
          name="visibleEnBuscador"
          defaultChecked={valores.visibleEnBuscador ?? true}
          descripcion="Si lo apagas, el producto solo será visible dentro de tu tienda."
        >
          Aparecer en Clasificados
        </Interruptor>
        <Interruptor
          name="mostrarPrecioPublico"
          defaultChecked={valores.mostrarPrecioPublico ?? true}
          descripcion="Si lo apagas, el buscador mostrará «Consultar precio»."
        >
          Mostrar precio en el buscador
        </Interruptor>
        <Interruptor
          name="mostrarStockPublico"
          defaultChecked={valores.mostrarStockPublico ?? true}
          descripcion="Si lo apagas, no se mostrará disponibilidad ni «Agotado» en el buscador."
        >
          Mostrar disponibilidad de stock
        </Interruptor>
      </div>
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
    precioOferta?: string | null;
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
      <div className="grid gap-4 sm:grid-cols-3">
        <Campo label="Precio de venta">
          <Input name="precio" type="number" inputMode="decimal" step="0.01" min="0" required defaultValue={valores.precio} />
        </Campo>
        <Campo label="Precio de oferta" ayuda="Opcional. Menor al precio de venta.">
          <Input name="precioOferta" type="number" inputMode="decimal" step="0.01" min="0" defaultValue={valores.precioOferta ?? ""} />
        </Campo>
        <Campo label="Costo">
          <Input name="costo" type="number" inputMode="decimal" step="0.01" min="0" defaultValue={valores.costo ?? ""} />
        </Campo>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Campo label="SKU / código">
          <Input name="sku" defaultValue={valores.sku ?? ""} />
        </Campo>
        <Campo label="Stock mínimo" ayuda="Te avisamos al llegar aquí">
          <Input name="stockMinimo" type="number" inputMode="numeric" min="0" step="1" defaultValue={valores.stockMinimo ?? 0} />
        </Campo>
        <Campo label="Código de barras">
          <Input name="codigoBarras" defaultValue={valores.codigoBarras ?? ""} inputMode="numeric" />
        </Campo>
      </div>
    </>
  );
}
