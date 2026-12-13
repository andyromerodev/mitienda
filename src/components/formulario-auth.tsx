"use client";

import { useState } from "react";
import { useAvisoValidacion } from "@/components/aviso-validacion";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TurnstileWidget } from "@/components/turnstile";

export function FormularioAuth({ modo }: { modo: "ingresar" | "registro" }) {
  const { burbuja, ...validacion } = useAvisoValidacion();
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
    const captcha = String(datos.get("cf-turnstile-response") ?? "");
    if (modo === "registro" && !captcha) {
      setCargando(false);
      setError("Completa la verificación antes de continuar.");
      return;
    }
    const res =
      modo === "registro"
        ? await authClient.signUp.email(
            { email, password, name: String(datos.get("nombre")) },
            { headers: { "x-captcha-response": captcha } },
          )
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
    <form onSubmit={enviar} className="relative space-y-4" {...validacion}>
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
      {modo === "registro" && <TurnstileWidget />}
      {error && <p className="text-destructive text-sm">{error}</p>}
      <Button type="submit" className="w-full" disabled={cargando}>
        {cargando ? "Un momento…" : modo === "registro" ? "Crear cuenta" : "Ingresar"}
      </Button>
      {burbuja}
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
    case "MISSING_RESPONSE":
    case "VERIFICATION_FAILED":
      return "No pudimos verificar que eres una persona. Inténtalo de nuevo.";
    case "PASSWORD_TOO_SHORT":
      return "La contraseña debe tener al menos 8 caracteres.";
    default:
      return mensaje ?? "Algo salió mal. Inténtalo de nuevo.";
  }
}
