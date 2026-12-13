import { MessageCircle } from "lucide-react";
import { enlaceSoporte } from "@/lib/contacto";

/**
 * Botón flotante para escribir a soporte por WhatsApp. No se usa en las vitrinas.
 * `--fab-inferior` (globals.css) lo sube por encima de la barra inferior cuando la hay.
 */
export function BotonSoporte() {
  return (
    <a
      href={enlaceSoporte()}
      target="_blank"
      rel="noreferrer"
      aria-label="Escríbenos por WhatsApp"
      data-boton-soporte
      className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[var(--fab-inferior)] z-40 flex min-h-12 min-w-12 justify-center bg-green-700 items-center gap-2 rounded-full px-4 py-3 text-sm font-medium text-white shadow-lg transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      <MessageCircle className="size-5" aria-hidden />
      <span className="hidden sm:inline">¿Dudas? Escríbenos</span>
    </a>
  );
}
