import { misTiendas } from "@/lib/acceso";
import { usuarioApi } from "@/lib/api-app";
import { createTiendasGet } from "@/features/store-membership/application/app-api-handlers";

/** GET /api/app/tiendas → tiendas del usuario con su rol y permisos. */
export const GET = createTiendasGet({ usuarioApi, misTiendas });
