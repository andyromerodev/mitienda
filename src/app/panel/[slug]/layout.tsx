import { getCountryConfig } from "@/lib/countries";
import Link from "next/link";
import { AlertTriangle, Clock, ExternalLink } from "lucide-react";
import { diasParaVencer, requireMiembro, suscripcionVigente } from "@/lib/acceso";
import { enlaceSoporte } from "@/lib/contacto";
import { urlTienda } from "@/lib/dominio";
import { formatoFecha } from "@/lib/utils";
import { NavPanel } from "@/components/nav-panel";
import { BarraPanel } from "@/components/barra-panel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { contarPedidosPendientes } from "@/lib/consultas";
import { isPanelAccessible } from "@/features/store-approval/domain/store-approval";

export default async function TiendaLayout({ children, params }: LayoutProps<"/panel/[slug]">) {
  const { slug } = await params;
  const { tienda, rol, usuario } = await requireMiembro(slug, undefined, { allowPending: true });

  if (!isPanelAccessible(tienda.estado)) {
    const soporte = enlaceSoporte(`Hola, solicité la tienda "${tienda.nombre}" (${tienda.slug}) y quiero consultar su estado.`);
    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 items-center p-4">
        <Card className="w-full">
          <CardHeader className="text-center">
            <div className="bg-muted mx-auto mb-2 flex size-12 items-center justify-center rounded-full">
              <Clock className="text-muted-foreground size-6" aria-hidden />
            </div>
            <CardTitle>Solicitud en revisión</CardTitle>
            <CardDescription>
              Tu solicitud para «{tienda.nombre}» está en revisión. Te avisaremos por correo cuando sea aprobada.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-3">
            <Button asChild className="w-full">
              <a href={soporte} target="_blank" rel="noreferrer">
                Consultar por WhatsApp
              </a>
            </Button>
            <Link href="/panel" className="text-muted-foreground hover:text-foreground text-sm underline">
              Volver a mis tiendas
            </Link>
          </CardContent>
        </Card>
      </main>
    );
  }

  const vigente = suscripcionVigente(tienda);
  const diasRestantes = diasParaVencer(tienda);
  const pedidosPendientes = await contarPedidosPendientes(tienda.id);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 md:flex-row">
      <aside className="md:w-56 md:shrink-0">
        <div className="flex items-center justify-between gap-2 md:mb-4 md:block">
          <p className="min-w-0 truncate font-semibold">{tienda.nombre}</p>
          <a
            href={urlTienda(tienda.slug)}
            target="_blank"
            rel="noreferrer"
            className="text-muted-foreground hover:text-foreground -my-2 inline-flex min-h-11 items-center gap-1 text-sm md:my-0 md:min-h-0 md:text-xs"
          >
            Ver vitrina <ExternalLink className="size-3" aria-hidden />
            <span className="sr-only"> (se abre en otra pestaña)</span>
          </a>
        </div>
        <NavPanel slug={slug} rol={rol} pedidosPendientes={pedidosPendientes} />
      </aside>
      <div className="min-w-0 flex-1 space-y-4">
        {!vigente && (
          <Aviso>
            Tu plan venció el {formatoFecha(tienda.planVenceEn, getCountryConfig(tienda.pais).timeZone)}. Tu vitrina no está visible.{" "}
            <Link className="underline" href={`/panel/${slug}/suscripcion`}>
              Renueva con Yape
            </Link>
          </Aviso>
        )}
        {vigente && diasRestantes <= 5 && (
          <Aviso>
            {tienda.estado === "prueba" ? "Tu prueba gratis" : "Tu plan"} vence en {diasRestantes}{" "}
            {diasRestantes === 1 ? "día" : "días"}.{" "}
            <Link className="underline" href={`/panel/${slug}/suscripcion`}>
              Pagar con Yape
            </Link>
          </Aviso>
        )}
        {children}
      </div>
      <BarraPanel
        slug={slug}
        rol={rol}
        esAdmin={Boolean(usuario.esAdmin)}
        urlVitrina={urlTienda(tienda.slug)}
        pedidosPendientes={pedidosPendientes}
      />
    </div>
  );
}

function Aviso({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>{children}</p>
    </div>
  );
}
