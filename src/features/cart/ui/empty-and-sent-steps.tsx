import { CheckCircle2, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SentStep({ orderNumber, onClose }: { orderNumber: number | null; onClose: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 py-8 text-center">
      <CheckCircle2 className="text-success size-12" aria-hidden />
      <p className="text-lg font-semibold">¡Listo! {orderNumber ? `Tu pedido #${orderNumber} se abrió en WhatsApp.` : "Tu pedido se abrió en WhatsApp."}</p>
      <p className="text-muted-foreground text-sm">Envía el mensaje en WhatsApp para que la tienda lo reciba y te confirme.</p>
      <Button variant="outline" onClick={onClose}>
        Seguir viendo productos
      </Button>
    </div>
  );
}

export function EmptyStep({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      <ShoppingBag className="text-muted-foreground size-10" aria-hidden />
      <p className="font-medium">Tu pedido está vacío</p>
      <p className="text-muted-foreground text-sm">Agrega productos desde su ficha con “Agregar al pedido”.</p>
      <Button variant="outline" onClick={onClose}>
        Ver productos
      </Button>
    </div>
  );
}
