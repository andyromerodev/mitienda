import type { Metadata } from "next";
import { requireMiembro } from "@/lib/acceso";
import { urlTienda } from "@/lib/dominio";
import { CARTEL, matrizQr, svgCartel, svgQr } from "@/lib/cartel-qr";
import { CompartirTienda } from "@/components/compartir-tienda";

export const metadata: Metadata = { title: "Compartir" };

export default async function Compartir({ params }: PageProps<"/panel/[slug]/compartir">) {
  const { slug } = await params;
  const { tienda } = await requireMiembro(slug);
  const url = urlTienda(tienda.slug);
  // El QR se arma aquí: el navegador recibe un SVG listo, sin librerías extra.
  const qr = matrizQr(url);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Compartir tu tienda</h1>
        <p className="text-muted-foreground text-sm">Tu enlace y un cartel con código QR para que más clientes vean tu catálogo.</p>
      </div>
      <CompartirTienda
        nombre={tienda.nombre}
        url={url}
        archivo={tienda.slug}
        cartel={{ svg: svgCartel({ nombre: tienda.nombre, direccion: url.replace(/^https?:\/\//, ""), qr }), ...CARTEL }}
        qr={{ svg: svgQr(qr), lado: 1024 }}
      />
    </div>
  );
}
