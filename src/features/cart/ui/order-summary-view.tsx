import Link from "next/link";
import { formatoMoneda } from "@/lib/utils";

/** Sticky summary of the order. Sits just above the mobile bottom bar. */
export function OrderSummaryView({
  units,
  total,
  currency,
  href,
}: {
  units: number;
  total: number;
  currency: string;
  href: string;
}) {
  if (units <= 0) return null;
  return (
    <div className="pointer-events-none sticky bottom-[var(--barra-inferior)] z-30 px-4 py-3">
      <Link
        href={href}
        className="bg-primary text-primary-foreground focus-visible:ring-ring/50 pointer-events-auto mx-auto flex min-h-12 w-full max-w-lg items-center justify-between gap-3 rounded-full px-5 text-sm shadow-lg outline-none focus-visible:ring-[3px]"
      >
        <span>
          {units} {units === 1 ? "producto" : "productos"}
          <span className="ml-3 font-semibold tabular-nums">{formatoMoneda(total, currency)}</span>
        </span>
        <span className="font-medium">Ver pedido</span>
      </Link>
    </div>
  );
}
