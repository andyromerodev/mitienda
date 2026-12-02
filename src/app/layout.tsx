import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "./globals.css";
import { BarraNavegacion } from "@/components/barra-navegacion";

export const metadata: Metadata = {
  title: { default: "MiTienda", template: "%s · MiTienda" },
  description: "Tu tienda en línea con catálogo, inventario y ventas.",
};

// viewportFit "cover": el contenido llega bajo el notch y la barra de inicio, y los
// env(safe-area-inset-*) devuelven sus medidas. Sin maximumScale: el zoom sigue permitido.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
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
