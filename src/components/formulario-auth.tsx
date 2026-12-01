"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function FormularioAuth({ modo }: { modo: "ingresar" | "registro" }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setCargando(true);
    const datos = new FormData(e.currentTarget);
    const email = String(datos.get("email"));
    const password = String(datos.get("password"));
    const res =
      modo === "registro"
        ? await authClient.signUp.email({ email, password, name: String(datos.get("nombre")) })
        : await authClient.signIn.email({ email, password });
    setCargando(false);
    if (res.error) {
      setError(traducirError(res.error.code, res.error.message));
      return;
    }
    router.push("/panel");
    router.refresh();
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      {modo === "registro" && (
        <div className="space-y-2">
          <Label htmlFor="nombre">Nombre</Label>
          <Input id="nombre" name="nombre" required autoComplete="name" />
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="email">Correo</Label>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Contraseña</Label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={modo === "registro" ? "new-password" : "current-password"}
        />
      </div>
      {error && <p className="text-destructive text-sm">{error}</p>}
      <Button type="submit" className="w-full" disabled={cargando}>
        {cargando ? "Un momento…" : modo === "registro" ? "Crear cuenta" : "Ingresar"}
      </Button>
    </form>
  );
}

function traducirError(codigo?: string, mensaje?: string) {
  switch (codigo) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "Correo o contraseña incorrectos.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "Ya existe una cuenta con ese correo.";
    case "PASSWORD_TOO_SHORT":
      return "La contraseña debe tener al menos 8 caracteres.";
    default:
      return mensaje ?? "Algo salió mal. Inténtalo de nuevo.";
  }
}
