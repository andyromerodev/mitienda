"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Boxes, ChartColumn, Store, CreditCard, LayoutDashboard, Loader2, Package, Settings, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export function NavPanel({ slug, esDueno }: { slug: string; esDueno: boolean }) {
  const pathname = usePathname();
  const base = `/panel/${slug}`;
  const items = [
    { href: base, label: "Resumen", icon: LayoutDashboard, exacto: true },
    { href: `${base}/caja`, label: "Caja", icon: Store },
    { href: `${base}/productos`, label: "Productos", icon: Package },
    { href: `${base}/inventario`, label: "Inventario", icon: Boxes },
    ...(esDueno
      ? [
          { href: `${base}/reportes`, label: "Reportes", icon: ChartColumn },
          { href: `${base}/equipo`, label: "Equipo", icon: Users },
          { href: `${base}/suscripcion`, label: "Suscripción", icon: CreditCard },
          { href: `${base}/ajustes`, label: "Ajustes", icon: Settings },
        ]
      : []),
  ];
  return (
    <nav aria-label="Secciones de la tienda" className="hidden flex-col gap-1 md:flex">
      {items.map(({ href, label, icon: Icon, exacto }) => {
        const activo = exacto ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={activo ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-md px-3 py-2 text-sm whitespace-nowrap",
              activo ? "bg-secondary font-medium" : "text-muted-foreground hover:bg-muted",
            )}
          >
            <IconoNav icono={Icon} /> {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Mientras la sección carga, el ícono del enlace se vuelve un spinner (respuesta inmediata al clic). */
function IconoNav({ icono: Icon }: { icono: React.ComponentType<{ className?: string }> }) {
  const { pending } = useLinkStatus();
  return pending ? <Loader2 className="size-4 animate-spin" /> : <Icon className="size-4" />;
}
