import assert from "node:assert/strict";
import { test } from "node:test";
import { INITIAL_STATE, orderReducer, type OrderIntent } from "./order-reducer";

const apply = (...intents: OrderIntent[]) => intents.reduce(orderReducer, INITIAL_STATE);
const coupon = { code: "VERANO10", description: "10% de descuento", discount: 2, subtotal: 20 };

test("starts on the list with empty customer data", () => {
  assert.equal(INITIAL_STATE.step, "list");
  assert.equal(INITIAL_STATE.customer.fulfillment, "recojo");
  assert.equal(INITIAL_STATE.sending, false);
});

test("moves between list and details steps", () => {
  assert.equal(apply({ type: "continued" }).step, "details");
  assert.equal(apply({ type: "continued" }, { type: "wentBack" }).step, "list");
});

test("edits one customer field at a time", () => {
  const s = apply({ type: "customerChanged", field: "name", value: "Ana" }, { type: "customerChanged", field: "fulfillment", value: "delivery" });
  assert.deepEqual([s.customer.name, s.customer.fulfillment, s.customer.note], ["Ana", "delivery", ""]);
});

test("applies a coupon and normalizes the typed code", () => {
  const s = apply({ type: "couponCodeChanged", code: "verano 10" }, { type: "couponRequested" });
  assert.equal(s.checkingCoupon, true);
  const accepted = orderReducer(s, { type: "couponAccepted", coupon });
  assert.deepEqual([accepted.coupon, accepted.couponCode, accepted.checkingCoupon], [coupon, "VERANO10", false]);
});

test("a rejected coupon drops the applied one, a network failure keeps it", () => {
  const applied = apply({ type: "couponAccepted", coupon }, { type: "couponRequested" });
  const rejected = orderReducer(applied, { type: "couponRejected", error: "expired" });
  assert.deepEqual([rejected.coupon, rejected.couponError, rejected.checkingCoupon], [null, "expired", false]);
  const offline = orderReducer(applied, { type: "couponUnreachable", error: "offline" });
  assert.deepEqual([offline.coupon, offline.couponError, offline.checkingCoupon], [coupon, "offline", false]);
});

test("typing clears the coupon error and removing clears the coupon", () => {
  const failed = apply({ type: "couponRejected", error: "x" });
  assert.equal(orderReducer(failed, { type: "couponCodeChanged", code: "A" }).couponError, null);
  const removed = apply({ type: "couponAccepted", coupon }, { type: "couponRemoved" });
  assert.deepEqual([removed.coupon, removed.couponCode, removed.couponError], [null, "", null]);
});

test("a correctable failure stays on the details step with its message", () => {
  const s = apply({ type: "continued" }, { type: "sendStarted" }, { type: "sendRejected", error: "only 2 left" });
  assert.deepEqual([s.step, s.sending, s.error], ["details", false, "only 2 left"]);
  assert.equal(orderReducer(s, { type: "sendStarted" }).error, null);
  assert.equal(orderReducer(s, { type: "errorDismissed" }).error, null);
});

test("a finished order keeps contact data and clears note and coupon", () => {
  const s = apply(
    { type: "customerChanged", field: "name", value: "Ana" },
    { type: "customerChanged", field: "note", value: "Broken bell" },
    { type: "couponAccepted", coupon },
    { type: "sendStarted" },
    { type: "sendCompleted", orderNumber: 7 },
  );
  assert.deepEqual([s.step, s.orderNumber, s.sending], ["sent", 7, false]);
  assert.deepEqual([s.customer.name, s.customer.note, s.coupon, s.couponCode], ["Ana", "", null, ""]);
});

test("closing or going back while sending keeps the send in progress", () => {
  const sending = apply({ type: "continued" }, { type: "sendStarted" });
  for (const type of ["closed", "wentBack"] as const) {
    const s = orderReducer(sending, { type });
    assert.deepEqual([s.step, s.sending], ["list", true]);
  }
});

test("closing returns to the list and clears the send error", () => {
  const s = apply({ type: "continued" }, { type: "sendRejected", error: "x" }, { type: "closed" });
  assert.deepEqual([s.step, s.error], ["list", null]);
});
