/** Enlace wa.me con texto. Sin "server-only": lo usan también los componentes de cliente. */
export function enlaceWhatsapp(numero: string, texto: string) {
  return `https://wa.me/${numero.replace(/\D/g, "")}?text=${encodeURIComponent(texto)}`;
}
