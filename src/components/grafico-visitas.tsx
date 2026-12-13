import type { PuntoVisitas } from "@/lib/analitica";
import { etiquetaCorta, etiquetaLarga } from "@/components/grafico-ventas";
import { cn } from "@/lib/utils";

/**
 * Visitas por día con HTML y CSS (sin librerías de gráficos, para no engordar el Worker).
 * La barra clara son las vistas; la oscura, los visitantes distintos. Detalle al pasar el mouse o enfocar.
 */
export function GraficoVisitas({ serie }: { serie: PuntoVisitas[] }) {
  const tope = redondearArriba(Math.max(...serie.map((p) => p.vistas), 1));
  const cada = Math.ceil(serie.length / 10);

  return (
    <figure className="space-y-2">
      <div className="text-muted-foreground flex items-center justify-between gap-3 text-xs tabular-nums">
        <span>{tope}</span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="bg-primary/30 size-2.5 rounded-sm" /> Vistas
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="bg-primary size-2.5 rounded-sm" /> Visitantes
          </span>
        </span>
      </div>
      <div className="relative">
        <div aria-hidden className="border-border/70 absolute inset-x-0 top-0 border-t border-dashed" />
        <div aria-hidden className="border-border/70 absolute inset-x-0 top-1/2 border-t border-dashed" />
        <ol className={cn("relative flex h-44 items-end border-b sm:h-56", serie.length > 40 ? "gap-px" : "gap-0.5 sm:gap-1")}>
          {serie.map((p, i) => {
            const titulo = etiquetaLarga(p.fecha, "dia");
            return (
              <li key={p.fecha} className="group relative flex h-full min-w-0 flex-1 items-end justify-center">
                <button
                  type="button"
                  className="relative flex h-full w-full items-end justify-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={`${titulo}: ${p.vistas} vistas, ${p.visitantes} visitantes, ${p.clics} clics a WhatsApp`}
                >
                  <span
                    className="bg-primary/30 group-hover:bg-primary/45 relative w-full max-w-10 rounded-t-[4px]"
                    style={{ height: p.vistas > 0 ? `max(${(p.vistas / tope) * 100}%, 3px)` : 0 }}
                  >
                    <span
                      className="bg-primary absolute inset-x-0 bottom-0 rounded-t-[4px]"
                      style={{ height: p.vistas > 0 ? `${(p.visitantes / p.vistas) * 100}%` : 0 }}
                    />
                  </span>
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
                  <p className="tabular-nums">Vistas: {p.vistas}</p>
                  <p className="tabular-nums">Visitantes: {p.visitantes}</p>
                  <p className="text-muted-foreground tabular-nums">Clics a WhatsApp: {p.clics}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      <ol aria-hidden className={cn("text-muted-foreground flex text-[10px] tabular-nums sm:text-xs", serie.length > 40 ? "gap-px" : "gap-0.5 sm:gap-1")}>
        {serie.map((p, i) => (
          <li key={p.fecha} className={cn("min-w-0 flex-1 overflow-visible text-center whitespace-nowrap", i === serie.length - 1 && "text-foreground font-medium")}>
            {/* Una etiqueta cada tantos días, contando desde hoy hacia atrás. */}
            <span className={cn((serie.length - 1 - i) % cada !== 0 && "invisible", (serie.length - 1 - i) % (cada * 2) !== 0 && "max-sm:invisible")}>
              {etiquetaCorta(p.fecha, "dia")}
            </span>
          </li>
        ))}
      </ol>
      <figcaption className="sr-only">Vistas y visitantes de la vitrina por día. El detalle está en la tabla de abajo.</figcaption>
    </figure>
  );
}

function redondearArriba(n: number) {
  const base = 10 ** Math.floor(Math.log10(n));
  for (const paso of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (paso * base >= n) return paso * base;
  return 10 * base;
}
