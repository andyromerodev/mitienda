import Link from "next/link";
import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormularioRestablecer } from "@/components/formulario-restablecer";

export const metadata: Metadata = { title: "Nueva contraseña", robots: { index: false } };

export default async function RestablecerContrasena({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await searchParams;
  const valido = typeof token === "string" && token.length > 0 && !error;
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Elige una nueva contraseña</CardTitle>
          {valido && <CardDescription>Usa al menos 8 caracteres.</CardDescription>}
        </CardHeader>
        <CardContent className="space-y-4">
          {valido ? (
            <FormularioRestablecer token={token} />
          ) : (
            <p className="text-sm">
              Este enlace ya no sirve: venció o ya se usó.{" "}
              <Link href="/olvide-contrasena" className="underline">
                Pide uno nuevo
              </Link>
              .
            </p>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
