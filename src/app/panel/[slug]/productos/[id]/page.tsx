import { getCountryConfig } from "@/lib/countries";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronDown, ExternalLink, Plus } from "lucide-react";
import { conTienda } from "@/db";
import { rolesForCatalogWrites } from "@/features/store-membership/domain/write-permissions";
import { requireMiembro } from "@/lib/acceso";
import { listarCategorias, obtenerProducto } from "@/lib/consultas";
import { urlTienda } from "@/lib/dominio";
import { formatoMoneda } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CampoFotos } from "@/components/campo-fotos";
import { CamposProducto, CamposVariante } from "@/components/campos-producto";
import { Formulario } from "@/components/formulario";
import { Interruptor } from "@/components/ui/interruptor";
import { FormularioMovimiento } from "@/components/formulario-movimiento";
import { registrarMovimiento } from "../../inventario/acciones";
import { actualizarProducto, borrarImagen, eliminarProducto, guardarVariante, subirImagenes } from "../acciones";

export default async function EditarProducto({ params }: PageProps<"/panel/[slug]/productos/[id]">) {
  const { slug, id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { tienda, rol } = await requireMiembro(slug, rolesForCatalogWrites());
  const [producto, categorias] = await conTienda(tienda.id, (tx) => Promise.all([obtenerProducto(tx, { id }), listarCategorias(tx)]));
  if (!producto) notFound();
  const moneda = tienda.moneda;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href={`/panel/${slug}/productos`} className="text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center gap-1 text-sm">
          <ArrowLeft className="size-4" /> Productos
        </Link>
        {producto.publicado && (
          <a
            href={`${urlTienda(tienda.slug)}/p/${producto.slug}`}
            target="_blank"
            rel="noreferrer"
            className="text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center gap-1 text-sm"
          >
            Ver en la vitrina <ExternalLink className="size-3" />
          </a>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{producto.nombre}</CardTitle>
        </CardHeader>
        <CardContent>
          <Formulario action={actualizarProducto.bind(null, slug, producto.id)}>
            <CamposProducto
              timeZone={getCountryConfig(tienda.pais).timeZone}
              rubro={tienda.rubro}
              categorias={categorias}
              valores={{ ...producto, categoria: producto.categoria }}
            />
          </Formulario>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Fotos</CardTitle>
          <CardDescription>La primera es la portada en la vitrina.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {producto.imagenes.length > 0 && (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {producto.imagenes.map((img) => (
                <div key={img.id} className="space-y-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt="" className="aspect-square w-full rounded-md border object-cover" />
                  <Formulario
                    action={borrarImagen.bind(null, slug, producto.id, img.id)}
                    boton="Quitar"
                    enviando="Quitando…"
                    variante="ghost"
                    confirmar="¿Quitar esta foto?"
                    detalleConfirmar="Dejará de verse en la vitrina."
                    className="space-y-1 [&_button]:w-full md:[&_button]:h-7 md:[&_button]:text-xs"
                  >
                    {null}
                  </Formulario>
                </div>
              ))}
            </div>
          )}
          <Formulario action={subirImagenes.bind(null, slug, producto.id)} boton="Subir fotos" enviando="Subiendo fotos…" variante="secondary">
            <CampoFotos required />
          </Formulario>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Variantes y stock</CardTitle>
          <CardDescription>Cada variante tiene su propio precio y stock (ej. tallas, medidas, presentaciones).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {producto.variantes.map((v) => (
            <div key={v.id} className="space-y-3 rounded-lg border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium">
                    {v.nombre} {!v.activa && <Badge variant="secondary">Inactiva</Badge>}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {formatoMoneda(v.precio, moneda)}
                    {v.precioOferta ? ` · Oferta ${formatoMoneda(v.precioOferta, moneda)}` : ""}
                    {v.sku ? ` · SKU ${v.sku}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-semibold tabular-nums">{v.stock}</p>
                  <p className="text-muted-foreground text-xs">
                    en stock {v.stock <= v.stockMinimo && <Badge variant="warning">Reponer</Badge>}
                  </p>
                </div>
              </div>
              <FormularioMovimiento action={registrarMovimiento.bind(null, slug, v.id)} />
              <details className="group">
                <summary className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 inline-flex cursor-pointer items-center gap-1 rounded-md text-sm outline-none select-none focus-visible:ring-[3px]">
                  <ChevronDown className="size-4 transition-transform group-open:rotate-180" /> Editar variante
                </summary>
                <div className="pt-3">
                  <Formulario action={guardarVariante.bind(null, slug, producto.id, v.id)}>
                    <CamposVariante valores={{ ...v, nombre: v.nombre }} />
                    <input type="hidden" name="activa" value="off" />
                    <Interruptor name="activa" defaultChecked={v.activa} descripcion="Si la apagas, no se muestra ni se vende.">
                      Variante activa
                    </Interruptor>
                  </Formulario>
                </div>
              </details>
            </div>
          ))}
          <details className="group rounded-lg border border-dashed p-4">
            <summary className="focus-visible:ring-ring/50 flex cursor-pointer items-center justify-between gap-2 rounded-md text-sm font-medium outline-none select-none focus-visible:ring-[3px]">
              <span className="inline-flex items-center gap-1.5">
                <Plus className="size-4" /> Agregar variante
              </span>
              <ChevronDown className="text-muted-foreground size-4 transition-transform group-open:rotate-180" />
            </summary>
            <div className="pt-3">
              <Formulario action={guardarVariante.bind(null, slug, producto.id, null)} boton="Agregar variante">
                <CamposVariante />
              </Formulario>
            </div>
          </details>
        </CardContent>
      </Card>

      {rol === "dueno" && (
        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle>Eliminar producto</CardTitle>
            <CardDescription>Se borran sus variantes, fotos y movimientos. Si ya tiene ventas, mejor ocúltalo.</CardDescription>
          </CardHeader>
          <CardContent>
            <Formulario
              action={eliminarProducto.bind(null, slug, producto.id)}
              boton="Eliminar producto"
              enviando="Eliminando…"
              variante="destructive"
              confirmar="¿Eliminar este producto?"
              detalleConfirmar="Se borran sus variantes, fotos y movimientos. No se puede deshacer."
            >
              {null}
            </Formulario>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

