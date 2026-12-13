import { ArrowLeft, Loader2, MessageCircle, XCircle } from "lucide-react";
import { useAvisoValidacion } from "@/components/aviso-validacion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { Customer, Fulfillment } from "../domain/order";
import type { OrderIntent, OrderState } from "./order-reducer";

const FULFILLMENT_OPTIONS: [Fulfillment, string][] = [
  ["delivery", "Delivery"],
  ["recojo", "Recojo en tienda"],
];

export function DetailsStep({
  state,
  dispatch,
  onSubmit,
  children,
}: {
  state: OrderState;
  dispatch: (intent: OrderIntent) => void;
  onSubmit: () => void;
  /** Order totals. */
  children: React.ReactNode;
}) {
  const { customer, sending, error } = state;
  const { burbuja: bubble, ...validation } = useAvisoValidacion();
  // Free text fields only; fulfillment has its own buttons.
  const change = (field: Exclude<keyof Customer, "fulfillment">) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    dispatch({ type: "customerChanged", field, value: e.target.value });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="relative space-y-4 pb-2"
      {...validation}
    >
      <button
        type="button"
        onClick={() => dispatch({ type: "wentBack" })}
        className="text-muted-foreground hover:text-foreground -my-2 inline-flex min-h-11 items-center gap-1 text-sm"
      >
        <ArrowLeft className="size-4" aria-hidden /> Volver al pedido
      </button>
      <div className="space-y-2">
        <Label htmlFor="pedido-nombre">Nombre</Label>
        <Input id="pedido-nombre" name="nombre" required maxLength={80} autoComplete="name" value={customer.name} onChange={change("name")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="pedido-telefono">
          Teléfono <span className="text-muted-foreground font-normal">(opcional)</span>
        </Label>
        <Input id="pedido-telefono" name="telefono" type="tel" inputMode="tel" maxLength={30} autoComplete="tel" value={customer.phone} onChange={change("phone")} />
      </div>
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm leading-none font-medium">Entrega</legend>
        <div role="radiogroup" aria-label="Entrega" className="bg-muted grid grid-cols-2 gap-1 rounded-lg p-1">
          {FULFILLMENT_OPTIONS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={customer.fulfillment === value}
              onClick={() => dispatch({ type: "customerChanged", field: "fulfillment", value })}
              className={cn(
                "min-h-11 rounded-md px-3 text-sm font-medium transition-colors md:min-h-9",
                customer.fulfillment === value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      {customer.fulfillment === "delivery" && (
        <div className="space-y-2">
          <Label htmlFor="pedido-direccion">Dirección de entrega</Label>
          <Input
            id="pedido-direccion"
            name="direccion"
            required
            maxLength={300}
            autoComplete="street-address"
            placeholder="Calle, número, referencia"
            data-mensaje="Escribe la dirección de entrega"
            value={customer.address}
            onChange={change("address")}
          />
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="pedido-nota">
          Nota <span className="text-muted-foreground font-normal">(opcional)</span>
        </Label>
        <Textarea id="pedido-nota" name="nota" maxLength={500} rows={2} value={customer.note} onChange={change("note")} />
      </div>
      {children}
      {error && (
        <p role="alert" className="text-destructive flex items-center gap-1.5 text-sm">
          <XCircle className="size-4 shrink-0" /> {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={sending} aria-busy={sending} className="w-full bg-green-700 text-white hover:bg-green-800">
        {sending ? <Loader2 className="animate-spin" /> : <MessageCircle className="size-5" aria-hidden />}
        {sending ? "Enviando…" : "Enviar pedido por WhatsApp"}
      </Button>
      {bubble}
    </form>
  );
}
