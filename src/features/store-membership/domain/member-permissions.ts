import {
  canAccessInventory,
  canAccessOrders,
  canAccessPOS,
  canManageCatalog,
  canViewFinancials,
  type StoreRole,
} from "@/lib/rbac";

export type MemberPermissions = {
  caja: boolean;
  pedidos: boolean;
  catalogo: boolean;
  inventario: boolean;
  finanzas: boolean;
};

/** Maps a store member role to the permissions the store app reads from the server. */
export function permissionsForRole(role: StoreRole): MemberPermissions {
  return {
    caja: canAccessPOS(role),
    pedidos: canAccessOrders(role),
    catalogo: canManageCatalog(role),
    inventario: canAccessInventory(role),
    finanzas: canViewFinancials(role),
  };
}
