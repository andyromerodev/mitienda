import "server-only";
import { sql } from "drizzle-orm";
import { conTienda } from "@/db";
import { storeTimeZoneSql } from "./store-time-zone";

/**
 * Analítica de la vitrina para el dueño. Solo contadores agregados por día
 * (visitas_diarias y vistas_producto_diarias, ver drizzle/0005_analitica_vitrina.sql):
 * cada evento es un upsert de una fila existente, no una fila nueva por visita.
 * No se guardan IP, user-agent ni identificadores del visitante.
 */

export const RANGOS_ANALITICA = {
  "7": { etiqueta: "7 días", dias: 7 },
  "30": { etiqueta: "30 días", dias: 30 },
  "90": { etiqueta: "90 días", dias: 90 },
} as const;

export type RangoAnalitica = keyof typeof RANGOS_ANALITICA;

export function esRangoAnalitica(valor: unknown): valor is RangoAnalitica {
  return typeof valor === "string" && valor in RANGOS_ANALITICA;
}

export type EventoVitrina = {
  tiendaId: string;
  tipo: "vista" | "whatsapp";
  /** Slug del producto si el evento ocurrió en su página. */
  productoSlug: string | null;
  /** Primera vista de este navegador en el día. */
  nuevoVisitante: boolean;
};

/** Suma un evento a los contadores del día (hora de la tienda). Un solo viaje a la base. */
export async function registrarEvento(e: EventoVitrina) {
  const vista = e.tipo === "vista" ? 1 : 0;
  const clic = e.tipo === "whatsapp" ? 1 : 0;
  const visitante = e.tipo === "vista" && e.nuevoVisitante ? 1 : 0;

  await conTienda(e.tiendaId, (tx) =>
    tx.execute(sql`
      with hoy as (select (now() at time zone ${storeTimeZoneSql(e.tiendaId)})::date as fecha),
      producto as (
        insert into vistas_producto_diarias as v (tienda_id, producto_id, fecha, vistas, clics_whatsapp)
        select p.tienda_id, p.id, hoy.fecha, ${vista}, ${clic}
        from productos p, hoy
        where ${e.productoSlug}::text is not null and p.slug = ${e.productoSlug} and p.publicado
        on conflict (producto_id, fecha) do update
          set vistas = v.vistas + excluded.vistas, clics_whatsapp = v.clics_whatsapp + excluded.clics_whatsapp
        returning 1
      )
      insert into visitas_diarias as d (tienda_id, fecha, vistas, visitantes, clics_whatsapp)
      select ${e.tiendaId}::uuid, hoy.fecha, ${vista}, ${visitante}, ${clic} from hoy
      on conflict (tienda_id, fecha) do update
        set vistas = d.vistas + excluded.vistas,
            visitantes = d.visitantes + excluded.visitantes,
            clics_whatsapp = d.clics_whatsapp + excluded.clics_whatsapp
    `),
  );
}

export type PuntoVisitas = { fecha: string; vistas: number; visitantes: number; clics: number };
export type ProductoVisto = { productoId: string; producto: string; vistas: number; clics: number };

export type ReporteVisitas = {
  serie: PuntoVisitas[];
  totales: { vistas: number; visitantes: number; clics: number; pedidos: number };
  productos: ProductoVisto[];
};

export async function reporteVisitas(tiendaId: string, rango: RangoAnalitica, timeZone: string): Promise<ReporteVisitas> {
  const atras = RANGOS_ANALITICA[rango].dias - 1;

  return conTienda(tiendaId, async (tx) => {
    const desde = sql`((now() at time zone ${timeZone})::date - ${atras}::int)`;

    const serie = await tx.execute<{ fecha: string; vistas: number; visitantes: number; clics: number }>(sql`
      select to_char(g.fecha, 'YYYY-MM-DD') as fecha,
             coalesce(d.vistas, 0)::int as vistas,
             coalesce(d.visitantes, 0)::int as visitantes,
             coalesce(d.clics_whatsapp, 0)::int as clics
      from generate_series(${desde}, (now() at time zone ${timeZone})::date, interval '1 day') as g(fecha)
      left join visitas_diarias d on d.fecha = g.fecha::date
      order by g.fecha
    `);

    const productos = await tx.execute<{ producto_id: string; producto: string; vistas: number; clics: number }>(sql`
      select p.id as producto_id, p.nombre as producto,
             sum(v.vistas)::int as vistas, sum(v.clics_whatsapp)::int as clics
      from vistas_producto_diarias v
      join productos p on p.id = v.producto_id
      where v.fecha >= ${desde}
      group by p.id, p.nombre
      order by vistas desc, clics desc, p.nombre
      limit 10
    `);

    // Pedidos armados con el carrito y enviados por WhatsApp (se guardan como ventas del canal whatsapp).
    const [pedidos] = (
      await tx.execute<{ n: number }>(sql`
        select count(*)::int as n from ventas
        where canal = 'whatsapp' and estado <> 'anulada'
          and (created_at at time zone ${timeZone})::date >= ${desde}
      `)
    ).rows;

    const puntos = serie.rows.map((r) => ({ fecha: r.fecha, vistas: r.vistas, visitantes: r.visitantes, clics: r.clics }));
    const suma = (k: "vistas" | "visitantes" | "clics") => puntos.reduce((a, p) => a + p[k], 0);
    return {
      serie: puntos,
      totales: { vistas: suma("vistas"), visitantes: suma("visitantes"), clics: suma("clics"), pedidos: pedidos?.n ?? 0 },
      productos: productos.rows.map((r) => ({ productoId: r.producto_id, producto: r.producto, vistas: r.vistas, clics: r.clics })),
    };
  });
}
