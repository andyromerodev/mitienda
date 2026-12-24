import { mensajeDeError } from "../../../lib/acciones";

const HAS_SALES = "Este producto tiene ventas registradas. Despublícalo en lugar de borrarlo.";
// foreign_key_violation, and restrict_violation as newer Postgres reports ON DELETE RESTRICT.
const REFERENCED_ROW_CODES = ["23503", "23001"];

/** Message for a failed product deletion. Sales keep their variants referenced. */
export function productDeletionError(error: unknown): string {
  // Read the driver code: mensajeDeError hides the text of failed queries.
  const cause = error instanceof Error ? (error.cause as { code?: unknown } | undefined) : undefined;
  if (typeof cause?.code === "string" && REFERENCED_ROW_CODES.includes(cause.code)) return HAS_SALES;
  return mensajeDeError(error);
}
