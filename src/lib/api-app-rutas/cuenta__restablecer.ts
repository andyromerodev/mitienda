import { ruta } from "@/lib/api-app";
import { solicitarRestablecerCuentaCliente } from "@/lib/cuenta-cliente";

/** POST /api/app/cuenta/restablecer → solicita enlace de restablecimiento sin revelar si el correo existe. */
export const POST = ruta(async (req) => solicitarRestablecerCuentaCliente(req));
