import Link from "next/link";
import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DeleteAccountForm } from "@/features/account/ui/delete-account-form";
import { enlaceSoporte } from "@/lib/contacto";
import { requestAccountDeletion } from "./actions";

export const metadata: Metadata = {
  title: "Eliminar cuenta",
  description: "Solicita la eliminación permanente de tu cuenta y datos personales en MiTienda.",
};

export default function EliminarCuentaPage() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-10 pb-24">
      <Card>
        <CardHeader>
          <CardTitle>Eliminar cuenta</CardTitle>
          <CardDescription>
            Puedes eliminar tu cuenta de MiTienda directamente desde aquí sin necesidad de usar la app.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-muted/50 space-y-2 rounded-lg border p-3.5 text-sm">
            <p className="font-medium">Qué ocurre al eliminar tu cuenta:</p>
            <ul className="text-muted-foreground list-disc space-y-1 pl-5">
              <li>Se eliminan de forma permanente tu cuenta, tus sesiones activas, tus favoritos y tu carrito sincronizados.</li>
              <li>Los pedidos ya enviados permanecen en la tienda que los recibió para su atención, desvinculados de tu cuenta.</li>
              <li>Si administras una tienda, debes escribir a soporte antes de poder eliminar tu cuenta.</li>
            </ul>
          </div>

          <DeleteAccountForm action={requestAccountDeletion} />

          <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-sm">
            <Link href="/olvide-contrasena" className="text-foreground underline underline-offset-4">
              ¿Olvidaste tu contraseña?
            </Link>
            <a
              href={enlaceSoporte("Hola, necesito ayuda para eliminar mi cuenta en MiTienda.")}
              target="_blank"
              rel="noreferrer"
              className="text-foreground underline underline-offset-4"
            >
              Contactar soporte
            </a>
          </div>
          <p className="text-muted-foreground text-center text-xs">
            Consulta también nuestra{" "}
            <Link href="/privacidad" className="text-foreground underline underline-offset-4">
              Política de privacidad
            </Link>
            .
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
