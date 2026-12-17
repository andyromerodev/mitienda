"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type DeleteAccountFormState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success"; message: string };

export type DeleteAccountFormAction = (
  prevState: DeleteAccountFormState,
  formData: FormData,
) => Promise<DeleteAccountFormState>;

const INITIAL_STATE: DeleteAccountFormState = { status: "idle" };

/** Client wrapper for pending, error, and confirmation state on /eliminar-cuenta. */
export function DeleteAccountForm({ action }: { action: DeleteAccountFormAction }) {
  const [state, formAction, isPending] = useActionState(action, INITIAL_STATE);

  if (state.status === "success") {
    return (
      <div
        role="status"
        className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950"
      >
        <p className="font-medium">Cuenta eliminada</p>
        <p className="mt-1">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="delete-email">Correo</Label>
        <Input
          id="delete-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="tu@correo.com"
          disabled={isPending}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="delete-password">Contraseña</Label>
        <Input
          id="delete-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          disabled={isPending}
        />
      </div>

      <label className="flex items-start gap-2.5 text-sm leading-snug">
        <input
          type="checkbox"
          name="confirm"
          required
          disabled={isPending}
          className="mt-0.5 size-4 shrink-0 rounded border"
        />
        <span>Entiendo que no se puede deshacer.</span>
      </label>

      {state.status === "error" && (
        <p role="alert" className="text-destructive text-sm font-medium">
          {state.message}
        </p>
      )}

      <Button type="submit" variant="destructive" className="w-full" disabled={isPending}>
        {isPending ? "Eliminando cuenta…" : "Eliminar mi cuenta"}
      </Button>
    </form>
  );
}
