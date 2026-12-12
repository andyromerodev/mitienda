"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { BadgePercent, Boxes, ChartColumn, CreditCard, LayoutDashboard, Loader2, Package, QrCode, Settings, ShoppingBag, Store, Tags, TicketPercent, Users } from "lucide-react";
import { canAccessInventory, canAccessOrders, canAccessPOS, canManageCatalog, isOwner, type StoreRole } from "@/lib/rbac";
import { cn } from "@/lib/utils";

export function NavPanel({
  slug,
  rol = "empleado",
  pedidosPendientes = 0,
}: {
  slug: string;
  rol?: StoreRole;
  pedidosPendientes?: number;
}) {
  const pathname = usePathname();
  const base = `/panel/${slug}`;
  const items = [
    { href: base, label: "Resumen", icon: LayoutDashboard, exacto: true },
    ...(canAccessPOS(rol) ? [{ href: `${base}/caja`, label: "Caja", icon: Store }] : []),
    ...(canAccessOrders(rol) ? [{ href: `${base}/pedidos`, label: "Pedidos", icon: ShoppingBag, contador: pedidosPendientes }] : []),
    ...(canManageCatalog(rol)
      ? [
          { href: `${base}/productos`, label: "Productos", icon: Package },
          { href: `${base}/categorias`, label: "Categorías", icon: Tags },
        ]
      : []),
    ...(canAccessInventory(rol) ? [{ href: `${base}/inventario`, label: "Inventario", icon: Boxes }] : []),
    ...(canManageCatalog(rol) ? [{ href: `${base}/compartir`, label: "Compartir", icon: QrCode }] : []),
    ...(isOwner(rol)
      ? [
          { href: `${base}/reportes`, label: "Reportes", icon: ChartColumn },
          { href: `${base}/precios`, label: "Precios", icon: BadgePercent },
          { href: `${base}/cupones`, label: "Cupones", icon: TicketPercent },
          { href: `${base}/equipo`, label: "Equipo", icon: Users },
          { href: `${base}/suscripcion`, label: "Suscripción", icon: CreditCard },
          { href: `${base}/ajustes`, label: "Ajustes", icon: Settings },
        ]
      : []),
  ];
  return (
    <nav aria-label="Secciones de la tienda" className="hidden flex-col gap-1 md:flex">
      {items.map(({ href, label, icon: Icon, exacto, contador }) => {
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
            {contador ? (
              <span className="bg-primary text-primary-foreground ml-auto rounded-full px-1.5 text-xs leading-5 font-semibold tabular-nums">
                {contador}
                <span className="sr-only"> pendientes</span>
              </span>
            ) : null}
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
