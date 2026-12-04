/** Pure coupon rules: no database or formatting. */

/** Type and status values are the ones stored and shown by the admin panel. */
export type DiscountRule = { type: "porcentaje" | "monto"; value: string };
export type CouponValidity = { active: boolean; startsAt: Date | null; endsAt: Date | null; maxUses: number | null };
export type CouponStatus = "activo" | "pausado" | "programado" | "vencido" | "agotado";

/** "verano 10" -> "VERANO10". Letters, numbers and hyphens only. */
export function normalizeCode(code: string): string {
  return code
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "");
}

/** Discount amount rounded to cents, never above the subtotal. */
export function discountFor(rule: DiscountRule, subtotal: number): number {
  const cents = Math.round(subtotal * 100);
  const discount =
    rule.type === "porcentaje"
      ? Math.round((cents * Math.min(100, Number(rule.value))) / 100)
      : Math.round(Number(rule.value) * 100);
  return Math.max(0, Math.min(cents, discount)) / 100;
}

export function couponStatus(coupon: CouponValidity, uses: number, now = new Date()): CouponStatus {
  if (!coupon.active) return "pausado";
  if (coupon.endsAt && coupon.endsAt.getTime() <= now.getTime()) return "vencido";
  if (coupon.maxUses != null && uses >= coupon.maxUses) return "agotado";
  if (coupon.startsAt && coupon.startsAt.getTime() > now.getTime()) return "programado";
  return "activo";
}
