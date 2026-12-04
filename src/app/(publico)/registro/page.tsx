import Link from "next/link";
import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormularioAuth } from "@/components/formulario-auth";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function Registro() {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Crear cuenta</CardTitle>
          <CardDescription>Luego creas tu tienda o te unes a una como empleado.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormularioAuth modo="registro" />
          <p className="text-muted-foreground text-center text-sm">
            ¿Ya tienes cuenta?{" "}
            <Link href="/ingresar" className="text-foreground underline">
              Ingresa
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
