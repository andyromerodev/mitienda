"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReceiptText, ShoppingCart } from "lucide-react";
import { cn } from "@/lib/utils";

/** Pestañas de la caja: cobrar / ventas registradas. */
export function PestanasCaja({ slug }: { slug: string }) {
  const pathname = usePathname();
  const base = `/panel/${slug}/caja`;
  const pestanas = [
    { href: base, etiqueta: "Cobrar", icono: ShoppingCart, activa: pathname === base },
    { href: `${base}/ventas`, etiqueta: "Ventas", icono: ReceiptText, activa: pathname.startsWith(`${base}/ventas`) },
  ];
  return (
    <div className="flex items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold">Caja</h1>
      <nav aria-label="Secciones de la caja" className="bg-muted inline-flex rounded-lg p-1">
        {pestanas.map(({ href, etiqueta, icono: Icono, activa }) => (
          <Link
            key={href}
            href={href}
            aria-current={activa ? "page" : undefined}
            className={cn(
              "focus-visible:ring-ring/50 inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 text-sm font-medium outline-none focus-visible:ring-[3px] md:min-h-8",
              activa ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icono className="size-4" aria-hidden /> {etiqueta}
          </Link>
        ))}
      </nav>
    </div>
  );
}
