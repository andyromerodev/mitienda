/** WhatsApp de soporte de la plataforma (con código de país, sin "+"). */
export const WHATSAPP_SOPORTE = "51938179890";

export function enlaceSoporte(mensaje = "Hola, tengo una consulta sobre MiTienda."): string {
  return `https://wa.me/${WHATSAPP_SOPORTE}?text=${encodeURIComponent(mensaje)}`;
}
