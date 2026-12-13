"use client";

import { useState } from "react";
import { useAvisoValidacion } from "@/components/aviso-validacion";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TurnstileWidget } from "@/components/turnstile";

export function FormularioOlvide() {
  const { burbuja, ...validacion } = useAvisoValidacion();
  const [error, setError] = useState<string | null>(null);
  const [enviado, setEnviado] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const datos = new FormData(e.currentTarget);
    const email = String(datos.get("email")).trim();
    const captcha = String(datos.get("cf-turnstile-response") ?? "");
    if (!captcha) {
      setError("Completa la verificación antes de continuar.");
      return;
    }
    setCargando(true);
    const res = await authClient.requestPasswordReset(
      { email, redirectTo: "/restablecer-contrasena" },
      { headers: { "x-captcha-response": captcha } },
    );
    setCargando(false);
    if (res.error) {
      setError(
        res.error.status === 429
          ? "Hiciste muchos pedidos seguidos. Espera un minuto e inténtalo de nuevo."
          : res.error.code === "MISSING_RESPONSE" || res.error.code === "VERIFICATION_FAILED"
            ? "No pudimos verificar que eres una persona. Inténtalo de nuevo."
            : "Algo salió mal. Inténtalo de nuevo.",
      );
      return;
    }
    setEnviado(email);
  }

  if (enviado) {
    return (
      <div className="space-y-2 text-sm" role="status">
        <p>
          Si existe una cuenta con <strong>{enviado}</strong>, te enviamos un enlace para elegir una nueva
          contraseña. Vence en 1 hora.
        </p>
        <p className="text-muted-foreground">Revisa también la carpeta de spam o promociones.</p>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="relative space-y-4" {...validacion}>
      <div className="space-y-2">
        <Label htmlFor="email">Correo de tu cuenta</Label>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <TurnstileWidget />
      {error && <p className="text-destructive text-sm">{error}</p>}
      <Button type="submit" className="w-full" disabled={cargando}>
        {cargando ? "Enviando…" : "Enviar enlace"}
      </Button>
      {burbuja}
    </form>
  );
}
