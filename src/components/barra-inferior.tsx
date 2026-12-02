"use client";

import Link, { useLinkStatus } from "next/link";
import { Loader2, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Barra de navegación inferior para móvil (se oculta desde md).
 * `data-barra-inferior` activa en globals.css el espacio reservado abajo
 * (padding del body y posición del botón flotante de soporte).
 */
export function BarraInferior({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <nav
      aria-label={etiqueta}
      data-barra-inferior
      className="bg-background/95 supports-[backdrop-filter]:bg-background/80 fixed inset-x-0 bottom-0 z-40 border-t pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex h-16 max-w-lg items-stretch">{children}</ul>
    </nav>
  );
}

const claseItem =
  "flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-medium outline-none transition-colors focus-visible:ring-ring/50 focus-visible:ring-[3px] active:bg-muted";

function Contenido({ icono: Icono, etiqueta, activo }: { icono: LucideIcon; etiqueta: string; activo?: boolean }) {
  return (
    <>
      <span
        className={cn(
          "flex h-7 w-14 items-center justify-center rounded-full transition-colors",
          activo && "bg-secondary text-foreground",
        )}
      >
        <Icono className="size-5" aria-hidden strokeWidth={activo ? 2.4 : 2} />
      </span>
      <span className="max-w-full truncate px-1">{etiqueta}</span>
    </>
  );
}

/** Enlace interno de la barra. */
export function ItemEnlace({ href, icono, etiqueta, activo }: { href: string; icono: LucideIcon; etiqueta: string; activo: boolean }) {
  return (
    <li className="flex-1 p-1">
      <Link
        href={href}
        aria-current={activo ? "page" : undefined}
        className={cn(claseItem, activo ? "text-foreground" : "text-muted-foreground")}
      >
        <ContenidoEnlace icono={icono} etiqueta={etiqueta} activo={activo} />
      </Link>
    </li>
  );
}

/** Mientras la sección carga, el ícono se vuelve un spinner (respuesta inmediata al toque). */
function ContenidoEnlace(props: { icono: LucideIcon; etiqueta: string; activo: boolean }) {
  const { pending } = useLinkStatus();
  return <Contenido {...props} icono={pending ? Spinner : props.icono} />;
}

const Spinner = ((p: React.ComponentProps<typeof Loader2>) => (
  <Loader2 {...p} className={cn(p.className, "animate-spin")} />
)) as unknown as LucideIcon;

/** Botón de la barra (abre una hoja inferior, por ejemplo "Más"). */
export function ItemBoton({
  onClick,
  icono,
  etiqueta,
  activo,
  expandido,
}: {
  onClick: () => void;
  icono: LucideIcon;
  etiqueta: string;
  activo?: boolean;
  expandido: boolean;
}) {
  return (
    <li className="flex-1 p-1">
      <button
        type="button"
        onClick={onClick}
        aria-haspopup="dialog"
        aria-expanded={expandido}
        className={cn(claseItem, activo ? "text-foreground" : "text-muted-foreground")}
      >
        <Contenido icono={icono} etiqueta={etiqueta} activo={activo} />
      </button>
    </li>
  );
}

/** Enlace externo (WhatsApp) de la barra. */
export function ItemExterno({ href, icono, etiqueta, className }: { href: string; icono: LucideIcon; etiqueta: string; className?: string }) {
  return (
    <li className="flex-1 p-1">
      <a href={href} target="_blank" rel="noreferrer" className={cn(claseItem, className)}>
        <Contenido icono={icono} etiqueta={etiqueta} />
      </a>
    </li>
  );
}

/** Fila grande (44px+) para listas dentro de una hoja inferior. */
export const claseFilaHoja =
  "flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-base outline-none transition-colors hover:bg-muted active:bg-muted focus-visible:ring-ring/50 focus-visible:ring-[3px]";
