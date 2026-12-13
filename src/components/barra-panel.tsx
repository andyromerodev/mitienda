"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BadgePercent,
  Boxes,
  ChartColumn,
  CreditCard,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Package,
  QrCode,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tags,
  TicketPercent,
  Users,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { BarraInferior, ItemBoton, ItemEnlace, claseFilaHoja } from "@/components/barra-inferior";
import { HojaInferior } from "@/components/ui/hoja-inferior";
import { canAccessInventory, canAccessOrders, canAccessPOS, canManageCatalog, isOwner, type StoreRole } from "@/lib/rbac";
import { cn } from "@/lib/utils";

/**
 * Navegación del panel en móvil: máximo 5 ítems (Resumen, Caja, Pedidos, Productos y "Más").
 * El resto (categorías, inventario, reportes, compartir, cupones, equipo, suscripción, ajustes,
 * vitrina, admin y salir) va en la hoja "Más".
 */
export function BarraPanel({
  slug,
  rol = "empleado",
  esAdmin,
  urlVitrina,
  pedidosPendientes = 0,
}: {
  slug: string;
  rol?: StoreRole;
  esAdmin: boolean;
  urlVitrina: string;
  pedidosPendientes?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mas, setMas] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const base = `/panel/${slug}`;


  const principales = [
    { href: base, etiqueta: "Resumen", icono: LayoutDashboard, activo: pathname === base },
    ...(canAccessPOS(rol) ? [{ href: `${base}/caja`, etiqueta: "Caja", icono: Store, activo: pathname.startsWith(`${base}/caja`) }] : []),
    ...(canAccessOrders(rol)
      ? [
          {
            href: `${base}/pedidos`,
            etiqueta: "Pedidos",
            icono: ShoppingBag,
            activo: pathname.startsWith(`${base}/pedidos`),
            insignia: pedidosPendientes,
          },
        ]
      : []),
    ...(canManageCatalog(rol)
      ? [{ href: `${base}/productos`, etiqueta: "Productos", icono: Package, activo: pathname.startsWith(`${base}/productos`) }]
      : []),
  ];
  const secundarios = [
    ...(canManageCatalog(rol) ? [{ href: `${base}/categorias`, etiqueta: "Categorías", icono: Tags }] : []),
    ...(canAccessInventory(rol) ? [{ href: `${base}/inventario`, etiqueta: "Inventario", icono: Boxes }] : []),
    ...(canManageCatalog(rol) ? [{ href: `${base}/compartir`, etiqueta: "Compartir tienda", icono: QrCode }] : []),
    ...(isOwner(rol)
      ? [
          { href: `${base}/reportes`, etiqueta: "Reportes", icono: ChartColumn },
          { href: `${base}/precios`, etiqueta: "Precios", icono: BadgePercent },
          { href: `${base}/cupones`, etiqueta: "Cupones", icono: TicketPercent },
          { href: `${base}/equipo`, etiqueta: "Equipo", icono: Users },
          { href: `${base}/suscripcion`, etiqueta: "Suscripción", icono: CreditCard },
          { href: `${base}/ajustes`, etiqueta: "Ajustes", icono: Settings },
        ]
      : []),
  ];
  const masActivo = secundarios.some((s) => pathname.startsWith(s.href));

  return (
    <>
      <BarraInferior etiqueta="Secciones de la tienda">
        {principales.map((i) => (
          <ItemEnlace key={i.href} {...i} />
        ))}
        <ItemBoton onClick={() => setMas(true)} icono={Menu} etiqueta="Más" activo={masActivo} expandido={mas} />
      </BarraInferior>

      <HojaInferior abierta={mas} onAbiertaChange={setMas} titulo="Más opciones">
        <ul className="space-y-1 pb-2">
          {secundarios.map(({ href, etiqueta, icono: Icono }) => {
            const activo = pathname.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setMas(false)}
                  aria-current={activo ? "page" : undefined}
                  className={cn(claseFilaHoja, activo && "bg-secondary font-medium")}
                >
                  <Icono className="text-muted-foreground size-5" aria-hidden /> {etiqueta}
                </Link>
              </li>
            );
          })}
          <li>
            <a href={urlVitrina} target="_blank" rel="noreferrer" className={claseFilaHoja}>
              <ExternalLink className="text-muted-foreground size-5" aria-hidden /> Ver vitrina
              <span className="sr-only"> (se abre en otra pestaña)</span>
            </a>
          </li>
          {esAdmin && (
            <li>
              <Link href="/admin/pagos" onClick={() => setMas(false)} className={claseFilaHoja}>
                <ShieldCheck className="text-muted-foreground size-5" aria-hidden /> Administración
              </Link>
            </li>
          )}
          <li className="border-t pt-1">
            <button
              type="button"
              disabled={saliendo}
              onClick={async () => {
                setSaliendo(true);
                await authClient.signOut();
                router.push("/ingresar");
                router.refresh();
              }}
              className={cn(claseFilaHoja, "text-destructive disabled:opacity-60")}
            >
              {saliendo ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <LogOut className="size-5" aria-hidden />} Cerrar
              sesión
            </button>
          </li>
        </ul>
      </HojaInferior>
    </>
  );
}
