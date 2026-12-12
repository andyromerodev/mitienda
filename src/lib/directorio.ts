import "server-only";
import { sql, type SQL } from "drizzle-orm";
import { conPublico } from "@/db";
import { RUBROS } from "@/lib/utils";
import { codigoValido } from "@/lib/ubigeo";

/** Resultados por página en Clasificados y Ofertas. */
export const POR_PAGINA = 24;
/** Página máxima que se atiende: evita OFFSET enormes sobre Neon. */
const MAX_PAGINA = 50;

export type Filtros = {
  rubro?: string;
  dep?: string;
  prov?: string;
  dist?: string;
  q?: string;
  pag: number;
};

type Parametros = Record<string, string | string[] | undefined>;

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

/** Lee y limpia los filtros de la URL. Lo que no es válido se ignora. */
export function leerFiltros(p: Parametros): Filtros {
  const rubro = uno(p.rubro);
  let dep = uno(p.dep);
  let prov = uno(p.prov);
  let dist = uno(p.dist);
  if (!codigoValido(dep, 2)) dep = prov = dist = undefined;
  if (!codigoValido(prov, 4) || !prov?.startsWith(dep ?? "-")) prov = dist = undefined;
  if (!codigoValido(dist, 6) || !dist?.startsWith(prov ?? "-")) dist = undefined;
  const pag = Math.min(MAX_PAGINA, Math.max(1, Number.parseInt(uno(p.pag) ?? "1", 10) || 1));
  return {
    rubro: rubro && rubro in RUBROS ? rubro : undefined,
    dep,
    prov,
    dist,
    q: uno(p.q)?.slice(0, 80),
    pag,
  };
}

/* -------------------------------------------------------------------------- */
/*  Caché en memoria del isolate. En workers.dev no hay caché de borde, así    */
/*  que guardamos cada respuesta unos minutos para no despertar a Neon por     */
/*  cada visita. Se pierde al reciclarse el isolate (no pasa nada).            */
/* -------------------------------------------------------------------------- */

const TTL_MS = 3 * 60 * 1000;
const MAX_ENTRADAS = 300;
const memoria = new Map<string, { vence: number; valor: Promise<unknown> }>();

function memo<T>(clave: string, cargar: () => Promise<T>): Promise<T> {
  const ahora = Date.now();
  const hit = memoria.get(clave);
  if (hit && hit.vence > ahora) return hit.valor as Promise<T>;
  if (memoria.size >= MAX_ENTRADAS) {
    for (const [k, v] of memoria) if (v.vence <= ahora || memoria.size >= MAX_ENTRADAS) memoria.delete(k);
  }
  const valor = cargar();
  memoria.set(clave, { vence: ahora + TTL_MS, valor });
  // Si falla, no dejamos el error guardado.
  valor.catch(() => memoria.delete(clave));
  return valor;
}

/* -------------------------------------------------------------------------- */

/** Filtros sobre la tienda `t`. Solo cuentan tiendas con al menos un producto publicado (RLS). */
function filtrosTienda(f: Filtros): SQL[] {
  const w: SQL[] = [sql`exists (select 1 from productos p0 where p0.tienda_id = t.id)`];
  if (f.rubro) w.push(sql`t.rubro = ${f.rubro}`);
  if (f.dist) w.push(sql`t.distrito = ${f.dist}`);
  else if (f.prov) w.push(sql`t.provincia = ${f.prov}`);
  else if (f.dep) w.push(sql`t.departamento = ${f.dep}`);
  return w;
}

const donde = (w: SQL[]) => sql`where ${sql.join(w, sql` and `)}`;

function filas<T>(r: unknown): T[] {
  return (r as { rows: T[] }).rows;
}

/** Cantidad de tiendas por rubro (con los filtros de región), para los chips. */
export function contarPorRubro(f: Filtros) {
  const sinRubro = { ...f, rubro: undefined };
  return memo(`rubros:${f.dep}:${f.prov}:${f.dist}`, () =>
    conPublico(async (tx) => {
      const r = await tx.execute(sql`
        select t.rubro, count(*)::int as total
          from tiendas t
          ${donde(filtrosTienda(sinRubro))}
         group by t.rubro`);
      return Object.fromEntries(filas<{ rubro: string; total: number }>(r).map((x) => [x.rubro, x.total])) as Record<string, number>;
    }),
  );
}

export type TiendaDirectorio = {
  slug: string;
  nombre: string;
  rubro: string;
  descripcion: string | null;
  logo_url: string | null;
  pais: string;
  departamento: string | null;
  provincia: string | null;
  distrito: string | null;
  productos: number;
  fotos: string[] | null;
};

export function buscarTiendas(f: Filtros) {
  return memo(`tiendas:${JSON.stringify(f)}`, () =>
    conPublico(async (tx) => {
      const w = filtrosTienda(f);
      if (f.q) w.push(sql`(t.nombre ilike ${`%${f.q}%`} or t.descripcion ilike ${`%${f.q}%`})`);
      const r = await tx.execute(sql`
        select t.slug, t.nombre, t.rubro, t.descripcion, t.logo_url, t.pais, t.departamento, t.provincia, t.distrito,
               (select count(*) from productos p where p.tienda_id = t.id)::int as productos,
               (select array_agg(x.url) from (
                  select (select i.url from imagenes_producto i where i.producto_id = p.id order by i.orden limit 1) as url
                    from productos p
                   where p.tienda_id = t.id
                   order by p.created_at desc
                   limit 6) x
                 where x.url is not null) as fotos
          from tiendas t
          ${donde(w)}
         order by productos desc, t.created_at desc
         limit ${POR_PAGINA + 1} offset ${(f.pag - 1) * POR_PAGINA}`);
      const lista = filas<TiendaDirectorio>(r);
      return { lista: lista.slice(0, POR_PAGINA), hayMas: lista.length > POR_PAGINA };
    }),
  );
}

export type ProductoDirectorio = {
  id: string;
  nombre: string;
  slug: string;
  marca: string | null;
  promo: string | null;
  oferta_hasta: Date | string | null;
  tienda_slug: string;
  tienda_nombre: string;
  pais: string;
  moneda: string;
  departamento: string | null;
  provincia: string | null;
  distrito: string | null;
  mostrar_precio_publico: boolean;
  mostrar_stock_publico: boolean;
  precio_min: string | null;
  precio_max: string | null;
  /** Precio de oferta vigente más bajo (null si no está en oferta) */
  oferta: string | null;
  /** Precio normal de la variante con la mejor oferta */
  antes: string | null;
  descuento: number | null;
  stock: number | null;
  imagen: string | null;
};

/**
 * Productos de todas las tiendas visibles. Con `soloOfertas` trae solo los que
 * tienen un precio de oferta vigente y los ordena por mayor descuento.
 */
export function buscarProductos(f: Filtros, soloOfertas = false) {
  return memo(`productos:${soloOfertas}:${JSON.stringify(f)}`, () =>
    conPublico(async (tx) => {
      const w = [...filtrosTienda(f), sql`p.visible_en_buscador = true`];
      if (f.q) {
        const q = `%${f.q}%`;
        w.push(sql`(p.nombre ilike ${q} or p.marca ilike ${q} or t.nombre ilike ${q})`);
      }
      if (soloOfertas) w.push(sql`p.mostrar_precio_publico = true and pr.oferta is not null`);
      const r = await tx.execute(sql`
        select p.id, p.nombre, p.slug, p.marca, p.promo, p.oferta_hasta,
               p.mostrar_precio_publico, p.mostrar_stock_publico,
               t.slug as tienda_slug, t.nombre as tienda_nombre, t.pais, t.moneda, t.departamento, t.provincia, t.distrito,
               case when p.mostrar_precio_publico then pr.precio_min else null end as precio_min,
               case when p.mostrar_precio_publico then pr.precio_max else null end as precio_max,
               case when p.mostrar_precio_publico then pr.oferta else null end as oferta,
               case when p.mostrar_precio_publico then pr.antes else null end as antes,
               case when p.mostrar_precio_publico then pr.descuento else null end as descuento,
               case when p.mostrar_stock_publico then (
                 select coalesce(sum(m.cantidad), 0)::int
                   from movimientos_inventario m join variantes v on v.id = m.variante_id
                  where v.producto_id = p.id
               ) else null end as stock,
               (select i.url from imagenes_producto i where i.producto_id = p.id order by i.orden limit 1) as imagen
          from productos p
          join tiendas t on t.id = p.tienda_id
          cross join lateral (
            select min(v.precio) as precio_min,
                   max(v.precio) as precio_max,
                   min(v.precio_oferta) filter (where o.vale) as oferta,
                   (array_agg(v.precio order by v.precio_oferta / v.precio) filter (where o.vale))[1] as antes,
                   (max(round(100 * (1 - v.precio_oferta / v.precio))) filter (where o.vale))::int as descuento
              from variantes v
              cross join lateral (
                select v.precio_oferta is not null and v.precio > 0 and v.precio_oferta < v.precio
                       and (p.oferta_hasta is null or p.oferta_hasta > now()) as vale
              ) o
             where v.producto_id = p.id
          ) pr
          ${donde(w)}
         order by ${soloOfertas ? sql`pr.descuento desc nulls last, p.updated_at desc` : sql`p.created_at desc`}
         limit ${POR_PAGINA + 1} offset ${(f.pag - 1) * POR_PAGINA}`);
      const lista = filas<ProductoDirectorio>(r);
      return { lista: lista.slice(0, POR_PAGINA), hayMas: lista.length > POR_PAGINA };
    }),
  );
}
