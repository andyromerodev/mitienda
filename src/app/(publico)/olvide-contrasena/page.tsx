import Link from "next/link";
import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormularioOlvide } from "@/components/formulario-olvide";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function OlvideContrasena() {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>¿Olvidaste tu contraseña?</CardTitle>
          <CardDescription>Escribe tu correo y te enviamos un enlace para elegir una nueva.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormularioOlvide />
          <p className="text-muted-foreground text-center text-sm">
            <Link href="/ingresar" className="text-foreground underline">
              Volver a ingresar
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
