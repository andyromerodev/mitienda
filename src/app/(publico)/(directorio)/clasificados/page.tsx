import type { Metadata } from "next";
import Link from "next/link";
import { Package, Store } from "lucide-react";
import { getCountryConfig } from "@/lib/countries";
import { buscarProductos, buscarTiendas, contarPorRubro, leerFiltros } from "@/lib/directorio";
import { locationName } from "@/lib/locations";
import { cn, nombreRubro } from "@/lib/utils";
import { FiltroDisponibilidad } from "@/components/directorio/filtro-disponibilidad";
import {
  BarraFiltros,
  ChipsRubro,
  Paginacion,
  SinResultados,
  TarjetaProducto,
  TarjetaTienda,
  enlace,
  hayFiltros,
} from "@/components/directorio/piezas";

const RUTA = "/clasificados";

export async function generateMetadata({ searchParams }: PageProps<"/clasificados">): Promise<Metadata> {
  const f = leerFiltros(await searchParams);
  const lugar = locationName(f.pais, f.dist ?? f.prov ?? f.dep) ?? (f.pais ? getCountryConfig(f.pais).name : null);
  const que = f.rubro ? nombreRubro(f.rubro) : "Tiendas y productos";
  return {
    title: `Clasificados: ${que}${lugar ? ` en ${lugar}` : ""}`,
    description: "Encuentra tiendas y productos por rubro, país y región. Pide directo por WhatsApp.",
  };
}

export default async function Clasificados({ searchParams }: PageProps<"/clasificados">) {
  const params = await searchParams;
  const f = leerFiltros(params);
  const vista = params.vista === "productos" ? "productos" : "tiendas";
  const extra = vista === "productos" ? { vista } : {};

  const [conteos, resultado] = await Promise.all([
    contarPorRubro(f),
    vista === "productos" ? buscarProductos(f) : buscarTiendas(f),
  ]);
  const lugar = locationName(f.pais, f.dist ?? f.prov ?? f.dep) ?? (f.pais ? getCountryConfig(f.pais).name : null);
  const totalTiendas = Object.values(conteos).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Clasificados</h1>
        <p className="text-muted-foreground text-sm sm:text-base">
          {totalTiendas} {totalTiendas === 1 ? "tienda" : "tiendas"} {lugar ? `en ${lugar}` : "disponibles"}. Elige un rubro o tu zona y pide
          directo por WhatsApp.
        </p>
      </div>

      <BarraFiltros
        ruta={RUTA}
        f={f}
        extra={extra}
        placeholder={vista === "productos" ? "Buscar productos, marcas o tiendas…" : "Buscar tiendas…"}
      />
      <FiltroDisponibilidad lat={f.lat} lng={f.lng} km={f.km} stock={f.stock} />
      <ChipsRubro ruta={RUTA} f={f} conteos={conteos} extra={extra} />

      <div className="flex items-center justify-between gap-2 border-b">
        <div className="flex gap-4" role="tablist">
          <Pestana href={enlace(RUTA, f, {}, {})} activa={vista === "tiendas"} icono={<Store className="size-4" />}>
            Tiendas
          </Pestana>
          <Pestana href={enlace(RUTA, f, {}, { vista: "productos" })} activa={vista === "productos"} icono={<Package className="size-4" />}>
            Productos
          </Pestana>
        </div>
      </div>

      {resultado.lista.length === 0 ? (
        <SinResultados
          texto={
            hayFiltros(f)
              ? "No encontramos resultados con estos filtros. Prueba con otra zona o rubro."
              : "Todavía no hay tiendas en el directorio. ¡Sé la primera!"
          }
          limpiar={hayFiltros(f) ? enlace(RUTA, { pag: 1 }, {}, extra) : undefined}
        />
      ) : vista === "productos" ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
          {(resultado as Awaited<ReturnType<typeof buscarProductos>>).lista.map((p) => (
            <TarjetaProducto key={p.id} p={p} />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(resultado as Awaited<ReturnType<typeof buscarTiendas>>).lista.map((t) => (
            <TarjetaTienda key={t.slug} t={t} />
          ))}
        </div>
      )}

      <Paginacion ruta={RUTA} f={f} hayMas={resultado.hayMas} extra={extra} />
    </div>
  );
}

function Pestana({ href, activa, icono, children }: { href: string; activa: boolean; icono: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      role="tab"
      aria-selected={activa}
      className={cn(
        "-mb-px inline-flex h-10 items-center gap-1.5 border-b-2 text-sm font-medium transition-colors",
        activa ? "border-foreground" : "text-muted-foreground hover:text-foreground border-transparent",
      )}
    >
      {icono}
      {children}
    </Link>
  );
}
