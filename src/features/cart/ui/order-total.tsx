import { formatoMoneda } from "@/lib/utils";

export function OrderTotal({
  total,
  subtotal,
  discount,
  currency,
  onRemoveCoupon,
}: {
  total: number;
  subtotal: number;
  discount: { code: string; discount: number } | null;
  currency: string;
  onRemoveCoupon?: () => void;
}) {
  return (
    <div className="space-y-1 border-t pt-3">
      {discount && (
        <>
          <div className="text-muted-foreground flex justify-between text-sm">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatoMoneda(subtotal, currency)}</span>
          </div>
          <div className="text-success flex justify-between text-sm">
            <span className="flex items-center gap-1">
              Cupón {discount.code}
              {onRemoveCoupon && (
                <button
                  type="button"
                  onClick={onRemoveCoupon}
                  className="text-muted-foreground hover:text-foreground -my-3 inline-flex min-h-11 items-center px-1 text-xs underline md:min-h-0"
                >
                  Quitar
                </button>
              )}
            </span>
            <span className="tabular-nums">−{formatoMoneda(discount.discount, currency)}</span>
          </div>
        </>
      )}
      <div className="flex items-baseline justify-between">
        <span className="text-muted-foreground text-sm">Total</span>
        <span className="text-xl font-semibold tabular-nums">{formatoMoneda(total, currency)}</span>
      </div>
    </div>
  );
}
