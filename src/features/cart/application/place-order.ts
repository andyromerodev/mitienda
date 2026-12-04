import { MAX_LINE_QUANTITY, currentPrice, lineDescription, linesTotal, subtractDiscount, variantName, type Customer } from "../domain/order";

/** Use case: save a storefront order as a pending sale. It does not deduct stock. */

export type OrderLineRequest = { variantId: string; quantity: number };

export type OrderDraft = { customer: Customer; lines: OrderLineRequest[]; coupon?: string };

export type VariantRecord = {
  id: string;
  name: string;
  price: string;
  offerPrice: string | null;
  offerUntil: Date | null;
  product: string;
  stock: number;
};

export type NewSale = {
  shopId: string;
  customerName: string;
  phone: string | null;
  fulfillment: Customer["fulfillment"];
  address: string | null;
  note: string | null;
  items: OrderLineRequest[];
};

export type OrderTransaction = {
  /** Only active variants of published products. */
  findVariants(ids: string[]): Promise<VariantRecord[]>;
  createSale(sale: NewSale): Promise<{ id: string; number: number; total: string; repeated?: boolean }>;
  /** Validates with a lock and records the coupon on the sale. */
  redeemCoupon(input: { saleId: string; code: string; subtotal: number; currency: string }): Promise<
    { ok: true; code: string; discount: number } | { ok: false; error: string }
  >;
};

export type OrderPorts = {
  /** null when the shop is not taking orders. */
  findOpenShop(slug: string): Promise<{ id: string; currency: string } | null>;
  allowOrder(key: string): Promise<boolean>;
  /** Everything done by `work` is rolled back if it throws. */
  transaction<T>(shopId: string, work: (tx: OrderTransaction) => Promise<T>): Promise<T>;
};

export type PlaceOrderResult =
  | {
      ok: true;
      number: number;
      items: { description: string; quantity: number; price: string }[];
      total: number;
      /** Only with a coupon: the subtotal before the discount. */
      coupon: { code: string; discount: number; subtotal: number } | null;
    }
  /** `fixable`: the buyer must change something. Otherwise they can still write on WhatsApp. */
  | { ok: false; error: string; fixable: boolean };

class BuyerError extends Error {}

export async function placeOrder(ports: OrderPorts, slug: string, clientId: string, draft: OrderDraft): Promise<PlaceOrderResult> {
  const shop = await ports.findOpenShop(slug);
  if (!shop) return { ok: false, error: "Esta tienda no está recibiendo pedidos.", fixable: false };
  if (!(await ports.allowOrder(`pedido:${shop.id}:${clientId}`))) {
    return { ok: false, error: "Enviaste varios pedidos seguidos. Espera un minuto.", fixable: false };
  }

  // Merge repeated lines of the same variant.
  const quantities = new Map<string, number>();
  for (const l of draft.lines) quantities.set(l.variantId, Math.min(MAX_LINE_QUANTITY, (quantities.get(l.variantId) ?? 0) + l.quantity));
  const ids = [...quantities.keys()];
  const { customer } = draft;

  try {
    return await ports.transaction(shop.id, async (tx): Promise<PlaceOrderResult> => {
      const found = new Map((await tx.findVariants(ids)).map((v) => [v.id, v]));
      const items = ids.map((id) => {
        const v = found.get(id);
        if (!v) throw new BuyerError("Un producto de tu pedido ya no está disponible. Quítalo e inténtalo de nuevo.");
        const quantity = quantities.get(id)!;
        const description = lineDescription(v.product, variantName(v.name));
        if (v.stock <= 0) throw new BuyerError(`${description} está agotado. Quítalo de tu pedido.`);
        if (quantity > v.stock) throw new BuyerError(`Solo quedan ${v.stock} de ${description}.`);
        return { variantId: id, description, quantity, price: currentPrice(v.price, v.offerPrice, v.offerUntil).price };
      });

      const sale = await tx.createSale({
        shopId: shop.id,
        customerName: customer.name,
        phone: customer.phone || null,
        fulfillment: customer.fulfillment,
        address: customer.fulfillment === "delivery" ? customer.address : null,
        note: customer.note || null,
        items: items.map(({ variantId, quantity }) => ({ variantId, quantity })),
      });
      const subtotal = Number(sale.total) || linesTotal(items);

      let coupon: { code: string; discount: number; subtotal: number } | null = null;
      if (draft.coupon && !sale.repeated) {
        const redeemed = await tx.redeemCoupon({ saleId: sale.id, code: draft.coupon, subtotal, currency: shop.currency });
        if (!redeemed.ok) throw new BuyerError(`${redeemed.error} Quítalo para enviar tu pedido.`);
        coupon = { code: redeemed.code, discount: redeemed.discount, subtotal };
      }

      return {
        ok: true,
        number: sale.number,
        items: items.map(({ description, quantity, price }) => ({ description, quantity, price })),
        total: coupon ? subtractDiscount(subtotal, coupon.discount) : subtotal,
        coupon,
      };
    });
  } catch (error) {
    if (error instanceof BuyerError) return { ok: false, error: error.message, fixable: true };
    throw error;
  }
}
