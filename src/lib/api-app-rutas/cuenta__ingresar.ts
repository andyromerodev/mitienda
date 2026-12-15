import { ruta } from "@/lib/api-app";
import { ingresarCuentaCliente } from "@/lib/cuenta-cliente";

/** POST /api/app/cuenta/ingresar → inicia sesión vía Better Auth y devuelve JSON + cookie de sesión. */
export const POST = ruta(async (req) => ingresarCuentaCliente(req));
