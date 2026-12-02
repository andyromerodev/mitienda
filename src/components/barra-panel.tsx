"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Boxes,
  ChartColumn,
  CreditCard,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { BarraInferior, ItemBoton, ItemEnlace, claseFilaHoja } from "@/components/barra-inferior";
import { HojaInferior } from "@/components/ui/hoja-inferior";
import { cn } from "@/lib/utils";

/**
 * Navegación del panel en móvil: 4 secciones de uso diario + "Más"
 * (equipo, suscripción, ajustes, vitrina, admin y salir).
 */
export function BarraPanel({
  slug,
  esDueno,
  esAdmin,
  urlVitrina,
}: {
  slug: string;
  esDueno: boolean;
  esAdmin: boolean;
  urlVitrina: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mas, setMas] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const base = `/panel/${slug}`;


  const principales = [
    { href: base, etiqueta: "Resumen", icono: LayoutDashboard, activo: pathname === base },
    { href: `${base}/caja`, etiqueta: "Caja", icono: Store, activo: pathname.startsWith(`${base}/caja`) },
    { href: `${base}/productos`, etiqueta: "Productos", icono: Package, activo: pathname.startsWith(`${base}/productos`) },
    { href: `${base}/inventario`, etiqueta: "Inventario", icono: Boxes, activo: pathname.startsWith(`${base}/inventario`) },
  ];
  const secundarios = esDueno
    ? [
        { href: `${base}/reportes`, etiqueta: "Reportes", icono: ChartColumn },
        { href: `${base}/equipo`, etiqueta: "Equipo", icono: Users },
        { href: `${base}/suscripcion`, etiqueta: "Suscripción", icono: CreditCard },
        { href: `${base}/ajustes`, etiqueta: "Ajustes", icono: Settings },
      ]
    : [];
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
