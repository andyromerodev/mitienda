import Link from "next/link";
import { cn } from "@/lib/utils";

/** Pestañas de la sección Reportes: ventas (lo que se cobró) y visitas (lo que pasa en la vitrina). */
export function PestanasReportes({ slug, actual }: { slug: string; actual: "ventas" | "gastos" | "visitas" }) {
  const pestanas = [
    { id: "ventas", etiqueta: "Ventas y P&L", href: `/panel/${slug}/reportes` },
    { id: "gastos", etiqueta: "Gastos operativos", href: `/panel/${slug}/reportes/gastos` },
    { id: "visitas", etiqueta: "Visitas a tu tienda", href: `/panel/${slug}/reportes/visitas` },
  ] as const;
  return (
    <nav aria-label="Tipo de reporte" className="-mb-px flex gap-4 border-b">
      {pestanas.map((p) => (
        <Link
          key={p.id}
          href={p.href}
          aria-current={p.id === actual ? "page" : undefined}
          className={cn(
            "inline-flex min-h-11 items-center border-b-2 text-sm",
            p.id === actual ? "border-primary font-medium" : "text-muted-foreground hover:text-foreground border-transparent",
          )}
        >
          {p.etiqueta}
        </Link>
      ))}
    </nav>
  );
}
