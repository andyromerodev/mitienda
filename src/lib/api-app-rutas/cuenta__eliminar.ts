import { ruta } from "@/lib/api-app";
import { eliminarCuentaCliente } from "@/lib/cuenta-cliente";

/** POST /api/app/cuenta/eliminar → verifica contraseña y elimina la cuenta del cliente. */
export const POST = ruta(async (req) => eliminarCuentaCliente(req));
