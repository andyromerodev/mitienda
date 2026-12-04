import type { Periodo, PuntoVentas } from "@/lib/reportes";
import { cn, formatoMoneda } from "@/lib/utils";

/**
 * Barras de ventas hechas con HTML y CSS (sin librerías de gráficos, para no
 * engordar el Worker). Al pasar el mouse o enfocar una barra se ve el detalle.
 */
export function GraficoVentas({ serie, periodo, moneda }: { serie: PuntoVentas[]; periodo: Periodo; moneda: string }) {
  const maximo = Math.max(...serie.map((p) => p.ventas), 0);
  const tope = maximo > 0 ? redondearArriba(maximo) : 1;

  return (
    <figure className="space-y-2">
      <div className="text-muted-foreground flex justify-between text-xs tabular-nums">
        <span>{formatoMoneda(tope, moneda)}</span>
      </div>
      <div className="relative">
        {/* Líneas guía: tope y mitad. */}
        <div aria-hidden className="border-border/70 absolute inset-x-0 top-0 border-t border-dashed" />
        <div aria-hidden className="border-border/70 absolute inset-x-0 top-1/2 border-t border-dashed" />
        <ol className="relative flex h-44 items-end gap-0.5 border-b sm:h-56 sm:gap-1.5">
          {serie.map((p, i) => {
            const alto = (p.ventas / tope) * 100;
            const actual = i === serie.length - 1;
            const titulo = etiquetaLarga(p.inicio, periodo);
            return (
              <li key={p.inicio} className="group relative flex h-full min-w-0 flex-1 items-end justify-center">
                <button
                  type="button"
                  className="flex h-full w-full items-end justify-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={`${titulo}: ${formatoMoneda(p.ventas, moneda)} en ${p.pedidos} ${p.pedidos === 1 ? "venta" : "ventas"}`}
                >
                  <span
                    className={cn(
                      "w-full max-w-10 rounded-t-[4px] transition-opacity",
                      actual ? "bg-primary" : "bg-primary/55 group-hover:bg-primary/80",
                    )}
                    style={{ height: p.ventas > 0 ? `max(${alto}%, 3px)` : 0 }}
                  />
                </button>
                <div
                  role="tooltip"
                  className={cn(
                    "bg-popover text-popover-foreground pointer-events-none absolute bottom-full z-10 mb-1 hidden w-max rounded-md border px-2.5 py-1.5 text-xs shadow-md",
                    "group-focus-within:block group-hover:block",
                    i < serie.length / 3 ? "left-0" : i > (serie.length * 2) / 3 ? "right-0" : "left-1/2 -translate-x-1/2",
                  )}
                >
                  <p className="font-medium">{titulo}</p>
                  <p className="tabular-nums">Ventas: {formatoMoneda(p.ventas, moneda)}</p>
                  <p className="tabular-nums">Ganancia: {formatoMoneda(p.ganancia, moneda)}</p>
                  <p className="text-muted-foreground tabular-nums">
                    {p.pedidos} {p.pedidos === 1 ? "venta" : "ventas"}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      <ol aria-hidden className="text-muted-foreground flex gap-0.5 text-[10px] tabular-nums sm:gap-1.5 sm:text-xs">
        {serie.map((p, i) => (
          <li key={p.inicio} className={cn("min-w-0 flex-1 truncate text-center", i === serie.length - 1 && "text-foreground font-medium")}>
            {/* En móvil, con 14 días, se muestra una etiqueta sí y otra no. */}
            <span className={cn(periodo === "dia" && (serie.length - 1 - i) % 2 === 1 && "max-sm:invisible")}>
              {etiquetaCorta(p.inicio, periodo)}
            </span>
          </li>
        ))}
      </ol>
      <figcaption className="sr-only">Ventas por {periodo === "dia" ? "día" : periodo}. El detalle está en la tabla de abajo.</figcaption>
    </figure>
  );
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

function partes(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  return { a, m, d, semana: new Date(Date.UTC(a, m - 1, d)).getUTCDay() };
}

export function etiquetaCorta(iso: string, periodo: Periodo) {
  const { m, d } = partes(iso);
  return periodo === "mes" ? MESES[m - 1] : `${d}/${m}`;
}

export function etiquetaLarga(iso: string, periodo: Periodo) {
  const { a, m, d, semana } = partes(iso);
  if (periodo === "mes") return `${MESES[m - 1]} ${a}`;
  if (periodo === "semana") return `Semana del ${d} ${MESES[m - 1]}`;
  return `${DIAS[semana]} ${d} ${MESES[m - 1]}`;
}

/** 1234 -> 1500, 87 -> 90: un tope "redondo" para la escala. */
function redondearArriba(n: number) {
  const base = 10 ** Math.floor(Math.log10(n));
  for (const paso of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (paso * base >= n) return paso * base;
  return 10 * base;
}
