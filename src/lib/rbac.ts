/**
 * Role-based access control (RBAC) permissions for store members.
 * Pure domain module with zero React/Next/Drizzle dependencies.
 */

export type StoreRole = "dueno" | "empleado" | "cajero" | "almacen";

export const STORE_ROLES: readonly StoreRole[] = ["dueno", "empleado", "cajero", "almacen"];

export const ROLE_LABELS: Record<StoreRole, string> = {
  dueno: "Dueño",
  empleado: "Empleado",
  cajero: "Cajero / Vendedor",
  almacen: "Almacén",
};

export const ROLE_DESCRIPTIONS: Record<StoreRole, string> = {
  dueno: "Acceso total: costos, reportes P&L, precios, equipo y ajustes",
  empleado: "Vende en caja, gestiona productos y registra stock",
  cajero: "Solo Caja y Pedidos (sin acceso a costos, márgenes ni reportes)",
  almacen: "Solo Productos, Categorías e Inventario (sin acceso a caja ni ganancias)",
};

export function isOwner(role: StoreRole): boolean {
  return role === "dueno";
}

export function canAccessPOS(role: StoreRole): boolean {
  return role === "dueno" || role === "empleado" || role === "cajero";
}

export function canAccessOrders(role: StoreRole): boolean {
  return role === "dueno" || role === "empleado" || role === "cajero";
}

export function canManageCatalog(role: StoreRole): boolean {
  return role === "dueno" || role === "empleado" || role === "almacen";
}

export function canAccessInventory(role: StoreRole): boolean {
  return role === "dueno" || role === "empleado" || role === "almacen";
}

export function canViewFinancials(role: StoreRole): boolean {
  return role === "dueno";
}
