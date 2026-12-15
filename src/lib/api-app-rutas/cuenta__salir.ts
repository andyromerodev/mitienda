import { ruta } from "@/lib/api-app";
import { salirCuentaCliente } from "@/lib/cuenta-cliente";

/** POST /api/app/cuenta/salir → revoca sesión en Better Auth y limpia cookie. */
export const POST = ruta(async (req) => salirCuentaCliente(req));
