import "server-only";
import { sql } from "drizzle-orm";
import { conTienda } from "@/db";

/**
 * Reportes del panel. Solo cuentan ventas con estado 'pagada'.
 * Las fechas se agrupan en la zona horaria de la tienda (las semanas empiezan el lunes).
 * Ventas = ventas.total (neto cobrado). Ganancia = precio de venta - costo - descuento. El costo sale de venta_items.costo_unitario
 * (costo guardado al vender) o, si no existe, del costo actual de la variante.
 * Si un item no tiene ningún costo, no suma a la ganancia y se avisa en pantalla.
 */
export const PERIODOS = {
  dia: { etiqueta: "Día", unidad: "day", cantidad: 14, rango: "últimos 14 días" },
  semana: { etiqueta: "Semana", unidad: "week", cantidad: 12, rango: "últimas 12 semanas" },
  mes: { etiqueta: "Mes", unidad: "month", cantidad: 12, rango: "últimos 12 meses" },
} as const;

export type Periodo = keyof typeof PERIODOS;

export function esPeriodo(valor: unknown): valor is Periodo {
  return typeof valor === "string" && valor in PERIODOS;
}

export type PuntoVentas = {
  /** Inicio del día, semana o mes en la zona horaria de la tienda, "YYYY-MM-DD". */
  inicio: string;
  ventas: number;
  ganancia: number;
  pedidos: number;
};

export type ProductoVendido = {
  productoId: string;
  producto: string;
  unidades: number;
  ventas: number;
};

export type Reporte = {
  serie: PuntoVentas[];
  totales: { ventas: number; ganancia: number; gastos: number; gananciaNeta: number; pedidos: number };
  masVendidos: ProductoVendido[];
  /** Unidades vendidas sin costo registrado: su ganancia no se pudo calcular. */
  unidadesSinCosto: number;
};

export async function reporteVentas(tiendaId: string, periodo: Periodo, timeZone: string): Promise<Reporte> {
  const { unidad, cantidad } = PERIODOS[periodo];
  // `unidad` viene de PERIODOS (no del usuario), así que es seguro meterla tal cual.
  const u = sql.raw(`'${unidad}'`);
  const paso = sql.raw(`interval '1 ${unidad}'`);
  const atras = sql.raw(String(cantidad - 1));

  return conTienda(tiendaId, async (tx) => {
    // Items pagados dentro del rango, con su cubeta (día/semana/mes) ya calculada.
    // to_jsonb(vi)->>'costo_unitario' funciona exista o no esa columna todavía.
    const itemsDelRango = sql`
      with rango as (
        select date_trunc(${u}, now() at time zone ${timeZone}) - ${atras} * ${paso} as desde_local
      ),
      items as (
        select date_trunc(${u}, ve.created_at at time zone ${timeZone}) as inicio,
               ve.id as venta_id,
               va.producto_id,
               vi.cantidad,
               vi.cantidad * vi.precio_unitario as ingreso,
               vi.cantidad * coalesce((to_jsonb(vi)->>'costo_unitario')::numeric, va.costo) as costo
          from ventas ve
          join venta_items vi on vi.venta_id = ve.id
          join variantes va on va.id = vi.variante_id
         where ve.estado = 'pagada'
           and ve.created_at >= ((select desde_local from rango) at time zone ${timeZone})
      )`;

    const { rows: serie } = await tx.execute<PuntoVentas & { sinCosto: number }>(sql`
      ${itemsDelRango},
      cubetas as (
        select generate_series(desde_local, desde_local + ${atras} * ${paso}, ${paso}) as inicio from rango
      ),
      -- Ingresos = ventas.total (neto cobrado, ya con descuento si hubo cupón).
      -- Ganancia = margen de los items con costo - descuento de la venta.
      por_venta as (
        select date_trunc(${u}, ve.created_at at time zone ${timeZone}) as inicio,
               ve.id,
               ve.total,
               coalesce((to_jsonb(ve)->>'descuento')::numeric, 0) as descuento,
               (select sum(i.ingreso - i.costo) from items i where i.venta_id = ve.id and i.costo is not null) as margen,
               (select coalesce(sum(i.cantidad), 0) from items i where i.venta_id = ve.id and i.costo is null) as sin_costo
          from ventas ve
         where ve.estado = 'pagada'
           and ve.created_at >= ((select desde_local from rango) at time zone ${timeZone})
      )
      select to_char(c.inicio, 'YYYY-MM-DD') as "inicio",
             coalesce(sum(v.total), 0)::float8 as "ventas",
             coalesce(sum(coalesce(v.margen, 0) - v.descuento), 0)::float8 as "ganancia",
             count(v.id)::int as "pedidos",
             coalesce(sum(v.sin_costo), 0)::int as "sinCosto"
        from cubetas c
        left join por_venta v on v.inicio = c.inicio
       group by c.inicio
       order by c.inicio
    `);

    const { rows: masVendidos } = await tx.execute<ProductoVendido>(sql`
      ${itemsDelRango}
      select p.id as "productoId", p.nombre as "producto",
             sum(i.cantidad)::int as "unidades", sum(i.ingreso)::float8 as "ventas"
        from items i
        join productos p on p.id = i.producto_id
       group by p.id, p.nombre
       order by 3 desc, 4 desc
       limit 10
    `);

    const { rows: [gastoFila] } = await tx.execute<{ gastos: number }>(sql`
      select coalesce(sum(monto), 0)::float8 as gastos
        from gastos_operativos
       where tienda_id = ${tiendaId}
         and fecha >= (date_trunc(${u}, now() at time zone ${timeZone}) - ${atras} * ${paso})::date
    `);
    const gastos = gastoFila?.gastos ?? 0;

    // Cada venta cae en una sola cubeta, así que sumar pedidos por cubeta no duplica.
    const baseTotales = serie.reduce(
      (t, p) => ({ ventas: t.ventas + p.ventas, ganancia: t.ganancia + p.ganancia, pedidos: t.pedidos + p.pedidos }),
      { ventas: 0, ganancia: 0, pedidos: 0 },
    );
    const totales = { ...baseTotales, gastos, gananciaNeta: baseTotales.ganancia - gastos };

    return {
      serie: serie.map(({ sinCosto: _, ...p }) => p),
      totales,
      masVendidos,
      unidadesSinCosto: serie.reduce((n, p) => n + p.sinCosto, 0),
    };
  });
}
