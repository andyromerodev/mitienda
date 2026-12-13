import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderScreen } from "@/features/cart/ui/order-screen";
import { baseVitrina, tiendaPublica } from "@/lib/vitrina";
import { previewCoupon } from "../coupon-actions";
import { submitOrder } from "../order-actions";

/** Personal to each browser: nothing for search engines to index. */
export const metadata: Metadata = { title: "Tu pedido", robots: { index: false, follow: true } };

export default async function Order({ params }: PageProps<"/tienda/[slug]/pedido">) {
  const { slug } = await params;
  const { tienda, disponible } = await tiendaPublica(slug);
  if (!disponible) return null;
  // Without a WhatsApp number the shop takes no orders.
  if (!tienda.whatsapp) notFound();
  const base = await baseVitrina(slug);

  return (
    <OrderScreen
      base={base}
      whatsapp={tienda.whatsapp}
      submitOrder={submitOrder.bind(null, tienda.slug)}
      previewCoupon={previewCoupon.bind(null, tienda.slug)}
    />
  );
}
