import { getCountryConfig } from "@/lib/countries";
import Form from "next/form";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ImageOff, MapPin, Search, Store, Tag } from "lucide-react";
import type { Filtros, ProductoDirectorio, TiendaDirectorio } from "@/lib/directorio";
import { urlTienda } from "@/lib/dominio";
import { shortLocationForCountry } from "@/lib/locations";
import { RUBROS, type Rubro, cn, formatoFecha, formatoMoneda, nombreRubro } from "@/lib/utils";
import { IconoRubro } from "@/components/directorio/iconos-rubro";
import { FiltroRegion } from "@/components/directorio/filtro-region";
import { Input } from "@/components/ui/input";

type Extra = Record<string, string | undefined>;

/** URL con los filtros actuales más los cambios; cualquier cambio vuelve a la página 1. */
export function enlace(ruta: string, f: Filtros, cambios: Partial<Record<keyof Filtros | "vista", string | number | undefined>> = {}, extra: Extra = {}) {
  const base: Record<string, string | number | undefined> = {
    ...extra,
    pais: f.pais,
    q: f.q,
    rubro: f.rubro,
    dep: f.dep,
    prov: f.prov,
    dist: f.dist,
    lat: f.lat,
    lng: f.lng,
    km: f.km,
    stock: f.stock ? "1" : undefined,
  };
  const todo = { ...base, ...cambios };
  if (!("pag" in cambios)) delete todo.pag;
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(todo)) if (v != null && v !== "" && !(k === "pag" && v === 1)) p.set(k, String(v));
  const qs = p.toString();
  return qs ? `${ruta}?${qs}` : ruta;
}

/* Buscador + región ------------------------------------------------------- */

export function BarraFiltros({ ruta, f, placeholder, extra = {} }: { ruta: string; f: Filtros; placeholder: string; extra?: Extra }) {
  return (
    <div className="space-y-2">
      <Form action={ruta} className="relative">
        {Object.entries({ ...extra, pais: f.pais, rubro: f.rubro, dep: f.dep, prov: f.prov, dist: f.dist, lat: f.lat, lng: f.lng, km: f.km, stock: f.stock ? "1" : undefined }).map(([k, v]) =>
          v ? <input key={k} type="hidden" name={k} value={v} /> : null,
        )}
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <Input name="q" type="search" defaultValue={f.q} placeholder={placeholder} className="h-11 pl-9 text-base" aria-label="Buscar" />
      </Form>
      <FiltroRegion pais={f.pais} dep={f.dep} prov={f.prov} dist={f.dist} />
    </div>
  );
}

/* Chips de rubro ------------------------------------------------------------ */

export function ChipsRubro({ ruta, f, conteos, extra = {} }: { ruta: string; f: Filtros; conteos?: Record<string, number>; extra?: Extra }) {
  const rubros = (Object.keys(RUBROS) as Rubro[]).filter((r) => !conteos || conteos[r] || f.rubro === r);
  return (
    <nav aria-label="Rubros" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
      <div className="flex w-max gap-2 pb-1">
        <Chip href={enlace(ruta, f, { rubro: undefined }, extra)} activo={!f.rubro}>
          Todos
        </Chip>
        {rubros.map((r) => {
          return (
            <Chip key={r} href={enlace(ruta, f, { rubro: r }, extra)} activo={f.rubro === r}>
              <IconoRubro rubro={r} className="size-4" />
              {RUBROS[r].nombre}
              {conteos?.[r] ? <span className="opacity-60 tabular-nums">{conteos[r]}</span> : null}
            </Chip>
          );
        })}
      </div>
    </nav>
  );
}

function Chip({ href, activo, children }: { href: string; activo: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={activo ? "page" : undefined}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm whitespace-nowrap transition-colors",
        activo ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-muted",
      )}
    >
      {children}
    </Link>
  );
}

/* Tarjetas --------------------------------------------------------------- */

export function TarjetaProducto({ p }: { p: ProductoDirectorio }) {
  const ubicacion = shortLocationForCountry(p.pais, p);
  const variasPrecios = p.precio_min !== p.precio_max;
  return (
    <a href={`${urlTienda(p.tienda_slug)}/p/${p.slug}`} className="group flex flex-col gap-2">
      <div className="bg-muted relative aspect-square overflow-hidden rounded-xl">
        {p.imagen ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.imagen} alt={p.nombre} loading="lazy" className="size-full object-cover transition-transform duration-300 group-hover:scale-105" />
        ) : (
          <div className="flex size-full items-center justify-center">
            <ImageOff className="text-muted-foreground size-8" />
          </div>
        )}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {p.descuento != null && p.descuento > 0 && (
            <span className="rounded-md bg-red-600 px-1.5 py-0.5 text-xs font-semibold text-white tabular-nums">-{p.descuento}%</span>
          )}
          {p.promo && p.oferta != null && (
            <span className="rounded-md bg-amber-400 px-1.5 py-0.5 text-xs font-semibold text-black">{p.promo}</span>
          )}
        </div>
        {p.mostrar_stock_publico && p.stock != null && p.stock <= 0 && (
          <span className="bg-background/90 absolute right-2 bottom-2 rounded-md px-1.5 py-0.5 text-xs font-medium">Agotado</span>
        )}
      </div>
      <div className="min-w-0 space-y-0.5">
        <p className="line-clamp-2 text-sm leading-snug font-medium">{p.nombre}</p>
        {!p.mostrar_precio_publico ? (
          <p className="text-muted-foreground text-xs font-medium">Consultar precio</p>
        ) : p.oferta != null ? (
          <p className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="font-semibold text-red-600 dark:text-red-400">{formatoMoneda(p.oferta, p.moneda)}</span>
            {p.antes && <span className="text-muted-foreground text-xs line-through">{formatoMoneda(p.antes, p.moneda)}</span>}
          </p>
        ) : (
          p.precio_min != null && (
            <p className="text-sm font-semibold">
              {variasPrecios && <span className="text-muted-foreground text-xs font-normal">desde </span>}
              {formatoMoneda(p.precio_min, p.moneda)}
            </p>
          )
        )}
        <p className="text-muted-foreground flex items-center gap-1 truncate text-xs">
          <Store className="size-3 shrink-0" />
          <span className="truncate">{p.tienda_nombre}</span>
        </p>
        {ubicacion && (
          <p className="text-muted-foreground flex items-center gap-1 truncate text-xs">
            <MapPin className="size-3 shrink-0" />
            <span className="truncate">{ubicacion}</span>
          </p>
        )}
        {p.oferta != null && p.oferta_hasta && (
          <p className="text-muted-foreground text-xs">Hasta el {formatoFecha(p.oferta_hasta, getCountryConfig(p.pais).timeZone)}</p>
        )}
      </div>
    </a>
  );
}

export function TarjetaTienda({ t }: { t: TiendaDirectorio }) {
  const ubicacion = shortLocationForCountry(t.pais, t);
  const fotos = (t.fotos ?? []).slice(0, 3);
  return (
    <a
      href={urlTienda(t.slug)}
      className="group bg-card hover:border-foreground/20 flex flex-col overflow-hidden rounded-xl border transition-colors"
    >
      <div className="bg-muted grid aspect-[3/1] grid-cols-3 gap-px overflow-hidden">
        {fotos.length > 0 ? (
          fotos.map((url, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={url} alt="" loading="lazy" className={cn("size-full object-cover", fotos.length === 1 && "col-span-3", fotos.length === 2 && i === 1 && "col-span-2")} />
          ))
        ) : (
          <div className="text-muted-foreground col-span-3 flex items-center justify-center">
            <IconoRubro rubro={t.rubro} className="size-8 opacity-50" />
          </div>
        )}
      </div>
      <div className="flex flex-1 gap-3 p-3">
        {t.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={t.logo_url} alt="" className="-mt-8 size-12 shrink-0 rounded-full border-2 border-[var(--card)] object-cover" />
        ) : (
          <div className="bg-primary text-primary-foreground -mt-8 flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-[var(--card)] text-lg font-semibold">
            {t.nombre.slice(0, 1).toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate font-semibold group-hover:underline">{t.nombre}</p>
          <p className="text-muted-foreground flex items-center gap-1 text-xs">
            <IconoRubro rubro={t.rubro} className="size-3.5 shrink-0" /> {nombreRubro(t.rubro)}
          </p>
          {ubicacion && (
            <p className="text-muted-foreground flex items-center gap-1 text-xs">
              <MapPin className="size-3.5 shrink-0" /> <span className="truncate">{ubicacion}</span>
            </p>
          )}
          {t.descripcion && <p className="text-muted-foreground line-clamp-2 text-sm">{t.descripcion}</p>}
          <p className="text-xs font-medium">
            {t.productos} {t.productos === 1 ? "producto" : "productos"}
          </p>
        </div>
      </div>
    </a>
  );
}

/* Paginación y vacío ------------------------------------------------------- */

export function Paginacion({ ruta, f, hayMas, extra = {} }: { ruta: string; f: Filtros; hayMas: boolean; extra?: Extra }) {
  if (f.pag === 1 && !hayMas) return null;
  const clase = "inline-flex h-10 items-center gap-1 rounded-md border px-4 text-sm font-medium hover:bg-muted";
  return (
    <nav aria-label="Páginas" className="flex items-center justify-center gap-3 pt-4">
      {f.pag > 1 ? (
        <Link href={enlace(ruta, f, { pag: f.pag - 1 }, extra)} className={clase}>
          <ChevronLeft className="size-4" /> Anterior
        </Link>
      ) : (
        <span className={cn(clase, "pointer-events-none opacity-40")}>
          <ChevronLeft className="size-4" /> Anterior
        </span>
      )}
      <span className="text-muted-foreground text-sm tabular-nums">Página {f.pag}</span>
      {hayMas ? (
        <Link href={enlace(ruta, f, { pag: f.pag + 1 }, extra)} className={clase}>
          Siguiente <ChevronRight className="size-4" />
        </Link>
      ) : (
        <span className={cn(clase, "pointer-events-none opacity-40")}>
          Siguiente <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}

export function SinResultados({ texto, limpiar }: { texto: string; limpiar?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
      <Tag className="text-muted-foreground size-8" />
      <p className="text-muted-foreground max-w-sm">{texto}</p>
      {limpiar && (
        <Link href={limpiar} className="text-sm font-medium underline underline-offset-4">
          Quitar filtros
        </Link>
      )}
    </div>
  );
}

export const hayFiltros = (f: Filtros) => !!(f.q || f.rubro || f.dep || f.km || f.stock);
