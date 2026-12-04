import { Loader2, Minus, Plus, TicketPercent, Trash2, X, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatoMoneda } from "@/lib/utils";
import { lineCap } from "../domain/cart";
import { linesTotal, type CartLine } from "../domain/order";
import type { AppliedCoupon, OrderState } from "./order-reducer";

export function ListStep({
  lines,
  currency,
  state,
  appliedCoupon,
  onQuantity,
  onRemove,
  onCodeChange,
  onApplyCoupon,
  onRemoveCoupon,
  children,
}: {
  lines: CartLine[];
  currency: string;
  state: OrderState;
  appliedCoupon: AppliedCoupon | null;
  onQuantity: (variantId: string, quantity: number) => void;
  onRemove: (variantId: string) => void;
  onCodeChange: (code: string) => void;
  onApplyCoupon: () => void;
  onRemoveCoupon: () => void;
  /** Totals and the continue button. */
  children: React.ReactNode;
}) {
  const { coupon, couponCode, couponError, checkingCoupon } = state;
  return (
    <div className="space-y-4 pb-2">
      <ul className="divide-y">
        {lines.map((l) => (
          <li key={l.variantId} className="flex gap-3 py-3">
            {l.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={l.photo} alt="" className="bg-muted size-16 shrink-0 rounded-md object-cover" />
            ) : (
              <div className="bg-muted size-16 shrink-0 rounded-md" />
            )}
            <div className="min-w-0 flex-1 space-y-1">
              <p className="line-clamp-2 text-sm font-medium break-words">{l.product}</p>
              {l.variant && <p className="text-muted-foreground text-xs">{l.variant}</p>}
              <p className="text-sm">
                {formatoMoneda(l.price, currency)}
                {l.compareAtPrice && (
                  <s className="text-muted-foreground ml-1.5 text-xs">
                    <span className="sr-only">Antes </span>
                    {formatoMoneda(l.compareAtPrice, currency)}
                  </s>
                )}
              </p>
              <div className="flex items-center justify-between gap-2">
                <div role="group" aria-label={`Cantidad de ${l.product}`} className="flex items-center rounded-md border">
                  <button
                    type="button"
                    aria-label="Quitar uno"
                    disabled={l.quantity <= 1}
                    onClick={() => onQuantity(l.variantId, l.quantity - 1)}
                    className="hover:bg-muted flex size-11 items-center justify-center rounded-l-md disabled:opacity-40 md:size-9"
                  >
                    <Minus className="size-4" />
                  </button>
                  <span className="w-8 text-center text-sm font-medium tabular-nums" aria-live="polite">
                    {l.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Agregar uno"
                    disabled={l.quantity >= lineCap(l)}
                    onClick={() => onQuantity(l.variantId, l.quantity + 1)}
                    className="hover:bg-muted flex size-11 items-center justify-center rounded-r-md disabled:opacity-40 md:size-9"
                  >
                    <Plus className="size-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(l.variantId)}
                  aria-label={`Quitar ${l.product} del pedido`}
                  className="text-muted-foreground hover:text-destructive hover:bg-muted flex size-11 items-center justify-center rounded-md md:size-9"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
            <p className="shrink-0 text-sm font-semibold tabular-nums">{formatoMoneda(linesTotal([l]), currency)}</p>
          </li>
        ))}
      </ul>
      <div className="space-y-2 border-t pt-3">
        {appliedCoupon ? (
          <div className="bg-success/10 flex items-center gap-2 rounded-md px-3 py-2 text-sm">
            <TicketPercent className="text-success size-4 shrink-0" aria-hidden />
            <p className="min-w-0 flex-1">
              <span className="font-mono font-semibold">{appliedCoupon.code}</span>{" "}
              <span className="text-muted-foreground">· {appliedCoupon.description}</span>
            </p>
            <button
              type="button"
              onClick={onRemoveCoupon}
              aria-label={`Quitar el cupón ${appliedCoupon.code}`}
              className="text-muted-foreground hover:text-foreground -my-2 -mr-2 flex size-11 items-center justify-center rounded-md md:size-9"
            >
              <X className="size-4" />
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onApplyCoupon();
            }}
            className="flex gap-2"
          >
            <Label htmlFor="pedido-cupon" className="sr-only">
              Cupón de descuento
            </Label>
            <Input
              id="pedido-cupon"
              value={couponCode}
              onChange={(e) => onCodeChange(e.target.value)}
              placeholder={coupon ? `Vuelve a aplicar ${coupon.code}` : "¿Tienes un cupón?"}
              maxLength={40}
              autoComplete="off"
              autoCapitalize="characters"
              aria-invalid={!!couponError}
              aria-describedby={couponError ? "pedido-cupon-error" : undefined}
              className="font-mono uppercase placeholder:font-sans placeholder:normal-case"
            />
            <Button type="submit" variant="outline" disabled={!couponCode.trim() || checkingCoupon} aria-busy={checkingCoupon}>
              {checkingCoupon ? <Loader2 className="animate-spin" /> : "Aplicar"}
            </Button>
          </form>
        )}
        {couponError && (
          <p id="pedido-cupon-error" role="alert" className="text-destructive flex items-center gap-1.5 text-sm">
            <XCircle className="size-4 shrink-0" /> {couponError}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}
