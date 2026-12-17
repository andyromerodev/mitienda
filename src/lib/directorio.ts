import "server-only";
import { sql, type SQL } from "drizzle-orm";
import { conPublico } from "@/db";
import { leerFiltros, type Filtros } from "@/lib/directorio-filtros";

export { leerFiltros, type Filtros };

/** Resultados por página en Clasificados y Ofertas. */
export const POR_PAGINA = 24;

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
/** Kilometers from the searcher to the store. Null coordinates never match. */
function distanciaKm(f: Filtros): SQL | null {
  if (f.lat == null || f.lng == null || f.km == null) return null;
  return sql`(6371 * acos(least(1::float8, greatest(-1::float8,
    cos(radians(${f.lat})) * cos(radians(t.lat::float8)) * cos(radians(t.lng::float8) - radians(${f.lng}))
    + sin(radians(${f.lat})) * sin(radians(t.lat::float8))
  ))))`;
}

function filtroStock(): SQL {
  return sql`exists (
    select 1
      from productos ps
      join variantes vs on vs.producto_id = ps.id
      left join movimientos_inventario ms on ms.variante_id = vs.id
     where ps.tienda_id = t.id
     group by ps.id
    having coalesce(sum(ms.cantidad), 0) > 0
  )`;
}

function filtrosTienda(f: Filtros): SQL[] {
  const w: SQL[] = [
    sql`t.estado <> 'pendiente'`,
    sql`exists (select 1 from productos p0 where p0.tienda_id = t.id)`,
  ];
  if (f.pais) w.push(sql`t.pais = ${f.pais}`);
  if (f.rubro) w.push(sql`t.rubro = ${f.rubro}`);
  if (f.dist) w.push(sql`t.distrito = ${f.dist}`);
  else if (f.prov) w.push(sql`t.provincia = ${f.prov}`);
  else if (f.dep) w.push(sql`t.departamento = ${f.dep}`);
  const distancia = distanciaKm(f);
  if (distancia) w.push(sql`t.lat is not null and t.lng is not null and ${distancia} <= ${f.km}`);
  if (f.stock) w.push(filtroStock());
  return w;
}

const donde = (w: SQL[]) => sql`where ${sql.join(w, sql` and `)}`;

function filas<T>(r: unknown): T[] {
  return (r as { rows: T[] }).rows;
}

/** Cantidad de tiendas por rubro (con los filtros de región), para los chips. */
export function contarPorRubro(f: Filtros) {
  const sinRubro = { ...f, rubro: undefined };
  return memo(`rubros:${f.pais}:${f.dep}:${f.prov}:${f.dist}:${f.lat}:${f.lng}:${f.km}:${f.stock}`, () =>
    conPublico(async (tx) => {
      const limitCount = f.ids ? f.ids.length : POR_PAGINA + 1;
      const offsetCount = f.ids ? 0 : (f.pag - 1) * POR_PAGINA;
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
  whatsapp: string | null;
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
      const limitCount = f.ids ? f.ids.length : POR_PAGINA + 1;
      const offsetCount = f.ids ? 0 : (f.pag - 1) * POR_PAGINA;
      const r = await tx.execute(sql`
        select t.slug, t.nombre, t.rubro, t.descripcion, t.logo_url, t.whatsapp, t.pais, t.departamento, t.provincia, t.distrito,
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
         order by ${distanciaKm(f) ? sql`${distanciaKm(f)} asc, t.created_at desc` : sql`productos desc, t.created_at desc`}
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
  tienda_whatsapp: string | null;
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
      if (f.ids && f.ids.length > 0) {
        w.push(sql`p.id in (${sql.join(f.ids.map((id) => sql`${id}::uuid`), sql`, `)})`);
      }
      if (f.tienda) w.push(sql`t.slug = ${f.tienda}`);
      if (f.q) {
        const q = `%${f.q}%`;
        w.push(sql`(p.nombre ilike ${q} or p.marca ilike ${q} or t.nombre ilike ${q})`);
      }
      if (soloOfertas) w.push(sql`p.mostrar_precio_publico = true and pr.oferta is not null`);
      if (f.min !== undefined) {
        w.push(sql`p.mostrar_precio_publico = true and coalesce(pr.oferta, pr.precio_min) >= ${f.min}`);
      }
      if (f.max !== undefined) {
        w.push(sql`p.mostrar_precio_publico = true and coalesce(pr.oferta, pr.precio_min) <= ${f.max}`);
      }
      if (f.stock) {
        w.push(sql`(
          select coalesce(sum(m.cantidad), 0)
            from movimientos_inventario m
            join variantes v on v.id = m.variante_id
           where v.producto_id = p.id
        ) > 0`);
      }
      const orden = distanciaKm(f)
        ? sql`${distanciaKm(f)} asc, p.created_at desc`
        : soloOfertas
          ? sql`pr.descuento desc nulls last, p.updated_at desc`
          : sql`p.created_at desc`;
      const limitCount = f.ids ? f.ids.length : POR_PAGINA + 1;
      const offsetCount = f.ids ? 0 : (f.pag - 1) * POR_PAGINA;
      const r = await tx.execute(sql`
        select p.id, p.nombre, p.slug, p.marca, p.promo, p.oferta_hasta,
               p.mostrar_precio_publico, p.mostrar_stock_publico,
               t.slug as tienda_slug, t.nombre as tienda_nombre, t.whatsapp as tienda_whatsapp, t.pais, t.moneda, t.departamento, t.provincia, t.distrito,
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
         order by ${orden}
         limit ${limitCount} offset ${offsetCount}`);
      const lista = filas<ProductoDirectorio>(r);
      if (f.ids) {
        return { lista, hayMas: false };
      }
      return { lista: lista.slice(0, POR_PAGINA), hayMas: lista.length > POR_PAGINA };
    }),
  );
}
