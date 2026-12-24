import { ErrorApi, ruta } from "@/lib/api-app-response";
import type { StoreRole } from "@/lib/rbac";
import { isUuid } from "../domain/product-input";

export type ProductRouteDeps = {
  miembroApi: (req: Request, slug: string, roles: StoreRole[]) => Promise<unknown>;
  roles: StoreRole[];
};

/** Checks membership and then that every id in the path is a UUID, so bad ids never reach the database. */
export function createProductRoute<P extends { slug: string }>(
  { miembroApi, roles }: ProductRouteDeps,
  action: (req: Request, params: P) => Promise<Response>,
) {
  return ruta(async (req: Request, { params }: { params: Promise<P> }) => {
    const values = await params;
    await miembroApi(req, values.slug, roles);
    const badId = Object.entries(values).some(([name, value]) => name !== "slug" && !isUuid(value as string));
    if (badId) throw new ErrorApi(404, "No encontrado.");
    return action(req, values);
  });
}
