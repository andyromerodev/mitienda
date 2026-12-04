import Link from "next/link";
import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormularioAuth } from "@/components/formulario-auth";

export const metadata: Metadata = { title: "Ingresar" };

export default function Ingresar() {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Ingresar</CardTitle>
          <CardDescription>Entra al panel de tu tienda.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormularioAuth modo="ingresar" />
          <p className="text-center text-sm">
            <Link href="/olvide-contrasena" className="text-muted-foreground hover:text-foreground underline">
              ¿Olvidaste tu contraseña?
            </Link>
          </p>
          <p className="text-muted-foreground text-center text-sm">
            ¿No tienes cuenta?{" "}
            <Link href="/registro" className="text-foreground underline">
              Regístrate
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
