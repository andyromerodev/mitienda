import Link from "next/link";
import { Boxes, Store, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Inicio() {
  return (
    <main className="flex-1">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <span className="text-lg font-semibold">MiTienda</span>
        <nav className="flex gap-2">
          <Button variant="ghost" asChild>
            <Link href="/ingresar">Ingresar</Link>
          </Button>
          <Button asChild>
            <Link href="/registro">Crear mi tienda</Link>
          </Button>
        </nav>
      </header>
      <section className="mx-auto max-w-5xl px-4 py-16 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Tu negocio en línea, con inventario incluido</h1>
        <p className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg">
          Del minimarket a los repuestos de moto: muestra tus productos en tu propia página, controla tu stock y registra
          tus ventas desde el celular.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Button size="lg" asChild>
            <Link href="/registro">Empieza gratis 14 días</Link>
          </Button>
        </div>
      </section>
      <section className="mx-auto grid max-w-5xl gap-6 px-4 pb-24 sm:grid-cols-3">
        {[
          { icon: Store, titulo: "Tu vitrina", texto: "Una página propia en tutienda.mitienda.pe con tu catálogo y pedidos por WhatsApp." },
          { icon: Boxes, titulo: "Inventario real", texto: "Cada entrada, salida y venta queda registrada. Sabes cuánto tienes y qué reponer." },
          { icon: Smartphone, titulo: "Pago con Yape", texto: "Paga tu plan por Yape, sube el comprobante y lo activamos." },
        ].map(({ icon: Icon, titulo, texto }) => (
          <div key={titulo} className="rounded-xl border p-6">
            <Icon className="size-6" />
            <h2 className="mt-3 font-semibold">{titulo}</h2>
            <p className="text-muted-foreground mt-1 text-sm">{texto}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
