import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { BarraNavegacion } from "@/components/barra-navegacion";

export const metadata: Metadata = {
  title: { default: "MiTienda", template: "%s · MiTienda" },
  description: "Tu tienda en línea con catálogo, inventario y ventas.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <Suspense>
          <BarraNavegacion />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
