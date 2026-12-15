import { ruta } from "@/lib/api-app";
import { registrarCuentaCliente } from "@/lib/cuenta-cliente";

/** POST /api/app/cuenta/registro → crea cuenta vía Better Auth y devuelve JSON + cookie de sesión. */
export const POST = ruta(async (req) => registrarCuentaCliente(req));
