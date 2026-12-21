import { misTiendas } from "@/lib/acceso";
import { json, ruta, usuarioApi } from "@/lib/api-app";
import { permissionsForRole } from "@/features/store-membership/domain/member-permissions";

/** GET /api/app/tiendas → tiendas del usuario con su rol y permisos. */
export const GET = ruta(async (req) => {
  const usuario = await usuarioApi(req);
  const filas = await misTiendas(usuario.id);
  return json({
    tiendas: filas.map(({ tienda, rol }) => ({
      id: tienda.id,
      slug: tienda.slug,
      nombre: tienda.nombre,
      rubro: tienda.rubro,
      rol,
      permisos: permissionsForRole(rol),
      estado: tienda.estado,
      planVenceEn: tienda.planVenceEn,
      moneda: tienda.moneda,
    })),
  });
});
