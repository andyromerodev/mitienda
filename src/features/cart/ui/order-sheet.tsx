"use client";

import { useReducer } from "react";
import { Button } from "@/components/ui/button";
import { HojaInferior } from "@/components/ui/hoja-inferior";
import { formatoMoneda } from "@/lib/utils";
import { enlaceWhatsapp } from "@/lib/whatsapp";
import type { OrderDraft, OrderLineRequest, PlaceOrderResult } from "../application/place-order";
import { lineDescription, subtractDiscount } from "../domain/order";
import { useCart } from "./cart-context";
import { DetailsStep } from "./details-step";
import { EmptyStep, SentStep } from "./empty-and-sent-steps";
import { ListStep } from "./list-step";
import { orderMessage } from "./order-message";
import { OrderTotal } from "./order-total";
import { INITIAL_STATE, sheetReducer } from "./sheet-reducer";

type CouponPreview = { ok: true; code: string; description: string; discount: number } | { ok: false; error: string };

const TITLES = { list: "Tu pedido", details: "Tus datos", sent: "Pedido enviado" };

/** Order sheet: bottom sheet on mobile, side panel from md. The server actions are injected. */
export function OrderSheet({
  whatsapp,
  submitOrder,
  previewCoupon,
}: {
  whatsapp: string;
  submitOrder: (draft: OrderDraft) => Promise<PlaceOrderResult>;
  previewCoupon: (input: { code: string; lines: OrderLineRequest[] }) => Promise<CouponPreview>;
}) {
  const cart = useCart();
  const [state, dispatch] = useReducer(sheetReducer, INITIAL_STATE);
  if (!cart) return null;
  const { lines, total: subtotal, currency, open, setOpen, changeQuantity, remove, clear } = cart;
  const { step, customer, sending, orderNumber, couponCode, coupon, checkingCoupon } = state;
  // If the order changed after applying the coupon, it has to be applied again.
  const appliedCoupon = coupon && Math.abs(coupon.subtotal - subtotal) < 0.005 ? coupon : null;
  const discount = appliedCoupon?.discount ?? 0;
  const total = subtractDiscount(subtotal, discount);
  const requestedLines = () => lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity }));
  const removeCoupon = () => dispatch({ type: "couponRemoved" });

  async function applyCoupon() {
    const code = couponCode.trim();
    if (!code || checkingCoupon) return;
    dispatch({ type: "couponRequested" });
    try {
      const r = await previewCoupon({ code, lines: requestedLines() });
      if (r.ok) {
        // The database subtotal may differ if a price changed: the cart one decides validity.
        dispatch({ type: "couponAccepted", coupon: { code: r.code, description: r.description, discount: r.discount, subtotal } });
      } else {
        dispatch({ type: "couponRejected", error: r.error });
      }
    } catch {
      dispatch({ type: "couponUnreachable", error: "No pudimos revisar el cupón. Revisa tu conexión." });
    }
  }

  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) dispatch({ type: "closed" });
  }

  async function send() {
    if (sending || !lines.length) return;
    dispatch({ type: "sendStarted" });
    let result: PlaceOrderResult | null = null;
    try {
      result = await submitOrder({ customer, lines: requestedLines(), coupon: appliedCoupon?.code });
    } catch {
      result = null; // server unreachable: the buyer can still order on WhatsApp
    }
    if (result && !result.ok && result.fixable) {
      dispatch({ type: "sendRejected", error: result.error });
      return;
    }
    const saved = result?.ok ? result : null;
    // A saved order uses the server discount; otherwise the one shown in the cart.
    const messageCoupon = saved ? saved.coupon : appliedCoupon && { code: appliedCoupon.code, discount, subtotal };
    const text = orderMessage({
      number: saved?.number ?? null,
      lines: saved?.items ?? lines.map((l) => ({ description: lineDescription(l.product, l.variant), quantity: l.quantity, price: l.price })),
      total: saved?.total ?? total,
      customer,
      currency,
      extras: messageCoupon
        ? [`Subtotal: ${formatoMoneda(messageCoupon.subtotal, currency)}`, `Cupón ${messageCoupon.code}: −${formatoMoneda(messageCoupon.discount, currency)}`]
        : [],
    });
    clear();
    dispatch({ type: "sendCompleted", orderNumber: saved?.number ?? null });
    // Direct navigation: Safari blocks window.open after an await.
    window.location.href = enlaceWhatsapp(whatsapp, text);
  }

  const totals = (onRemoveCoupon?: () => void) => (
    <OrderTotal total={total} subtotal={subtotal} discount={appliedCoupon} currency={currency} onRemoveCoupon={onRemoveCoupon} />
  );

  return (
    <HojaInferior
      abierta={open}
      onAbiertaChange={changeOpen}
      titulo={TITLES[step]}
      className="hoja-lateral md:top-0 md:right-0 md:bottom-0 md:left-auto md:h-dvh md:max-h-none md:max-w-md md:rounded-none md:rounded-l-2xl md:border-y-0 md:border-r-0 md:border-l"
    >
      {step === "sent" ? (
        <SentStep orderNumber={orderNumber} onClose={() => changeOpen(false)} />
      ) : lines.length === 0 ? (
        <EmptyStep onClose={() => changeOpen(false)} />
      ) : step === "list" ? (
        <ListStep
          lines={lines}
          currency={currency}
          state={state}
          appliedCoupon={appliedCoupon}
          onQuantity={changeQuantity}
          onRemove={remove}
          onCodeChange={(code) => dispatch({ type: "couponCodeChanged", code })}
          onApplyCoupon={applyCoupon}
          onRemoveCoupon={removeCoupon}
        >
          {totals()}
          <Button className="w-full" size="lg" onClick={() => dispatch({ type: "continued" })}>
            Continuar
          </Button>
        </ListStep>
      ) : (
        <DetailsStep state={state} dispatch={dispatch} onSubmit={send}>
          {totals(() => {
            removeCoupon();
            dispatch({ type: "errorDismissed" });
          })}
        </DetailsStep>
      )}
    </HojaInferior>
  );
}
