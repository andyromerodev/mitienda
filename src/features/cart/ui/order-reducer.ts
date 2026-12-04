import type { Customer } from "../domain/order";

/** MVI for the order screen: immutable state, intents and a pure reducer. */

export type Step = "list" | "details" | "sent";

/** Coupon shown in the cart; valid while the subtotal does not change. */
export type AppliedCoupon = { code: string; description: string; discount: number; subtotal: number };

export type OrderState = {
  step: Step;
  customer: Customer;
  /** Kept apart from `step`: the buyer can go back or leave the screen while sending. */
  sending: boolean;
  error: string | null;
  orderNumber: number | null;
  couponCode: string;
  coupon: AppliedCoupon | null;
  couponError: string | null;
  checkingCoupon: boolean;
};

type CustomerChanged = {
  [K in keyof Customer]: { type: "customerChanged"; field: K; value: Customer[K] };
}[keyof Customer];

export type OrderIntent =
  | CustomerChanged
  | { type: "continued" }
  | { type: "wentBack" }
  | { type: "closed" }
  | { type: "couponCodeChanged"; code: string }
  | { type: "couponRequested" }
  | { type: "couponAccepted"; coupon: AppliedCoupon }
  | { type: "couponRejected"; error: string }
  | { type: "couponUnreachable"; error: string }
  | { type: "couponRemoved" }
  | { type: "sendStarted" }
  | { type: "sendRejected"; error: string }
  | { type: "sendCompleted"; orderNumber: number | null }
  | { type: "errorDismissed" };

export const INITIAL_STATE: OrderState = {
  step: "list",
  customer: { name: "", phone: "", fulfillment: "recojo", address: "", note: "" },
  sending: false,
  error: null,
  orderNumber: null,
  couponCode: "",
  coupon: null,
  couponError: null,
  checkingCoupon: false,
};

const NO_COUPON = { coupon: null, couponCode: "", couponError: null };

export function orderReducer(state: OrderState, intent: OrderIntent): OrderState {
  switch (intent.type) {
    case "customerChanged":
      return { ...state, customer: { ...state.customer, [intent.field]: intent.value } };
    case "continued":
      return { ...state, step: "details" };
    case "wentBack":
      return { ...state, step: "list" };
    case "closed":
      // The next visit to the screen, it starts on the list.
      return { ...state, step: "list", error: null };
    case "couponCodeChanged":
      return { ...state, couponCode: intent.code, couponError: null };
    case "couponRequested":
      return { ...state, checkingCoupon: true, couponError: null };
    case "couponAccepted":
      return { ...state, coupon: intent.coupon, couponCode: intent.coupon.code, checkingCoupon: false };
    case "couponRejected":
      return { ...state, coupon: null, couponError: intent.error, checkingCoupon: false };
    case "couponUnreachable":
      return { ...state, couponError: intent.error, checkingCoupon: false };
    case "couponRemoved":
      return { ...state, ...NO_COUPON };
    case "sendStarted":
      return { ...state, sending: true, error: null };
    case "sendRejected":
      return { ...state, sending: false, error: intent.error };
    case "sendCompleted":
      // Name, phone and address are kept for the next order; the note is not.
      return { ...state, ...NO_COUPON, step: "sent", orderNumber: intent.orderNumber, sending: false, customer: { ...state.customer, note: "" } };
    case "errorDismissed":
      return { ...state, error: null };
  }
}
