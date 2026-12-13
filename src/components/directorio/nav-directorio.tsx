"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function NavDirectorio({ enlaces }: { enlaces: { href: string; texto: string; icono: React.ReactNode }[] }) {
  const ruta = usePathname();
  return (
    <nav className="bg-muted flex rounded-lg p-1">
      {enlaces.map((e) => {
        const activo = ruta.startsWith(e.href);
        return (
          <Link
            key={e.href}
            href={e.href}
            aria-current={activo ? "page" : undefined}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors",
              activo ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {e.icono}
            {e.texto}
          </Link>
        );
      })}
    </nav>
  );
}
