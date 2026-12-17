import Link from "next/link";
import type { Metadata } from "next";
import { enlaceSoporte } from "@/lib/contacto";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: "Información sobre los datos que recopila MiTienda, cómo se usan y cómo eliminar tu cuenta.",
};

export default function PrivacidadPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <article className="space-y-8">
        <header className="space-y-2 border-b pb-6">
          <h1 className="text-3xl font-bold tracking-tight">Política de privacidad</h1>
          <p className="text-muted-foreground text-sm">Última actualización: 17 de diciembre de 2026</p>
          <p className="text-muted-foreground text-sm">
            Esta política describe qué datos trata MiTienda en su sitio web y aplicaciones móviles, para qué se usan y
            cómo puedes eliminarlos.
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">1. Responsable</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">
            El responsable del tratamiento es <strong>MiTienda</strong>. Para cualquier consulta sobre privacidad o
            gestión de tus datos, puedes escribirnos por{" "}
            <a
              href={enlaceSoporte("Hola, tengo una consulta sobre privacidad en MiTienda.")}
              target="_blank"
              rel="noreferrer"
              className="text-foreground font-medium underline underline-offset-4"
            >
              WhatsApp de soporte
            </a>
            .
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">2. Datos que recopilamos</h2>
          <ul className="text-muted-foreground list-disc space-y-2 pl-5 text-sm leading-relaxed">
            <li>
              <strong>Datos de cuenta:</strong> nombre, correo electrónico, contraseña (almacenada de forma cifrada
              mediante hash, nunca en texto plano) y datos técnicos de sesión (dirección IP y agente de usuario) para
              mantener tu sesión activa y proteger los accesos contra abuso.
            </li>
            <li>
              <strong>Listas guardadas:</strong> tus productos favoritos y las líneas de tu carrito sincronizadas con tu
              cuenta cuando inicias sesión. Si no inicias sesión, estas listas permanecen únicamente en tu dispositivo.
            </li>
            <li>
              <strong>Pedidos:</strong> cuando envías un pedido a una tienda, recopilamos tu nombre, teléfono, dirección
              de entrega (si corresponde) y nota opcional, los cuales se entregan directamente a la tienda receptora
              para gestionar tu compra.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">3. Proveedores e infraestructura</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Para operar el servicio utilizamos exclusivamente los siguientes proveedores técnicos:
          </p>
          <ul className="text-muted-foreground list-disc space-y-2 pl-5 text-sm leading-relaxed">
            <li>
              <strong>Cloudflare:</strong> alojamiento de la aplicación web y API, protección contra bots (Turnstile),
              control de límites de intentos y almacenamiento de imágenes (R2).
            </li>
            <li>
              <strong>Neon:</strong> base de datos PostgreSQL donde se almacenan cuentas, sesiones, catálogos,
              favoritos, carritos y pedidos.
            </li>
            <li>
              <strong>Brevo:</strong> envío de correos electrónicos transaccionales, como el enlace para restablecer tu
              contraseña.
            </li>
            <li>
              <strong>WhatsApp:</strong> canal para enviar pedidos a las tiendas que habilitan esta vía y para atención de
              soporte.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">4. Eliminación de cuenta y datos</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Puedes eliminar tu cuenta desde la app (en Ajustes → Cuenta) o directamente en la web desde la página{" "}
            <Link href="/eliminar-cuenta" className="text-foreground font-medium underline underline-offset-4">
              Eliminar cuenta
            </Link>
            . Al confirmar la eliminación:
          </p>
          <ul className="text-muted-foreground list-disc space-y-2 pl-5 text-sm leading-relaxed">
            <li>Se eliminan tu cuenta, tus sesiones activas, tus favoritos y tu carrito sincronizados.</li>
            <li>
              Los pedidos que ya enviaste permanecen en el historial de la tienda que los recibió para su gestión
              comercial, desvinculados de tu cuenta.
            </li>
          </ul>
        </section>
      </article>
    </main>
  );
}
