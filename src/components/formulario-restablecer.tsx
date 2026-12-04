"use client";

import { useState } from "react";
import { useAvisoValidacion } from "@/components/aviso-validacion";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function FormularioRestablecer({ token }: { token: string }) {
  const { burbuja, ...validacion } = useAvisoValidacion();
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);
  const [cargando, setCargando] = useState(false);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const datos = new FormData(e.currentTarget);
    const nueva = String(datos.get("password"));
    if (nueva !== String(datos.get("confirmar"))) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setCargando(true);
    const res = await authClient.resetPassword({ newPassword: nueva, token });
    setCargando(false);
    if (res.error) {
      setError(
        res.error.code === "INVALID_TOKEN"
          ? "El enlace ya no sirve (venció o ya se usó). Pide uno nuevo."
          : res.error.code === "PASSWORD_TOO_SHORT"
            ? "La contraseña debe tener al menos 8 caracteres."
            : (res.error.message ?? "Algo salió mal. Inténtalo de nuevo."),
      );
      return;
    }
    setListo(true);
  }

  if (listo) {
    return (
      <div className="space-y-4 text-sm" role="status">
        <p>Listo, tu contraseña cambió. Por seguridad cerramos las sesiones abiertas en otros equipos.</p>
        <Button asChild className="w-full">
          <Link href="/ingresar">Ingresar</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="relative space-y-4" {...validacion}>
      <div className="space-y-2">
        <Label htmlFor="password">Nueva contraseña</Label>
        <Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirmar">Repite la contraseña</Label>
        <Input id="confirmar" name="confirmar" type="password" required minLength={8} autoComplete="new-password" />
      </div>
      {error && <p className="text-destructive text-sm">{error}</p>}
      <Button type="submit" className="w-full" disabled={cargando}>
        {cargando ? "Guardando…" : "Guardar contraseña"}
      </Button>
      {burbuja}
    </form>
  );
}
