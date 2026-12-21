import { canAccessInventory, canAccessPOS, canManageCatalog, STORE_ROLES, type StoreRole } from "@/lib/rbac";

/** Roles allowed to create or edit products, variants, categories and product images. */
export function rolesForCatalogWrites(): StoreRole[] {
  return STORE_ROLES.filter(canManageCatalog);
}

/** Roles allowed to register inventory movements (web, app API and offline sync). */
export function rolesForInventoryWrites(): StoreRole[] {
  return STORE_ROLES.filter(canAccessInventory);
}

/** Roles allowed to register counter sales from Caja and the offline sync. */
export function rolesForPosSales(): StoreRole[] {
  return STORE_ROLES.filter(canAccessPOS);
}

export type SyncWriteAccess = { ok: true } | { ok: false; error: string };

/** Checks that the member can sync each kind of offline operation in the batch. */
export function checkSyncWriteAccess(
  role: StoreRole,
  counts: { salesCount: number; movementsCount: number },
): SyncWriteAccess {
  if (counts.salesCount > 0 && !canAccessPOS(role)) {
    return { ok: false, error: "Tu rol no tiene permiso para sincronizar ventas." };
  }
  if (counts.movementsCount > 0 && !canAccessInventory(role)) {
    return { ok: false, error: "Tu rol no tiene permiso para sincronizar movimientos de inventario." };
  }
  return { ok: true };
}
