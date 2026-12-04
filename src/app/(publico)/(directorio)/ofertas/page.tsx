import type { Metadata } from "next";
import { buscarProductos, leerFiltros } from "@/lib/directorio";
import { nombreLugar } from "@/lib/ubigeo";
import { nombreRubro } from "@/lib/utils";
import { BarraFiltros, ChipsRubro, Paginacion, SinResultados, TarjetaProducto, enlace, hayFiltros } from "@/components/directorio/piezas";

const RUTA = "/ofertas";

export async function generateMetadata({ searchParams }: PageProps<"/ofertas">): Promise<Metadata> {
  const f = leerFiltros(await searchParams);
  const lugar = nombreLugar(f.dist ?? f.prov ?? f.dep);
  return {
    title: `Ofertas y promos${f.rubro ? ` de ${nombreRubro(f.rubro)}` : ""}${lugar ? ` en ${lugar}` : ""}`,
    description: "Descuentos y promociones de tiendas de todo el Perú, ordenados por mayor descuento.",
  };
}

export default async function Ofertas({ searchParams }: PageProps<"/ofertas">) {
  const f = leerFiltros(await searchParams);
  const { lista, hayMas } = await buscarProductos(f, true);
  const lugar = nombreLugar(f.dist ?? f.prov ?? f.dep);

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Ofertas y promos</h1>
        <p className="text-muted-foreground text-sm sm:text-base">
          Los mejores descuentos de las tiendas {lugar ? `de ${lugar}` : "de todo el Perú"}, del mayor al menor.
        </p>
      </div>

      <BarraFiltros ruta={RUTA} f={f} placeholder="Buscar ofertas…" />
      <ChipsRubro ruta={RUTA} f={f} />

      {lista.length === 0 ? (
        <SinResultados
          texto={hayFiltros(f) ? "No hay ofertas con estos filtros por ahora. Prueba con otra zona o rubro." : "Todavía no hay ofertas publicadas. ¡Vuelve pronto!"}
          limpiar={hayFiltros(f) ? enlace(RUTA, { pag: 1 }) : undefined}
        />
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
          {lista.map((p) => (
            <TarjetaProducto key={p.id} p={p} />
          ))}
        </div>
      )}

      <Paginacion ruta={RUTA} f={f} hayMas={hayMas} />
    </div>
  );
}
